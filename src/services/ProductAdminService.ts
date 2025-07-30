import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse, 
  PaginatedResponse,
  QueryOptions,
  Tables, 
  TablesInsert, 
  TablesUpdate,
  ProductSearchFilters,
  ProductWithRelations
} from './supabase'

type Product = Tables<'products'>
type Brand = Tables<'brands'>
type Category = Tables<'categories'>
type ProductImage = Tables<'product_images'>

export interface ProductAdminFilters extends ProductSearchFilters {
  includeInactive?: boolean
  includeDeleted?: boolean
}

export interface ProductUpdateData extends Partial<TablesUpdate<'products'>> {
  brand_id?: string
  category_id?: string
  specifications?: Record<string, any>
}

export interface ProductCreateData extends TablesInsert<'products'> {
  brand_id: string
  category_id: string
  specifications?: Record<string, any>
}

export class ProductAdminService extends BaseService {
  constructor() {
    super(supabase)
  }

  /**
   * Get all products for admin panel (including inactive/deleted)
   */
  async getAllProducts(
    filters: ProductAdminFilters = {},
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options

    const cacheKey = `admin_products:${JSON.stringify({ filters, options })}`

    return this.executeQuery(
      async () => {
        let query = this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `, { count: 'exact' })

        // Apply admin-specific filters
        query = this.applyAdminFilters(query, filters)

        // Apply sorting and pagination
        query = query
          .order(sortBy, { ascending: sortOrder === 'asc' })
          .range((page - 1) * limit, page * limit - 1)

        const result = await query

        if (result.error) return result

        return {
          data: this.buildPaginatedResponse(
            result.data || [],
            result.count,
            page,
            limit
          ),
          error: null
        }
      },
      cacheKey,
      30 * 1000 // 30 seconds cache for admin (shorter than public cache)
    )
  }

  /**
   * Apply admin-specific filters
   */
  private applyAdminFilters(query: any, filters: ProductAdminFilters) {
    const {
      brandIds,
      categoryIds,
      priceRange,
      inStock,
      featured,
      searchQuery,
      gender,
      frameType,
      material,
      shapes,
      includeInactive,
      includeDeleted
    } = filters

    // Basic filters
    if (!includeDeleted) {
      query = query.is('deleted_at', null)
    }

    if (!includeInactive) {
      query = query.eq('is_active', true)
    }

    // Standard product filters
    if (brandIds?.length) {
      query = query.in('brand_id', brandIds)
    }

    if (categoryIds?.length) {
      query = query.in('category_id', categoryIds)
    }

    if (priceRange) {
      query = query
        .gte('price_cents', priceRange[0] * 100)
        .lte('price_cents', priceRange[1] * 100)
    }

    if (inStock) {
      query = query.gt('stock_quantity', 0)
    }

    if (featured !== undefined) {
      query = query.eq('is_featured', featured)
    }

    if (searchQuery) {
      query = query.textSearch('search_vector', searchQuery, {
        config: 'spanish'
      })
    }

    // Specification filters
    if (gender) {
      query = query.contains('specifications', { genero: gender })
    }

    if (frameType) {
      query = query.contains('specifications', { forma: frameType })
    }

    if (material) {
      query = query.contains('specifications', { material })
    }

    if (shapes?.length) {
      shapes.forEach(shape => {
        query = query.contains('specifications', { forma: shape })
      })
    }

    return query
  }

  /**
   * Get product by ID for admin (including inactive)
   */
  async getProduct(productId: string): Promise<ServiceResponse<ProductWithRelations>> {
    const cacheKey = `admin_product:${productId}`

    return this.executeQuery(
      async () => {
        return this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq('id', productId)
          .is('deleted_at', null)
          .order('display_order', { 
            referencedTable: 'product_images',
            ascending: true 
          })
          .single()
      },
      cacheKey,
      2 * 60 * 1000 // 2 minutes cache for admin
    )
  }

  /**
   * Create new product
   */
  async createProduct(
    productData: ProductCreateData
  ): Promise<ServiceResponse<ProductWithRelations>> {
    return this.executeQuery(
      async () => {
        // Add timestamps
        const productWithTimestamps = {
          ...productData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }

        // Step 1: Insert the product (without relations)
        const insertResult = await this.client
          .from('products')
          .insert(productWithTimestamps)
          .select('*')
          .single()

        if (insertResult.error) return insertResult

        // Step 2: Fetch created product with relations
        const result = await this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq('id', insertResult.data.id)
          .single()

        if (result.error) return result

        // Clear relevant caches
        this.clearProductCaches()

        return result
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Update product
   */
  async updateProduct(
    productId: string,
    updateData: ProductUpdateData
  ): Promise<ServiceResponse<ProductWithRelations>> {
    return this.executeQuery(
      async () => {
        // Add updated timestamp
        const dataWithTimestamp = {
          ...updateData,
          updated_at: new Date().toISOString()
        }

        // Step 1: Update the product (without relations)
        const updateResult = await this.client
          .from('products')
          .update(dataWithTimestamp)
          .eq('id', productId)
          .select('*')
          .single()

        if (updateResult.error) return updateResult

        // Step 2: Fetch updated product with relations
        const result = await this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq('id', productId)
          .single()

        if (result.error) return result

        // Clear relevant caches
        this.clearProductCaches(productId)

        return result
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Toggle product active status
   */
  async toggleProductActive(productId: string): Promise<ServiceResponse<{ is_active: boolean }>> {
    return this.executeQuery(
      async () => {
        // First get current status
        const currentResult = await this.client
          .from('products')
          .select('is_active')
          .eq('id', productId)
          .single()

        if (currentResult.error || !currentResult.data) {
          return { data: null, error: currentResult.error || new Error('Product not found') }
        }

        const newStatus = !currentResult.data.is_active

        // Update the status
        const updateResult = await this.client
          .from('products')
          .update({ 
            is_active: newStatus,
            updated_at: new Date().toISOString()
          })
          .eq('id', productId)
          .select('is_active')
          .single()

        if (updateResult.error) {
          return { data: null, error: updateResult.error }
        }

        // Clear relevant caches
        this.clearProductCaches(productId)

        return {
          data: { is_active: newStatus },
          error: null
        }
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Update product active status directly
   */
  async updateProductActiveStatus(
    productId: string, 
    isActive: boolean
  ): Promise<ServiceResponse<{ is_active: boolean }>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('products')
          .update({ 
            is_active: isActive,
            updated_at: new Date().toISOString()
          })
          .eq('id', productId)
          .select('is_active')
          .single()

        if (result.error) {
          return { data: null, error: result.error }
        }

        // Clear relevant caches
        this.clearProductCaches(productId)

        return {
          data: { is_active: isActive },
          error: null
        }
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Soft delete product
   */
  async deleteProduct(productId: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('products')
          .update({ 
            deleted_at: new Date().toISOString(),
            is_active: false,
            updated_at: new Date().toISOString()
          })
          .eq('id', productId)

        if (result.error) {
          return { data: false, error: result.error }
        }

        // Clear relevant caches
        this.clearProductCaches(productId)

        return { data: true, error: null }
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Restore soft-deleted product
   */
  async restoreProduct(productId: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('products')
          .update({ 
            deleted_at: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', productId)

        if (result.error) {
          return { data: false, error: result.error }
        }

        // Clear relevant caches
        this.clearProductCaches(productId)

        return { data: true, error: null }
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Batch update product statuses
   */
  async batchUpdateProductStatus(
    productIds: string[],
    isActive: boolean
  ): Promise<ServiceResponse<number>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('products')
          .update({ 
            is_active: isActive,
            updated_at: new Date().toISOString()
          })
          .in('id', productIds)

        if (result.error) {
          return { data: 0, error: result.error }
        }

        // Clear all product caches
        this.clearProductCaches()

        return { data: productIds.length, error: null }
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Get product statistics for admin dashboard
   */
  async getProductStatistics(): Promise<ServiceResponse<{
    total: number
    active: number
    inactive: number
    featured: number
    lowStock: number
    outOfStock: number
  }>> {
    const cacheKey = 'product_statistics'

    return this.executeQuery(
      async () => {
        const [totalResult, activeResult, inactiveResult, featuredResult, lowStockResult, outOfStockResult] = 
          await Promise.all([
            this.client.from('products').select('id', { count: 'exact', head: true }).is('deleted_at', null),
            this.client.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true).is('deleted_at', null),
            this.client.from('products').select('id', { count: 'exact', head: true }).eq('is_active', false).is('deleted_at', null),
            this.client.from('products').select('id', { count: 'exact', head: true }).eq('is_featured', true).eq('is_active', true).is('deleted_at', null),
            this.client.from('products').select('id', { count: 'exact', head: true }).lte('stock_quantity', 10).gt('stock_quantity', 0).eq('is_active', true).is('deleted_at', null),
            this.client.from('products').select('id', { count: 'exact', head: true }).eq('stock_quantity', 0).eq('is_active', true).is('deleted_at', null)
          ])

        return {
          data: {
            total: totalResult.count || 0,
            active: activeResult.count || 0,
            inactive: inactiveResult.count || 0,
            featured: featuredResult.count || 0,
            lowStock: lowStockResult.count || 0,
            outOfStock: outOfStockResult.count || 0
          },
          error: null
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache for statistics
    )
  }

  /**
   * Update product inventory
   */
  async updateProductInventory(
    productId: string,
    stockQuantity: number,
    trackInventory = true
  ): Promise<ServiceResponse<{ stock_quantity: number; track_inventory: boolean }>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('products')
          .update({ 
            stock_quantity: stockQuantity,
            track_inventory: trackInventory,
            updated_at: new Date().toISOString()
          })
          .eq('id', productId)
          .select('stock_quantity, track_inventory')
          .single()

        if (result.error) {
          return { data: null, error: result.error }
        }

        // Clear relevant caches
        this.clearProductCaches(productId)

        return result
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Bulk inventory update
   */
  async bulkUpdateInventory(
    updates: Array<{ productId: string; stockQuantity: number }>
  ): Promise<ServiceResponse<number>> {
    return this.executeQuery(
      async () => {
        const promises = updates.map(({ productId, stockQuantity }) =>
          this.client
            .from('products')
            .update({ 
              stock_quantity: stockQuantity,
              updated_at: new Date().toISOString()
            })
            .eq('id', productId)
        )

        const results = await Promise.all(promises)
        
        const errorResults = results.filter(r => r.error)
        if (errorResults.length > 0) {
          return { data: 0, error: errorResults[0].error }
        }

        // Clear all product caches
        this.clearProductCaches()

        return { data: updates.length, error: null }
      },
      null, // No cache for write operations
      0
    )
  }

  /**
   * Clear product-related caches
   */
  private clearProductCaches(productId?: string): void {
    if (productId) {
      this.clearCache(`product:${productId}`)
      this.clearCache(`admin_product:${productId}`)
      this.clearCache(`product_availability:${productId}`)
    }
    
    // Clear general caches
    this.clearCache('products:')
    this.clearCache('admin_products:')
    this.clearCache('featured_products:')
    this.clearCache('related_products:')
    this.clearCache('catalog_optimized:')
    this.clearCache('product_statistics')
  }
}

// Export singleton instance
export const productAdminService = new ProductAdminService()