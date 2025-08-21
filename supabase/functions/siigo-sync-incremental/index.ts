import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SyncResponse {
  success: boolean;
  message: string;
  stats: {
    processed: number;
    updated: number;
    created: number;
    errors: number;
    skipped: number;
  };
  lastSyncTime: string;
  duration: number;
}

interface SiigoProduct {
  id: string;
  name: string;
  code: string;
  description?: string;
  account_group: {
    id: string;
    name: string;
  };
  type: string;
  stock_control: boolean;
  tax_classification: string;
  tax_included: boolean;
  tax_consumption_value: number;
  taxes: Array<{
    id: string;
    name: string;
    type: string;
    percentage: number;
  }>;
  prices: Array<{
    currency_code: string;
    price_list: Array<{
      position: number;
      value: number;
    }>;
  }>;
  additional_fields?: Record<string, any>;
  metadata?: {
    created: string;
    last_updated: string;
  };
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get SIIGO credentials
    const siigoUsername = Deno.env.get('SIIGO_USERNAME');
    const siigoAccessKey = Deno.env.get('SIIGO_ACCESS_KEY');
    
    if (!siigoUsername || !siigoAccessKey) {
      throw new Error('SIIGO credentials not configured');
    }

    // Parse request parameters
    const url = new URL(req.url);
    const forceFullSync = url.searchParams.get('full') === 'true';
    
    console.log(`Starting ${forceFullSync ? 'FULL' : 'INCREMENTAL'} SIIGO sync`);

    // Get last sync timestamp for incremental sync
    let lastSyncTime: string | null = null;
    if (!forceFullSync) {
      const { data: lastSync } = await supabase
        .from('siigo_sync_logs')
        .select('completed_at')
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(1)
        .single();
      
      lastSyncTime = lastSync?.completed_at || null;
    }

