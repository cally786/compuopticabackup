// ULTRATHINK Sales Analytics - Sincronización completa de facturas SIIGO
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface SiigoAuthResponse {
  access_token: string
  expires_in: number
  token_type: string
}

interface SiigoInvoice {
  id: string
  document: {
    id: number
    name: string
  }
  number: number
  name: string
  date: string
  customer: {
    identification: string
    name: string
    email?: string
    phone?: string
    branch_office?: number
  }
  cost_center?: number
  currency?: {
    code: string
    exchange_rate: number
  }
  total: number
  balance: number
  seller?: number
  payments?: Array<{
    id: number
    name: string
    value: number
    due_date?: string
  }>
  items: Array<{
    id: string
    code: string
    description: string
    quantity: number
    price: number
    discount?: {
      percentage?: number
      value?: number
    }
    taxes?: Array<{
      id: number
      name: string
      percentage: number
      value: number
      total: number
    }>
    warehouse?: number
    total: number
  }>
  created?: string
  last_updated?: string
}

interface SyncResult {
  success: boolean
  processed: number
  created: number
  updated: number
  errors: string[]
  duration: number
  date_range: {
    start: string
    end: string
  }
  sync_log_id: string
}

class SiigoSalesService {
  private baseUrl: string
  private username: string
  private accessKey: string
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null

  constructor() {
    this.baseUrl = Deno.env.get('SIIGO_API_URL') || 'https://api.siigo.com'
    this.username = Deno.env.get('SIIGO_USERNAME') || ''
    this.accessKey = Deno.env.get('SIIGO_ACCESS_KEY') || ''
  }

