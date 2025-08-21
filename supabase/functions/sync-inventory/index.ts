// ULTRATHINK Sync - ENHANCED VERSION with display_name and warehouses
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface SiigoAuthResponse {
  access_token: string
  expires_in: number
  token_type: string
}

interface SiigoProduct {
  id: string
  code: string
  name: string
  description?: string
  price: number
  available_quantity: number
  minimum_stock?: number
  active: boolean
  additional_fields?: {
    brand?: string
    barcode?: string
    model?: string
    tariff?: string
  }
  account_group?: {
    id: number
    name: string
  }
  tax_included?: boolean
  taxes?: Array<{ id: number }>
  warehouses?: Array<{
    id: number
    name: string
    quantity: number
  }>
  unit?: {
    code: string
    name: string
  }
  brand?: string
  barcode?: string
  model?: string
  tariff?: string
  unit_code?: string
  unit_name?: string
  prices?: any[]
}

interface SyncResult {
  success: boolean
  processed: number
  updated: number
  created: number
  actuallyUpdated: number
  deleted: number
  orphanedProducts: number
  errors: string[]
  duration: number
  timestamp: string
  warehousesCreated: number
  stockRecordsUpdated: number
}

class SiigoSyncService {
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

  async getInventory(): Promise<SiigoProduct[]> {
    try {
      console.log('📦 ULTRATHINK: Fetching ALL inventory from SIIGO with pagination...')
      
      let allProducts: any[] = []
      let page = 1
      let hasMorePages = true
      
      while (hasMorePages && page <= 50) {
        console.log(`📄 Fetching page ${page} from SIIGO...`)
        
        const response = await this.makeRequest(`/v1/products?page=${page}&page_size=100`)
        
        const pageProducts = Array.isArray(response) ? response : (response.results || response.data || [])
        console.log(`📊 Page ${page}: Found ${pageProducts.length} products`)
        
        if (pageProducts.length === 0) {
          console.log('🛑 No products found on this page, stopping pagination')
          hasMorePages = false
        } else {
          allProducts = [...allProducts, ...pageProducts]
          hasMorePages = !!(response._links?.next || response.pagination?.page < response.pagination?.total_pages)
          
          if (hasMorePages) {
            console.log(`➡️ More pages available, continuing to page ${page + 1}`)
            page++
          } else {
            console.log('✅ Reached last page')
          }
        }
      }
      
      console.log(`🎉 ULTRATHINK: Successfully fetched ${allProducts.length} total products from SIIGO`)
      
      return allProducts
    } catch (error) {
      console.error('Failed to get inventory from SIIGO:', error)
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
  let updated = 0
  let created = 0
  let actuallyUpdated = 0
  let warehousesCreated = 0
  let stockRecordsUpdated = 0
  let deleted = 0
  let orphanedProducts = 0
  const errors: string[] = []

  try {
    console.log('🚀 ULTRATHINK: Starting enhanced inventory sync from SIIGO...')

    const siigoService = new SiigoSyncService()
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const siigoProducts = await siigoService.getInventory()
    console.log(`Processing ${siigoProducts.length} products from SIIGO`)

    // ✅ ULTRATHINK FIX: Create default category and brand for products without them
    let defaultCategoryId: string | null = null
    let defaultBrandId: string | null = null

    // Get or create default category
    const { data: defaultCategory, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('name', 'SIIGO Import')
      .single()

    if (categoryError && categoryError.code === 'PGRST116') {
      // Create default category
      const { data: newCategory, error: createCategoryError } = await supabase
        .from('categories')
        .insert({
          name: 'SIIGO Import',
          slug: 'siigo-import',
          description: 'Productos importados desde SIIGO',
          lft: 1,
          rgt: 2,
          level: 0,
          is_active: true
        })
        .select('id')
        .single()

      if (createCategoryError) {
        throw new Error(`Failed to create default category: ${createCategoryError.message}`)
      }
      defaultCategoryId = newCategory?.id
      console.log('✅ Created default category: SIIGO Import')
    } else if (!categoryError) {
      defaultCategoryId = defaultCategory.id
    }

    // Get or create default brand
    const { data: defaultBrand, error: brandError } = await supabase
      .from('brands')
      .select('id')
      .eq('name', 'SIIGO Import')
      .single()

    if (brandError && brandError.code === 'PGRST116') {
      // Create default brand
      const { data: newBrand, error: createBrandError } = await supabase
        .from('brands')
        .insert({
          name: 'SIIGO Import',
          slug: 'siigo-import',
          description: 'Productos importados desde SIIGO',
          is_active: true
        })
        .select('id')
        .single()

      if (createBrandError) {
        throw new Error(`Failed to create default brand: ${createBrandError.message}`)
      }
      defaultBrandId = newBrand?.id
      console.log('✅ Created default brand: SIIGO Import')
    } else if (!brandError) {
      defaultBrandId = defaultBrand.id
    }

    if (!defaultCategoryId || !defaultBrandId) {
      throw new Error('Failed to ensure default category and brand exist')
    }

    // 🏢 ULTRATHINK ENHANCEMENT: Process warehouses from all products
    const warehousesSet = new Set<string>()
    for (const siigoProduct of siigoProducts) {
      if (siigoProduct.warehouses && siigoProduct.warehouses.length > 0) {
        for (const warehouse of siigoProduct.warehouses) {
          warehousesSet.add(JSON.stringify({
            siigo_id: warehouse.id,
            name: warehouse.name
          }))
        }
      }
    }

    // Create/update warehouses
    for (const warehouseStr of warehousesSet) {
      const warehouseData = JSON.parse(warehouseStr)
      
      const { data: existingWarehouse, error: warehouseSelectError } = await supabase
        .from('warehouses')
        .select('id')
        .eq('siigo_id', warehouseData.siigo_id)
        .single()

      if (warehouseSelectError && warehouseSelectError.code === 'PGRST116') {
        // Create new warehouse
        const { error: warehouseInsertError } = await supabase
          .from('warehouses')
          .insert({
            siigo_id: warehouseData.siigo_id,
            name: warehouseData.name,
            description: `Bodega ${warehouseData.name} sincronizada desde SIIGO`,
            is_active: true
          })

        if (!warehouseInsertError) {
          warehousesCreated++
          console.log(`🏢 Created warehouse: ${warehouseData.name}`)
        } else {
          console.error(`Failed to create warehouse ${warehouseData.name}:`, warehouseInsertError)
        }
      }
    }

    for (const siigoProduct of siigoProducts) {
      try {
        processed++

        // Check if product exists in our database by siigo_id
        const { data: existingProduct, error: selectError } = await supabase
          .from('products')
          .select('id, siigo_id, stock_quantity, price_cents, last_synced_at')
          .eq('siigo_id', siigoProduct.id)
          .single()

        if (selectError && selectError.code !== 'PGRST116') {
          throw selectError
        }

        const isNewProduct = !existingProduct

        // ✅ ULTRATHINK ENHANCEMENT: Include display_name field
        const productData: any = {
          name: siigoProduct.name || `Product ${siigoProduct.code}`, // Technical name from SIIGO
          display_name: siigoProduct.name || `Product ${siigoProduct.code}`, // 🎨 NEW: Display name (initially same as technical, can be customized later)
          description: siigoProduct.description || '',
          sku: siigoProduct.code,
          price_cents: Math.round((siigoProduct.prices?.[0]?.price_list?.[0]?.value || 0) * 100),
          stock_quantity: 0, // Will be calculated from warehouses
          low_stock_threshold: siigoProduct.minimum_stock || 5,
          barcode: siigoProduct.additional_fields?.barcode || siigoProduct.barcode || null,
          siigo_id: siigoProduct.id,
          siigo_synced: true,
          last_synced_at: new Date().toISOString(),
          track_inventory: true,
          is_featured: false,
          is_new: false,
          discontinued: false
        }

        // 🚨 BUSINESS RULE: Only set is_active for NEW products (inactive by default)
        // For existing products, preserve the current is_active state set manually
        if (isNewProduct) {
          productData.is_active = false; // New SIIGO products start inactive by default
        }
        // For updates: is_active is intentionally omitted to preserve current state

        // ✅ ULTRATHINK FIX: Handle brand and category properly
        let brandId = defaultBrandId
        let categoryId = defaultCategoryId

        // Try to get/create specific brand
        const brandName = siigoProduct.additional_fields?.brand || siigoProduct.brand
        if (brandName && brandName.trim() !== '') {
          const { data: brand, error: brandError } = await supabase
            .from('brands')
            .select('id')
            .eq('name', brandName)
            .single()

          if (brandError && brandError.code === 'PGRST116') {
            // Brand doesn't exist, create it
            const { data: newBrand, error: createBrandError } = await supabase
              .from('brands')
              .insert({
                name: brandName,
                slug: brandName.toLowerCase().replace(/\\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
                description: `Productos de la marca ${brandName}`,
                is_active: true
              })
              .select('id')
              .single()

            if (!createBrandError && newBrand) {
              brandId = newBrand.id
              console.log(`✅ Created brand: ${brandName}`)
            } else {
              console.warn(`Failed to create brand ${brandName}, using default`)
            }
          } else if (!brandError && brand) {
            brandId = brand.id
          }
        }

        // Try to get/create specific category
        if (siigoProduct.account_group?.name) {
          const categoryName = siigoProduct.account_group.name
          const { data: category, error: categoryError } = await supabase
            .from('categories')
            .select('id')
            .eq('name', categoryName)
            .single()

          if (categoryError && categoryError.code === 'PGRST116') {
            // Category doesn't exist, create it
            const { data: newCategory, error: createCategoryError } = await supabase
              .from('categories')
              .insert({
                name: categoryName,
                slug: categoryName.toLowerCase().replace(/\\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
                description: `Productos de la categoría ${categoryName}`,
                parent_id: null,
                lft: 1,
                rgt: 2,
                level: 0,
                is_active: true
              })
              .select('id')
              .single()

            if (!createCategoryError && newCategory) {
              categoryId = newCategory.id
              console.log(`✅ Created category: ${categoryName}`)
            } else {
              console.warn(`Failed to create category ${categoryName}, using default`)
            }
          } else if (!categoryError && category) {
            categoryId = category.id
          }
        }

        // ✅ ULTRATHINK FIX: Ensure required fields are set
        productData.brand_id = brandId
        productData.category_id = categoryId

        let productId: string

        if (isNewProduct) {
          // ✅ ULTRATHINK FIX: Add required fields for new products
          productData.slug = siigoProduct.code.toLowerCase().replace(/[^a-z0-9]/g, '-')
          productData.created_at = new Date().toISOString()

          const { data: insertedProduct, error: insertError } = await supabase
            .from('products')
            .insert(productData)
            .select('id')
            .single()

          if (insertError) {
            throw insertError
          }

          productId = insertedProduct.id
          updated++
          created++
          console.log(`✅ Created new product: ${siigoProduct.code} - ${siigoProduct.name}`)
        } else {
          // Update existing product
          const { error: updateError } = await supabase
            .from('products')
            .update(productData)
            .eq('id', existingProduct.id)

          if (updateError) {
            throw updateError
          }

          productId = existingProduct.id
          updated++
          actuallyUpdated++
          console.log(`✅ Updated product: ${siigoProduct.code} - ${siigoProduct.name}`)
        }

        // 🏢 ULTRATHINK ENHANCEMENT: Handle warehouse stock
        if (siigoProduct.warehouses && siigoProduct.warehouses.length > 0) {
          for (const siigoWarehouse of siigoProduct.warehouses) {
            try {
              // Get warehouse ID
              const { data: warehouse, error: warehouseError } = await supabase
                .from('warehouses')
                .select('id')
                .eq('siigo_id', siigoWarehouse.id)
                .single()

              if (warehouseError) {
                console.warn(`Warehouse ${siigoWarehouse.id} not found for product ${siigoProduct.code}`)
                continue
              }

              // Upsert product stock
              const { error: stockError } = await supabase
                .from('product_stock')
                .upsert({
                  product_id: productId,
                  warehouse_id: warehouse.id,
                  quantity: siigoWarehouse.quantity || 0
                }, {
                  onConflict: 'product_id,warehouse_id'
                })

              if (stockError) {
                console.error(`Failed to update stock for product ${siigoProduct.code} in warehouse ${siigoWarehouse.name}:`, stockError)
              } else {
                stockRecordsUpdated++
                console.log(`📦 Updated stock: ${siigoProduct.code} in ${siigoWarehouse.name} = ${siigoWarehouse.quantity}`)
              }
            } catch (stockUpdateError) {
              console.error(`Error updating stock for product ${siigoProduct.code}:`, stockUpdateError)
            }
          }
        } else {
          // If no warehouses info, create a default stock record with available_quantity
          console.log(`📦 No warehouse info for ${siigoProduct.code}, using available_quantity: ${siigoProduct.available_quantity}`)
          
          // Use total available_quantity in products table (trigger will handle)
          await supabase
            .from('products')
            .update({ stock_quantity: siigoProduct.available_quantity || 0 })
            .eq('id', productId)
        }

      } catch (productError) {
        const errorMsg = `Failed to sync product ${siigoProduct.code}: ${productError.message}`
        console.error(errorMsg)
        errors.push(errorMsg)
      }
    }

    // 🗑️ ULTRATHINK: DELETE ORPHANED PRODUCTS - Products in DB but not in SIIGO
    console.log('🔍 ULTRATHINK: Checking for orphaned products (exist in DB but not in SIIGO)...')
    
    try {
      // Get all products that have siigo_id (were synced from SIIGO)
      const { data: localProducts, error: localProductsError } = await supabase
        .from('products')
        .select('id, siigo_id, sku, name')
        .not('siigo_id', 'is', null)

      if (localProductsError) {
        throw new Error(`Failed to get local products: ${localProductsError.message}`)
      }

      if (!localProducts || localProducts.length === 0) {
        console.log('✅ No local products with siigo_id found, skipping orphan cleanup')
      } else {
        console.log(`🔍 Found ${localProducts.length} local products with siigo_id`)
        
        // Create set of SIIGO product IDs for fast lookup
        const siigoProductIds = new Set(siigoProducts.map(p => p.id))
        console.log(`📊 SIIGO has ${siigoProductIds.size} products`)

        // Find orphaned products (exist locally but not in SIIGO)
        const orphanedProductsList = localProducts.filter(localProduct => 
          !siigoProductIds.has(localProduct.siigo_id)
        )

        orphanedProducts = orphanedProductsList.length
        console.log(`🚨 Found ${orphanedProducts} orphaned products to delete`)

        if (orphanedProductsList.length > 0) {
          console.log('🗑️ ULTRATHINK: Deleting orphaned products...')
          
          for (const orphanedProduct of orphanedProductsList) {
            try {
              console.log(`🗑️ Deleting orphaned product: ${orphanedProduct.sku} - ${orphanedProduct.name} (SIIGO ID: ${orphanedProduct.siigo_id})`)
              
              // Delete the product (this will cascade to related tables due to foreign key constraints)
              const { error: deleteError } = await supabase
                .from('products')
                .delete()
                .eq('id', orphanedProduct.id)

              if (deleteError) {
                throw new Error(`Failed to delete product ${orphanedProduct.sku}: ${deleteError.message}`)
              }

              deleted++
              console.log(`✅ Successfully deleted orphaned product: ${orphanedProduct.sku}`)

            } catch (deleteError) {
              const errorMsg = `Failed to delete orphaned product ${orphanedProduct.sku}: ${deleteError.message}`
              console.error(errorMsg)
              errors.push(errorMsg)
            }
          }
          
          console.log(`🎉 ULTRATHINK: Deleted ${deleted} orphaned products`)
        } else {
          console.log('✅ No orphaned products found - all local products exist in SIIGO')
        }
      }
    } catch (orphanCleanupError) {
      const errorMsg = `Failed to cleanup orphaned products: ${orphanCleanupError.message}`
      console.error(errorMsg)
      errors.push(errorMsg)
    }

    const duration = Date.now() - startTime
    const result: SyncResult = {
      success: true,
      processed,
      updated,
      created,
      actuallyUpdated,
      deleted,
      orphanedProducts,
      errors,
      duration,
      timestamp: new Date().toISOString(),
      warehousesCreated,
      stockRecordsUpdated
    }

    console.log(`🎉 ULTRATHINK: Enhanced inventory sync completed successfully!`)
    console.log(`📊 Results: ${created} created, ${actuallyUpdated} updated, ${deleted} deleted, ${warehousesCreated} warehouses created, ${stockRecordsUpdated} stock records updated`)
    console.log(`🗑️ Orphaned products cleaned: ${orphanedProducts}`)
    console.log(`❌ Errors: ${errors.length}`)
    console.log(`⏱️ Duration: ${duration}ms`)

    const debugResult = {
      ...result,
      total_siigo_products: siigoProducts.length,
      success_rate: `${((processed - errors.length) / processed * 100).toFixed(1)}%`,
      sample_products: siigoProducts.slice(0, 3).map(p => ({
        id: p.id,
        code: p.code,
        name: p.name,
        display_name: p.name, // Now includes display_name
        price: p.prices?.[0]?.price_list?.[0]?.value || 0,
        available_quantity: p.available_quantity,
        brand: p.additional_fields?.brand || p.brand || 'N/A',
        category: p.account_group?.name || 'N/A',
        warehouses: p.warehouses?.map(w => `${w.name}: ${w.quantity}`) || []
      })),
      error_summary: errors.slice(0, 5) // First 5 errors only
    }

    return new Response(JSON.stringify(debugResult), {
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
      updated,
      created,
      actuallyUpdated,
      deleted,
      orphanedProducts,
      errors: [...errors, error.message],
      duration,
      timestamp: new Date().toISOString(),
      warehousesCreated,
      stockRecordsUpdated
    }

    console.error('❌ ULTRATHINK: Enhanced inventory sync failed:', error)

    return new Response(JSON.stringify(result), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    })
  }
})