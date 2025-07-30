// ULTRATHINK Complete Sync - Simple Version
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

class SiigoService {
  private baseUrl = 'https://api.siigo.com'
  private username = Deno.env.get('SIIGO_USERNAME') || ''
  private accessKey = Deno.env.get('SIIGO_ACCESS_KEY') || ''
  private accessToken: string | null = null

  async authenticate(): Promise<void> {
    const response = await fetch(`${this.baseUrl}/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Partner-Id': 'CompuOpticaEcommerce' },
      body: JSON.stringify({ username: this.username, access_key: this.accessKey })
    })
    const data = await response.json()
    this.accessToken = data.access_token
  }

  async getAllProducts(): Promise<any[]> {
    if (!this.accessToken) await this.authenticate()
    
    let allProducts: any[] = []
    let page = 1
    let hasMore = true
    
    while (hasMore && page <= 50) {
      const response = await fetch(`${this.baseUrl}/v1/products?page=${page}&page_size=100`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Partner-Id': 'CompuOpticaEcommerce'
        }
      })
      
      const data = await response.json()
      const products = data.results || data.data || []
      
      if (products.length === 0) {
        hasMore = false
      } else {
        allProducts = [...allProducts, ...products]
        hasMore = !!(data._links?.next)
        page++
      }
    }
    
    return allProducts
  }
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  try {
    const siigo = new SiigoService()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const products = await siigo.getAllProducts()
    let created = 0, updated = 0

    for (const product of products) {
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
        productData.slug = product.code.toLowerCase().replace(/[^a-z0-9]/g, '-')
        await supabase.from('products').insert(productData)
        created++
      } else {
        await supabase.from('products').update(productData).eq('id', existing.id)
        updated++
      }
    }

    return new Response(JSON.stringify({
      success: true,
      total_products: products.length,
      created,
      updated,
      timestamp: new Date().toISOString()
    }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }
})