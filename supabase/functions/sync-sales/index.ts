// Sync Sales Edge Function
// Processes pending orders and creates invoices in SIIGO every 30 minutes
// Backup system for orders that failed to sync immediately during checkout

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface SiigoAuthResponse {
  access_token: string
  expires_in: number
  token_type: string
}

interface Order {
  id: string
  order_number: string
  customer_name: string
  customer_email: string
  customer_phone?: string
  customer_id?: string
  shipping_address: any
  payment_method: string
  payment_reference?: string
  notes?: string
  status: string
  siigo_synced: boolean
  siigo_invoice_id?: string
  order_items: Array<{
    id: string
    quantity: number
    unit_price: number
    total_price: number
    products: {
      id: string
      name: string
      sku: string
      siigo_id?: string
      siigo_code?: string
    }
  }>
  user_profiles?: {
    id: string
    identification?: string
  }
}

interface SyncResult {
  success: boolean
  processed: number
  synced: number
  errors: Array<{
    order_number: string
    error: string
  }>
  duration: number
  timestamp: string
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
      console.log('🔐 Authenticating with SIIGO...')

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

      console.log('✅ SIIGO authentication successful')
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
        'Partner-Id': 'CompuOptica_Colombia',
        ...options.headers
      }
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`SIIGO API Error: ${response.status} - ${errorText}`)
    }

    return await response.json()
  }

  async getCustomer(identification: string): Promise<any> {
    try {
      const customers = await this.makeRequest(
        `/v1/customers?identification=${identification}&branch_office=0`
      )
      return customers.length > 0 ? customers[0] : null
    } catch (error) {
      console.error(`Failed to get customer ${identification}:`, error)
      return null
    }
  }

  async createCustomer(customerData: {
    identification: string
    name: string
    email: string
    phone?: string
    address?: string
  }): Promise<{ success: boolean; siigo_id?: string; error?: string }> {
    try {
      const siigoCustomerData = {
        type: 'Customer',
        person_type: 'Person',
        id_type: '13', // Cédula
        identification: customerData.identification,
        name: customerData.name.split(' '),
        branch_office: 0,
        active: true,
        vat_responsible: false,
        fiscal_responsibilities: [
          {
            code: 'R-99-PN' // No aplica - Otros
          }
        ],
        address: {
          address: customerData.address || 'Dirección no especificada',
          city: {
            country_code: 'CO',
            state_code: '11', // Bogotá by default
            city_code: '11001' // Bogotá
          }
        },
        phones: customerData.phone ? [
          {
            number: customerData.phone
          }
        ] : [],
        contacts: [
          {
            first_name: customerData.name.split(' ')[0] || 'Cliente',
            last_name: customerData.name.split(' ')[1] || '',
            email: customerData.email || ''
          }
        ]
      }

      const result = await this.makeRequest('/v1/customers', {
        method: 'POST',
        body: JSON.stringify(siigoCustomerData)
      })

      return {
        success: true,
        siigo_id: result.id
      }

    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  async createInvoice(order: Order): Promise<{ success: boolean; siigo_invoice_id?: string; error?: string }> {
    try {
      // Get customer identification
      const customerIdentification = order.user_profiles?.identification || 
                                   order.customer_id || 
                                   'DEFAULT'

      // Ensure customer exists in SIIGO
      let customer = await this.getCustomer(customerIdentification)
      if (!customer) {
        const customerResult = await this.createCustomer({
          identification: customerIdentification,
          name: order.customer_name,
          email: order.customer_email,
          phone: order.customer_phone,
          address: order.shipping_address?.street
        })

        if (!customerResult.success) {
          throw new Error(`Failed to create customer: ${customerResult.error}`)
        }
      }

      // Prepare invoice data
      const siigoInvoiceData = {
        document: {
          id: 38531 // Default sales invoice type
        },
        date: new Date().toISOString().split('T')[0],
        customer: {
          identification: customerIdentification,
          branch_office: 0
        },
        seller: 35260, // Default seller
        observations: order.notes || `Orden CompuÓptica #${order.order_number}`,
        items: order.order_items.map(item => {
          const productCode = item.products.siigo_code || item.products.sku
          if (!productCode) {
            throw new Error(`Product ${item.products.name} has no SIIGO code`)
          }

          return {
            code: productCode,
            quantity: item.quantity,
            price: Math.round(item.unit_price / 100), // Convert from cents to COP
            taxes: [
              {
                id: 13156 // IVA 19%
              }
            ]
          }
        }),
        payments: [
          {
            id: 5638, // Default payment method
            value: Math.round(order.order_items.reduce((total, item) => 
              total + item.total_price, 0) / 100) // Convert from cents to COP
          }
        ]
      }

      const result = await this.makeRequest('/v1/invoices', {
        method: 'POST',
        body: JSON.stringify(siigoInvoiceData)
      })

      console.log(`✅ Invoice created for order ${order.order_number}: ${result.id}`)

      return {
        success: true,
        siigo_invoice_id: result.id
      }

    } catch (error: any) {
      console.error(`Failed to create invoice for order ${order.order_number}:`, error)
      return {
        success: false,
        error: error.message
      }
    }
  }
}

serve(async (req: Request) => {
  const startTime = Date.now()
  let processed = 0
  let synced = 0
  const errors: Array<{ order_number: string; error: string }> = []

  try {
    console.log('🚀 Starting sales sync to SIIGO...')

    // Initialize services
    const siigoService = new SiigoSalesService()
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get pending orders (completed but not synced to SIIGO)
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select(`
        *,
        order_items(
          *,
          products(*)
        ),
        user_profiles(*)
      `)
      .eq('siigo_synced', false)
      .eq('status', 'completed')
      .limit(20) // Process in batches to avoid timeouts

    if (ordersError) {
      throw new Error(`Failed to fetch orders: ${ordersError.message}`)
    }

    if (!orders || orders.length === 0) {
      console.log('✅ No pending orders to sync')
      return new Response(JSON.stringify({
        success: true,
        processed: 0,
        synced: 0,
        errors: [],
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    console.log(`Found ${orders.length} orders to sync`)

    // Process each order
    for (const order of orders as Order[]) {
      try {
        processed++

        // Validate order has required data
        if (!order.order_items || order.order_items.length === 0) {
          throw new Error('Order has no items')
        }

        // Check if all products have SIIGO codes
        const missingCodes = order.order_items.filter(item => 
          !item.products.siigo_code && !item.products.sku
        )
        
        if (missingCodes.length > 0) {
          throw new Error(`Products missing SIIGO codes: ${missingCodes.map(item => 
            item.products.name).join(', ')}`)
        }

        // Create invoice in SIIGO
        const invoiceResult = await siigoService.createInvoice(order)

        if (invoiceResult.success) {
          // Mark order as synced
          const { error: updateError } = await supabase
            .from('orders')
            .update({
              siigo_synced: true,
              siigo_invoice_id: invoiceResult.siigo_invoice_id,
              synced_at: new Date().toISOString()
            })
            .eq('id', order.id)

          if (updateError) {
            throw new Error(`Failed to update order status: ${updateError.message}`)
          }

          synced++
          console.log(`✅ Synced order: ${order.order_number}`)
        } else {
          throw new Error(invoiceResult.error || 'Unknown error')
        }

      } catch (orderError: any) {
        console.error(`❌ Failed to sync order ${order.order_number}:`, orderError)
        errors.push({
          order_number: order.order_number,
          error: orderError.message
        })

        // Mark order with sync error for manual review
        await supabase
          .from('orders')
          .update({
            sync_error: orderError.message,
            sync_error_at: new Date().toISOString()
          })
          .eq('id', order.id)
      }
    }

    const duration = Date.now() - startTime
    const result: SyncResult = {
      success: true,
      processed,
      synced,
      errors,
      duration,
      timestamp: new Date().toISOString()
    }

    console.log(`🎉 Sales sync completed: ${synced}/${processed} orders synced in ${duration}ms`)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        'Content-Type': 'application/json'
      }
    })

  } catch (error: any) {
    const duration = Date.now() - startTime
    const result: SyncResult = {
      success: false,
      processed,
      synced,
      errors: [...errors, { order_number: 'sync_process', error: error.message }],
      duration,
      timestamp: new Date().toISOString()
    }

    console.error('❌ Sales sync failed:', error)

    return new Response(JSON.stringify(result), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    })
  }
})

// Health check endpoint
// GET /functions/v1/sync-sales?health=true
if (Deno.args.includes('--health')) {
  serve(async (req: Request) => {
    const url = new URL(req.url)
    if (url.searchParams.get('health') === 'true') {
      return new Response(JSON.stringify({
        status: 'healthy',
        service: 'sync-sales',
        timestamp: new Date().toISOString()
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }
    
    return new Response('Use ?health=true for health check', { status: 400 })
  })
}