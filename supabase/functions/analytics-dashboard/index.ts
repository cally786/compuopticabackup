import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AnalyticsSummary {
  topCategories: Array<{
    name: string;
    totalSales: number;
    totalRevenue: number;
    averageOrderValue: number;
  }>;
  topBrands: Array<{
    name: string;
    totalSales: number;
    totalRevenue: number;
  }>;
  salesMetrics: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    topSellingProduct: string;
  };
  timeRange: string;
  generatedAt: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request parameters
    const url = new URL(req.url);
    const timeRange = url.searchParams.get('timeRange') || '30d';
    
    // Calculate date range
    const getDateRange = (range: string) => {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (range) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
        default:
          startDate.setDate(endDate.getDate() - 30);
      }
      
      return {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      };
    };

    const { startDate, endDate } = getDateRange(timeRange);

    // 1. Get Top Categories (server-side aggregation)
    const { data: categoryData, error: categoryError } = await supabase
      .from('order_items')
      .select(`
        unit_price_cents,
        quantity,
        products!inner(
          categories!inner(name)
        ),
        orders!inner(created_at, status)
      `)
      .gte('orders.created_at', startDate)
      .lte('orders.created_at', endDate)
      .in('orders.status', ['completed', 'shipped', 'delivered'])
      .limit(2000); // Reduced limit for processing

    if (categoryError) throw categoryError;

    // Process categories on server-side
    const categoryMap = new Map();
    categoryData?.forEach(item => {
      const categoryName = item.products.categories.name;
      const revenue = (item.unit_price_cents * item.quantity) / 100;
      
      if (!categoryMap.has(categoryName)) {
        categoryMap.set(categoryName, {
          name: categoryName,
          totalSales: 0,
          totalRevenue: 0,
          orderCount: 0
        });
      }
      
      const category = categoryMap.get(categoryName);
      category.totalSales += item.quantity;
      category.totalRevenue += revenue;
      category.orderCount += 1;
    });

    const topCategories = Array.from(categoryMap.values())
      .map(cat => ({
        ...cat,
        averageOrderValue: cat.totalRevenue / cat.orderCount
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10);

    // 2. Get Top Brands (server-side aggregation)
    const { data: brandData, error: brandError } = await supabase
      .from('order_items')
      .select(`
        unit_price_cents,
        quantity,
        products!inner(
          brands!inner(name)
        ),
        orders!inner(created_at, status)
      `)
      .gte('orders.created_at', startDate)
      .lte('orders.created_at', endDate)
      .in('orders.status', ['completed', 'shipped', 'delivered'])
      .limit(2000);

    if (brandError) throw brandError;

    // Process brands on server-side
    const brandMap = new Map();
    brandData?.forEach(item => {
      const brandName = item.products.brands.name;
      const revenue = (item.unit_price_cents * item.quantity) / 100;
      
      if (!brandMap.has(brandName)) {
        brandMap.set(brandName, {
          name: brandName,
          totalSales: 0,
          totalRevenue: 0
        });
      }
      
      const brand = brandMap.get(brandName);
      brand.totalSales += item.quantity;
      brand.totalRevenue += revenue;
    });

    const topBrands = Array.from(brandMap.values())
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10);

    // 3. Get Overall Sales Metrics
    const { data: salesData, error: salesError } = await supabase
      .from('orders')
      .select(`
        total_amount_cents,
        status,
        created_at,
        order_items(
          quantity,
          products(name)
        )
      `)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .in('status', ['completed', 'shipped', 'delivered'])
      .limit(1000);

    if (salesError) throw salesError;

    // Calculate sales metrics on server-side
    let totalRevenue = 0;
    let totalOrders = salesData?.length || 0;
    const productSalesMap = new Map();

    salesData?.forEach(order => {
      totalRevenue += order.total_amount_cents / 100;
      
      order.order_items?.forEach(item => {
        const productName = item.products.name;
        const currentSales = productSalesMap.get(productName) || 0;
        productSalesMap.set(productName, currentSales + item.quantity);
      });
    });

    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    // Find top selling product
    let topSellingProduct = 'N/A';
    let maxSales = 0;
    productSalesMap.forEach((sales, productName) => {
      if (sales > maxSales) {
        maxSales = sales;
        topSellingProduct = productName;
      }
    });

    const salesMetrics = {
      totalRevenue,
      totalOrders,
      averageOrderValue,
      topSellingProduct
    };

    // Construct final response with minimal data transfer
    const analyticsResponse: AnalyticsSummary = {
      topCategories,
      topBrands,
      salesMetrics,
      timeRange,
      generatedAt: new Date().toISOString()
    };

    return new Response(
      JSON.stringify(analyticsResponse),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );

  } catch (error) {
    console.error('Analytics Dashboard Error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate analytics dashboard',
        details: error.message 
      }),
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