  private async authenticate(): Promise<boolean> {
    try {
      console.log('🔐 Authenticating with SIIGO for sales sync...')

      const response = await fetch(`${this.baseUrl}/auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Partner-Id': 'CompuOpticaEcommerce'
        },
        body: JSON.stringify({
          username: this.username,
          access_key: this.accessKey
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Authentication failed: ${response.status} - ${errorText}`)
      }

      const data: SiigoAuthResponse = await response.json()
      this.accessToken = data.access_token
      this.tokenExpiry = new Date(Date.now() + (data.expires_in * 1000))

      console.log('✅ SIIGO authentication successful for sales')
      return true
    } catch (error) {
      console.error('❌ SIIGO authentication failed:', error)
      return false
    }
  }

  private async ensureAuthenticated(): Promise<void> {
    if (!this.accessToken || !this.tokenExpiry || new Date() >= this.tokenExpiry) {
      const success = await this.authenticate()
      if (!success) {
        throw new Error('Failed to authenticate with SIIGO')
      }
    }
  }

  private async makeRequest<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
    await this.ensureAuthenticated()

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.accessToken}`,
        'Partner-Id': 'CompuOpticaEcommerce',
        ...options.headers
      }
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`SIIGO API Error: ${response.status} - ${errorText}`)
    }

    return await response.json()
  }

  async getInvoices(startDate?: string, endDate?: string): Promise<SiigoInvoice[]> {
    try {
      console.log(`📊 ULTRATHINK: Fetching invoices from SIIGO ${startDate ? `from ${startDate}` : 'all history'}...`)
      
      let allInvoices: SiigoInvoice[] = []
      let page = 1
      let hasMorePages = true
      
      while (hasMorePages && page <= 100) { // Safety limit
        console.log(`📄 Fetching invoices page ${page}...`)
        
        let endpoint = `/v1/invoices?page=${page}&page_size=100`
        
        // Add date filters if provided
        if (startDate) endpoint += `&created_start=${startDate}`
        if (endDate) endpoint += `&created_end=${endDate}`
        
        const response = await this.makeRequest(endpoint)
        
        const pageInvoices = Array.isArray(response) ? response : (response.results || response.data || [])
        console.log(`📊 Page ${page}: Found ${pageInvoices.length} invoices`)
        
        if (pageInvoices.length === 0) {
          console.log('🛑 No invoices found on this page, stopping pagination')
          hasMorePages = false
        } else {
          allInvoices = [...allInvoices, ...pageInvoices]
          hasMorePages = !!(response._links?.next || response.pagination?.page < response.pagination?.total_pages)
          
          if (hasMorePages) {
            console.log(`➡️ More pages available, continuing to page ${page + 1}`)
            page++
          } else {
            console.log('✅ Reached last page')
          }
        }
      }
      
      console.log(`🎉 ULTRATHINK: Successfully fetched ${allInvoices.length} total invoices from SIIGO`)
      
      return allInvoices
    } catch (error) {
      console.error('Failed to get invoices from SIIGO:', error)
      throw error
    }
  }

  async getInvoiceDetails(invoiceId: string): Promise<SiigoInvoice> {
    try {
      console.log(`🔍 Fetching detailed invoice: ${invoiceId}`)
      return await this.makeRequest(`/v1/invoices/${invoiceId}`)
    } catch (error) {
      console.error(`Failed to get invoice details for ${invoiceId}:`, error)
      throw error
    }
  }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  
  const startTime = Date.now()
  let processed = 0
  let created = 0
  let updated = 0
  const errors: string[] = []
  
  // Parse request parameters
  const url = new URL(req.url)
  const startDate = url.searchParams.get('start_date') // YYYY-MM-DD
  const endDate = url.searchParams.get('end_date') // YYYY-MM-DD
  const forceSync = url.searchParams.get('force') === 'true'

  try {
    console.log('🚀 ULTRATHINK: Starting sales history sync from SIIGO...')

    const siigoService = new SiigoSalesService()
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Create sync log entry
    const { data: syncLog, error: syncLogError } = await supabase
      .from('siigo_sync_log')
      .insert({
        sync_type: 'invoices',
        start_date: startDate,
        end_date: endDate,
        status: 'running'
      })
      .select('id')
      .single()

    if (syncLogError || !syncLog) {
      throw new Error(`Failed to create sync log: ${syncLogError?.message}`)
    }

    const syncLogId = syncLog.id

    // Get invoices from SIIGO
    const siigoInvoices = await siigoService.getInvoices(startDate, endDate)
    console.log(`Processing ${siigoInvoices.length} invoices from SIIGO`)

    for (const invoice of siigoInvoices) {
      try {
        processed++

        // Get detailed invoice data if items are not included
        let detailedInvoice = invoice
        if (!invoice.items || invoice.items.length === 0) {
          detailedInvoice = await siigoService.getInvoiceDetails(invoice.id)
        }

        // Check if invoice already exists
        const { data: existingSale, error: selectError } = await supabase
          .from('sales_analytics')
          .select('id, siigo_invoice_id')
          .eq('siigo_invoice_id', invoice.id)
          .single()

        if (selectError && selectError.code !== 'PGRST116') {
          throw selectError
        }

        const isUpdate = !!existingSale
        const salesData = {
          siigo_invoice_id: invoice.id,
          source: 'physical' as const,
          reference_id: null, // Physical sales don't have ecommerce reference
          date: invoice.date,
          invoice_number: invoice.name || `${invoice.document?.name}-${invoice.number}`,
          customer_name: invoice.customer?.name || 'Cliente General',
          customer_identification: invoice.customer?.identification || null,
          customer_email: invoice.customer?.email || null,
          customer_phone: invoice.customer?.phone || null,
          subtotal_cents: Math.round((invoice.total - (invoice.items?.reduce((sum, item) => {
            const itemTaxes = item.taxes?.reduce((taxSum, tax) => taxSum + (tax.value || 0), 0) || 0
            return sum + itemTaxes
          }, 0) || 0)) * 100),
          tax_cents: Math.round((invoice.items?.reduce((sum, item) => {
            const itemTaxes = item.taxes?.reduce((taxSum, tax) => taxSum + (tax.value || 0), 0) || 0
            return sum + itemTaxes
          }, 0) || 0) * 100),
          discount_cents: Math.round((invoice.items?.reduce((sum, item) => {
            return sum + (item.discount?.value || 0)
          }, 0) || 0) * 100),
          total_cents: Math.round(invoice.total * 100),
          warehouse_id: null, // Will be resolved from items
          seller_id: invoice.seller || null,
          payment_method: invoice.payments?.[0]?.name || 'Efectivo',
          invoice_status: 'active',
          siigo_synced: true,
          // ✅ ULTRATHINK: Capturar timestamps detallados de SIIGO si están disponibles
          siigo_created_at: invoice.created || null,
          siigo_updated_at: invoice.last_updated || null
        }

        let salesAnalyticsId: string

        if (isUpdate && !forceSync) {
          // Update existing sale
          const { error: updateError } = await supabase
            .from('sales_analytics')
            .update(salesData)
            .eq('id', existingSale.id)
          
          if (updateError) {
            throw updateError
          }
          
          salesAnalyticsId = existingSale.id
          updated++
          console.log(`✅ Updated invoice: ${invoice.name}`)
        } else if (!isUpdate) {
          // Create new sale
          const { data: newSale, error: insertError } = await supabase
            .from('sales_analytics')
            .insert(salesData)
            .select('id')
            .single()
          
          if (insertError) {
            throw insertError
          }
          
          salesAnalyticsId = newSale.id
          created++
          console.log(`✅ Created new sale: ${invoice.name}`)
        } else {
          // Skip if exists and not forcing sync
          console.log(`⏭️ Skipped existing invoice: ${invoice.name}`)
          continue
        }

        // Process invoice items
        if (detailedInvoice.items && detailedInvoice.items.length > 0) {
          // Delete existing items if updating
          if (isUpdate || forceSync) {
            await supabase
              .from('sales_analytics_items')
              .delete()
              .eq('sales_analytics_id', salesAnalyticsId)
          }

          for (const item of detailedInvoice.items) {
            try {
              // Try to find product by SKU
              const { data: productData } = await supabase
                .from('products')
                .select('id, name')
                .eq('sku', item.code)
                .single()

              // Get warehouse for this item
              let warehouseId = null
              if (item.warehouse) {
                const { data: warehouse } = await supabase
                  .from('warehouses')
                  .select('id')
                  .eq('siigo_id', item.warehouse)
                  .single()
                
                warehouseId = warehouse?.id
              }

              const itemData = {
                sales_analytics_id: salesAnalyticsId,
                product_id: productData?.id || null,
                product_sku: item.code,
                product_name: item.description || productData?.name || `Producto ${item.code}`,
                product_description: item.description || null,
                quantity: item.quantity,
                unit_price_cents: Math.round(item.price * 100),
                discount_cents: Math.round((item.discount?.value || 0) * 100),
                tax_cents: Math.round((item.taxes?.reduce((sum, tax) => sum + (tax.value || 0), 0) || 0) * 100),
                total_cents: Math.round(item.total * 100),
                warehouse_id: warehouseId
              }

              const { error: itemError } = await supabase
                .from('sales_analytics_items')
                .insert(itemData)

              if (itemError) {
                console.error(`Failed to insert item ${item.code}:`, itemError)
                errors.push(`Item ${item.code}: ${itemError.message}`)
              }
            } catch (itemError) {
              console.error(`Error processing item ${item.code}:`, itemError)
              errors.push(`Item ${item.code}: ${itemError.message}`)
            }
          }
        }

      } catch (invoiceError) {
        const errorMsg = `Failed to sync invoice ${invoice.name || invoice.id}: ${invoiceError.message}`
        console.error(errorMsg)
        errors.push(errorMsg)
      }
    }

    // Update sync log
    const duration = Date.now() - startTime
    await supabase
      .from('siigo_sync_log')
      .update({
        records_processed: processed,
        records_created: created,
        records_updated: updated,
        errors_count: errors.length,
        status: errors.length > 0 ? 'completed_with_errors' : 'completed',
        error_details: errors.length > 0 ? { errors } : null
      })
      .eq('id', syncLogId)

    const result: SyncResult = {
      success: true,
      processed,
      created,
      updated,
      errors,
      duration,
      date_range: {
        start: startDate || 'all',
        end: endDate || 'all'
      },
      sync_log_id: syncLogId
    }

    console.log(`🎉 ULTRATHINK: Sales history sync completed successfully!`)
    console.log(`📊 Results: ${created} created, ${updated} updated, ${errors.length} errors`)
    console.log(`⏱️ Duration: ${duration}ms`)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    })

  } catch (error) {
    const duration = Date.now() - startTime
    const result: SyncResult = {
      success: false,
      processed,
      created,
      updated,
      errors: [...errors, error.message],
      duration,
      date_range: {
        start: startDate || 'all',
        end: endDate || 'all'
      },
      sync_log_id: 'failed'
    }

    console.error('❌ ULTRATHINK: Sales history sync failed:', error)

    return new Response(JSON.stringify(result), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    })
  }
})