import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse, 
  PaginatedResponse, 
  ProductFilters,
  ProductSearchFilters,
  ProductWithRelations,
  QueryOptions,
  Tables
} from './supabase'

type Product = Tables<'products'>
type Brand = Tables<'brands'>
type Category = Tables<'categories'>
type ProductImage = Tables<'product_images'>

// Helper to safely get environment variables
const getEnvVar = (key: string, defaultValue?: string): string => {
  try {
    // @ts-ignore - Vite handles import.meta correctly at runtime
    return import.meta?.env?.[key] || defaultValue || ''
  } catch (error) {
    return defaultValue || ''
  }
}

export interface CatalogFilters {
  category?: string
  brand?: string
  priceMin?: number
  priceMax?: number
  search?: string
  featured?: boolean
  page?: number
  limit?: number
}

export class ProductCatalogService extends BaseService {
  private edgeFunctionUrl: string

  constructor() {
    super(supabase)
    const supabaseUrl = getEnvVar('VITE_SUPABASE_URL', 'https://vwcnljszwldodinycxvc.supabase.co')
    this.edgeFunctionUrl = `${supabaseUrl}/functions/v1/catalog-optimized`
  }

  /**
   * Optimized catalog method using Edge Function with fallback
   * Uses multiple caching layers for maximum performance
   */
  async getCatalogProducts(
    filters: CatalogFilters = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    const cacheKey = `catalog_optimized:${JSON.stringify(filters)}`
    
    return this.executeQuery(
      async () => {
        try {
          return await this.fetchFromEdgeFunction(filters)
        } catch (error) {
          // Edge Function unavailable, falling back to direct query
          return this.getCatalogProductsDirect(filters)
        }
      },
      cacheKey,
      2 * 60 * 1000 // 2 minutes client-side cache
    )
  }