    // SIIGO Authentication
    const authResponse = await fetch('https://api.siigo.com/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Partner-Id': 'compuoptica'
      },
      body: JSON.stringify({
        username: siigoUsername,
        access_key: siigoAccessKey
      })
    });

    if (!authResponse.ok) {
      throw new Error(`SIIGO authentication failed: ${authResponse.status}`);
    }

    const authData = await authResponse.json();
    const accessToken = authData.access_token;

    console.log('SIIGO authentication successful');

    // Create sync log entry
    const { data: syncLog, error: syncLogError } = await supabase
      .from('siigo_sync_logs')
      .insert({
        started_at: new Date().toISOString(),
        status: 'running',
        sync_type: forceFullSync ? 'full' : 'incremental',
        last_sync_reference: lastSyncTime
      })
      .select()
      .single();

    if (syncLogError) throw syncLogError;

    const stats = {
      processed: 0,
      updated: 0,
      created: 0,
      errors: 0,
      skipped: 0
    };

    // Fetch products from SIIGO with incremental logic
    let currentPage = 1;
    const pageSize = 25; // Reduced page size for better performance
    let hasMorePages = true;
    const maxPages = forceFullSync ? 50 : 10; // Limit pages for incremental

    while (hasMorePages && currentPage <= maxPages) {
      console.log(`Fetching SIIGO products page ${currentPage}`);

      let siigoUrl = `https://api.siigo.com/v1/products?page=${currentPage}&page_size=${pageSize}`;
      
      // Add date filter for incremental sync
      if (lastSyncTime && !forceFullSync) {
        const lastSyncDate = new Date(lastSyncTime).toISOString().split('T')[0];
        siigoUrl += `&updated_start=${lastSyncDate}`;
      }

      const productsResponse = await fetch(siigoUrl, {
        headers: {
          'Authorization': accessToken,
          'Content-Type': 'application/json',
          'Partner-Id': 'compuoptica'
        }
      });

      if (!productsResponse.ok) {
        console.error(`Failed to fetch products page ${currentPage}: ${productsResponse.status}`);
        stats.errors++;
        break;
      }

      const productsData = await productsResponse.json();
      const products: SiigoProduct[] = productsData.results || [];

      console.log(`Processing ${products.length} products from page ${currentPage}`);

      // Process each product
      for (const siigoProduct of products) {
        try {
          stats.processed++;

          // Check if product exists
          const { data: existingProduct } = await supabase
            .from('products')
            .select('id, name, updated_at, siigo_id')
            .eq('siigo_id', siigoProduct.id)
            .single();

          // Skip if no changes (for incremental sync)
          if (existingProduct && !forceFullSync) {
            const lastUpdated = new Date(siigoProduct.metadata?.last_updated || '');
            const localUpdated = new Date(existingProduct.updated_at);
            
            if (lastUpdated <= localUpdated) {
              stats.skipped++;
              continue;
            }
          }

          // Extract price (use first price list entry)
          let price = 0;
          if (siigoProduct.prices?.[0]?.price_list?.[0]?.value) {
            price = Math.round(siigoProduct.prices[0].price_list[0].value * 100); // Convert to cents
          }

          // Prepare product data
          const productData = {
            siigo_id: siigoProduct.id,
            name: siigoProduct.name,
            sku: siigoProduct.code,
            description: siigoProduct.description || siigoProduct.name,
            price_cents: price,
            stock_control: siigoProduct.stock_control,
            tax_included: siigoProduct.tax_included,
            is_active: true,
            updated_at: new Date().toISOString()
          };

          if (existingProduct) {
            // Update existing product
            const { error: updateError } = await supabase
              .from('products')
              .update(productData)
              .eq('id', existingProduct.id);

            if (updateError) {
              console.error(`Error updating product ${siigoProduct.id}:`, updateError);
              stats.errors++;
            } else {
              stats.updated++;
            }
          } else {
            // Create new product
            const { error: insertError } = await supabase
              .from('products')
              .insert({
                ...productData,
                category_id: null, // Will be set separately if needed
                brand_id: null,    // Will be set separately if needed
                stock_quantity: 0, // Will be synced separately
                created_at: new Date().toISOString()
              });

            if (insertError) {
              console.error(`Error creating product ${siigoProduct.id}:`, insertError);
              stats.errors++;
            } else {
              stats.created++;
            }
          }

        } catch (productError) {
          console.error(`Error processing product ${siigoProduct.id}:`, productError);
          stats.errors++;
        }
      }

      // Check if there are more pages
      hasMorePages = products.length === pageSize && currentPage < maxPages;
      currentPage++;

      // Add small delay to prevent rate limiting
      if (hasMorePages) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    // Update sync log with completion status
    const duration = Date.now() - startTime;
    const { error: updateLogError } = await supabase
      .from('siigo_sync_logs')
      .update({
        completed_at: new Date().toISOString(),
        status: stats.errors === 0 ? 'completed' : 'completed_with_errors',
        products_processed: stats.processed,
        products_updated: stats.updated,
        products_created: stats.created,
        errors_count: stats.errors,
        duration_ms: duration,
        sync_summary: stats
      })
      .eq('id', syncLog.id);

    if (updateLogError) {
      console.error('Error updating sync log:', updateLogError);
    }

    const response: SyncResponse = {
      success: stats.errors === 0,
      message: `Sync completed. Processed: ${stats.processed}, Updated: ${stats.updated}, Created: ${stats.created}, Errors: ${stats.errors}, Skipped: ${stats.skipped}`,
      stats,
      lastSyncTime: new Date().toISOString(),
      duration
    };

    console.log('SIIGO sync completed:', response);

    return new Response(
      JSON.stringify(response),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );

  } catch (error) {
    console.error('SIIGO Sync Error:', error);
    
    const duration = Date.now() - startTime;
    const errorResponse: SyncResponse = {
      success: false,
      message: `Sync failed: ${error.message}`,
      stats: {
        processed: 0,
        updated: 0,
        created: 0,
        errors: 1,
        skipped: 0
      },
      lastSyncTime: new Date().toISOString(),
      duration
    };

    return new Response(
      JSON.stringify(errorResponse),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});