// ULTRATHINK Sync Inventory - Pagination Complete
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

class SiigoSyncService {
  private baseUrl = 'https://api.siigo.com'
  private username = Deno.env.get('SIIGO_USERNAME') || ''
  private accessKey = Deno.env.get('SIIGO_ACCESS_KEY') || ''
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null

  private async authenticate(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Partner-Id': 'CompuOpticaEcommerce' },
        body: JSON.stringify({ username: this.username, access_key: this.accessKey })
      })

      if (!response.ok) throw new Error(`Auth failed: ${response.status}`)

      const data = await response.json()
      this.accessToken = data.access_token
      this.tokenExpiry = new Date(Date.now() + (data.expires_in * 1000))
      return true
    } catch (error) {
      console.error('SIIGO auth failed:', error)
      return false
    }
  }

  private async makeRequest(endpoint: string): Promise<any> {
    if (!this.accessToken || !this.tokenExpiry || new Date() >= this.tokenExpiry) {
      await this.authenticate()
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.accessToken}`,
        'Partner-Id': 'CompuOpticaEcommerce'
      }
    })

    if (!response.ok) throw new Error(`SIIGO API Error: ${response.status}`)
    return await response.json()
  }

  async getAllProducts(): Promise<any[]> {
    console.log('🎯 ULTRATHINK: Fetching ALL products with pagination...')
    
    let allProducts: any[] = []
    let page = 1
    let hasMorePages = true
    
    while (hasMorePages && page <= 50) {
      console.log(`📄 Page ${page}...`)
      
      const response = await this.makeRequest(`/v1/products?page=${page}&page_size=100`)
      const pageProducts = Array.isArray(response) ? response : (response.results || response.data || [])
      
      console.log(`📊 Page ${page}: ${pageProducts.length} products`)
      
      if (pageProducts.length === 0) {
        hasMorePages = false
      } else {
        allProducts = [...allProducts, ...pageProducts]
        hasMorePages = !!(response._links?.next || response.pagination?.page < response.pagination?.total_pages)
        page++
      }
    }
    
    console.log(`🎉 ULTRATHINK: ${allProducts.length} total products fetched!`)
    return allProducts
  }
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*' } })
  }
  
  const startTime = Date.now()
  let processed = 0, created = 0, updated = 0
  const errors: string[] = []

  try {
    console.log('🚀 ULTRATHINK Sync Starting...')

    const siigoService = new SiigoSyncService()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const siigoProducts = await siigoService.getAllProducts()
    
    for (const product of siigoProducts) {
      try {
        processed++

        const { data: existing } = await supabase
          .from('products')
          .select('id')
          .eq('siigo_id', product.id)
          .single()

        const productData = {
          name: product.name,
          sku: product.code,
          price: Math.round((product.prices?.[0]?.price_list?.[0]?.value || 0) * 100),
          stock_quantity: product.available_quantity || 0,
          status: product.active ? 'active' : 'inactive',
          siigo_id: product.id,
          siigo_synced: true,
          last_synced_at: new Date().toISOString()
        }

        if (!existing) {
          // Create new product
          productData.slug = product.code.toLowerCase().replace(/[^a-z0-9]/g, '-')
          await supabase.from('products').insert(productData)
          created++
          console.log(`✅ Created: ${product.code}`)
        } else {
          // Update existing product
          await supabase.from('products').update(productData).eq('id', existing.id)
          updated++
          console.log(`🔄 Updated: ${product.code}`)
        }

      } catch (productError) {
        errors.push(`${product.code}: ${productError.message}`)
      }
    }

    const result = {
      success: true,
      total_siigo_products: siigoProducts.length,
      processed,
      created,
      updated,
      errors: errors.length,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      sample_codes: siigoProducts.slice(0, 10).map(p => `${p.code} - ${p.name}`)
    }

    console.log(`🎉 ULTRATHINK Complete: ${created} created, ${updated} updated`)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      processed,
      created,
      updated,
      duration: Date.now() - startTime
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }
})