  /**
   * Edge Function implementation for optimized catalog queries
   */
  private async fetchFromEdgeFunction(filters: CatalogFilters) {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value))
      }
    })

    const response = await fetch(`${this.edgeFunctionUrl}?${params}`, {
      headers: {
        'Authorization': `Bearer ${getEnvVar('VITE_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8')}`,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`Edge Function error: ${response.statusText}`)
    }

    const result = await response.json()
    
    if (result.error) {
      return { data: null, error: new Error(result.error) }
    }

    // Transform Edge Function response to match our interface
    const transformedData = result.data.map((item: any) => ({
      ...item,
      brand: item.brand,
      category: item.category,
      product_images: item.images || []
    }))

    return {
      data: {
        data: transformedData,
        count: result.count,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        hasMore: result.hasMore
      },
      error: null
    }
  }

  /**
   * Direct database fallback using optimized view
   */
  private async getCatalogProductsDirect(filters: CatalogFilters = {}) {
    const { page = 1, limit = 20 } = filters

    let query = this.client
      .from('catalog_products_view')
      .select('*', { count: 'exact' })

    // Apply filters with optimized conditions
    query = this.applyCatalogFilters(query, filters)

    // Pagination with optimized ordering
    const offset = (page - 1) * limit
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    const result = await query

    if (result.error) {
      return { data: null, error: result.error }
    }

    // Transform view data to match interface
    const transformedData = this.transformCatalogData(result.data || [])

    return {
      data: {
        data: transformedData,
        count: result.count,
        page,
        limit,
        totalPages: Math.ceil((result.count || 0) / limit),
        hasMore: result.count ? (page * limit) < result.count : false
      },
      error: null
    }
  }

  /**
   * Apply catalog filters to query builder
   */
  private applyCatalogFilters(query: any, filters: CatalogFilters) {
    if (filters.category) {
      query = query.eq('category_slug', filters.category)
    }
    
    if (filters.brand) {
      query = query.eq('brand_slug', filters.brand)
    }
    
    if (filters.priceMin !== undefined) {
      query = query.gte('price_cents', filters.priceMin * 100)
    }
    
    if (filters.priceMax !== undefined) {
      query = query.lte('price_cents', filters.priceMax * 100)
    }
    
    if (filters.featured) {
      query = query.eq('is_featured', true)
    }
    
    if (filters.search) {
      query = query.textSearch('search_vector', filters.search, {
        config: 'spanish'
      })
    }

    return query
  }

  /**
   * Transform catalog view data to ProductWithRelations interface
   */
  private transformCatalogData(data: any[]) {
    return data.map(item => ({
      id: item.id,
      slug: item.slug,
      name: item.display_name || item.name,
      display_name: item.display_name,
      description: item.description,
      price_cents: item.price_cents,
      sale_price_cents: item.sale_price_cents,
      stock_quantity: item.stock_quantity,
      track_inventory: item.track_inventory,
      is_new: item.is_new,
      is_featured: item.is_featured,
      is_active: item.is_active,
      created_at: item.created_at,
      updated_at: item.updated_at,
      specifications: item.specifications,
      brand: {
        id: item.brand_id,
        name: item.brand_name,
        slug: item.brand_slug
      },
      category: {
        id: item.category_id,
        name: item.category_name,
        slug: item.category_slug
      },
      product_images: JSON.parse(item.images_json || '[]')
    }))
  }

  /**
   * Get individual product with optimized caching
   */
  async getProduct(
    identifier: string,
    bySlug = false
  ): Promise<ServiceResponse<ProductWithRelations>> {
    const cacheKey = `product:${identifier}`

    return this.executeQuery(
      async () => {
        const column = bySlug ? 'slug' : 'id'
        
        return this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq(column, identifier)
          .eq('is_active', true)
          .is('deleted_at', null)
          .order('display_order', { 
            referencedTable: 'product_images',
            ascending: true 
          })
          .single()
      },
      cacheKey,
      10 * 60 * 1000 // 10 minutes cache for individual products
    )
  }

  /**
   * Get products with advanced search filters
   */
  async getProducts(
    filters: ProductSearchFilters = {},
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options

    const cacheKey = `products:${JSON.stringify({ filters, options })}`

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
          .eq('is_active', true)
          .is('deleted_at', null)

        // Apply all filters
        query = this.applyProductFilters(query, filters)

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
      2 * 60 * 1000 // 2 minutes cache for product listings
    )
  }

  /**
   * Apply product filters to query
   */
  private applyProductFilters(query: any, filters: ProductSearchFilters) {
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
      shapes
    } = filters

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

    if (featured) {
      query = query.eq('is_featured', true)
    }

    if (searchQuery) {
      query = query.textSearch('search_vector', searchQuery, {
        config: 'spanish'
      })
    }

    // Apply specification filters
    if (gender) {
      query = query.contains('specifications', { genero: gender })
    }

    if (frameType) {
      query = query.contains('specifications', { tipo_armazon: frameType })
    }

    if (material) {
      query = query.contains('specifications', { material })
    }

    if (shapes?.length) {
      query = query.or(
        shapes.map(shape => `specifications->>forma.eq.${shape}`).join(',')
      )
    }

    return query
  }

  /**
   * Get featured products with caching
   */
  async getFeaturedProducts(limit = 8): Promise<ServiceResponse<ProductWithRelations[]>> {
    const cacheKey = `featured_products:${limit}`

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
          .eq('is_featured', true)
          .eq('is_active', true)
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(limit)
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache for featured products
    )
  }

  /**
   * Get related products based on brand/category
   */
  async getRelatedProducts(
    productId: string,
    limit = 4
  ): Promise<ServiceResponse<ProductWithRelations[]>> {
    const cacheKey = `related_products:${productId}:${limit}`

    return this.executeQuery(
      async () => {
        // Get current product info
        const productResult = await this.client
          .from('products')
          .select('brand_id, category_id')
          .eq('id', productId)
          .single()

        if (productResult.error || !productResult.data) {
          return { data: [], error: null }
        }

        const { brand_id, category_id } = productResult.data

        return this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .neq('id', productId)
          .eq('is_active', true)
          .is('deleted_at', null)
          .or(`brand_id.eq.${brand_id},category_id.eq.${category_id}`)
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(limit)
      },
      cacheKey,
      15 * 60 * 1000 // 15 minutes cache for related products
    )
  }

  /**
   * Search products with optimized text search
   */
  async searchProducts(
    query: string,
    filters: ProductSearchFilters = {},
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    return this.getProducts(
      { ...filters, searchQuery: query },
      options
    )
  }

  /**
   * Check product availability using RPC function
   */
  async checkProductAvailability(productId: string): Promise<ServiceResponse<boolean>> {
    const cacheKey = `product_availability:${productId}`

    return this.executeQuery(
      async () => {
        const result = await this.client
          .rpc('is_product_available', { product_uuid: productId })

        return { data: result.data || false, error: result.error }
      },
      cacheKey,
      1 * 60 * 1000 // 1 minute cache for availability
    )
  }

  /**
   * Clear product-related caches
   */
  clearProductCache(productId?: string): void {
    if (productId) {
      this.clearCache(productId)
    } else {
      this.clearCache('products:')
      this.clearCache('featured_products:')
      this.clearCache('related_products:')
      this.clearCache('catalog_optimized:')
    }
  }
}

// Export singleton instance
export const productCatalogService = new ProductCatalogService()