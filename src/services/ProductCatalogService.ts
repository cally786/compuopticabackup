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
  private edgeFunctionUrl: string | null = null

  constructor() {
    super(supabase)
    // Initialize URL lazily to avoid env var timing issues
    this.initializeUrl()
  }

  private initializeUrl() {
    try {
      const supabaseUrl = getEnvVar('VITE_SUPABASE_URL')
      if (supabaseUrl) {
        this.edgeFunctionUrl = `${supabaseUrl}/functions/v1/catalog-optimized`
      }
    } catch (error) {
      console.warn('Failed to initialize edge function URL:', error)
    }
  }

  private getEdgeFunctionUrl(): string {
    if (!this.edgeFunctionUrl) {
      this.initializeUrl()
      if (!this.edgeFunctionUrl) {
        throw new Error('VITE_SUPABASE_URL environment variable is required')
      }
    }
    return this.edgeFunctionUrl
  }

  /**
   * Optimized catalog method using Edge Function with fallback
   * Uses multiple caching layers for maximum performance
   */
  async getCatalogProducts(
    filters: CatalogFilters = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    // TEMPORARY FIX: Bypass executeQuery to solve infinite loading
    try {
      console.log('📊 Using catalog_products_view for optimized results (direct)')
      return this.getCatalogProductsDirect(filters)
    } catch (error) {
      console.error('📊 Catalog view query failed:', error)
      return { data: null, error: error as Error }
    }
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

    const response = await fetch(`${this.getEdgeFunctionUrl()}?${params}`, {
      headers: {
        'Authorization': `Bearer ${getEnvVar('VITE_SUPABASE_ANON_KEY') || (() => {
          throw new Error('VITE_SUPABASE_ANON_KEY environment variable is required')
        })()}`,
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
    console.log('🔍 getCatalogProductsDirect called with filters:', filters)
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
   * Apply filters for direct products query
   */
  private applyDirectProductFilters(query: any, filters: CatalogFilters) {
    // ALWAYS filter to only show active products
    query = query.eq('is_active', true)
    
    // ALWAYS filter to exclude variant children (only show parent and standalone)
    query = query.neq('variant_type', 'variant')
    
    if (filters.category) {
      query = query.eq('categories.slug', filters.category)
    }
    
    if (filters.brand) {
      query = query.eq('brands.slug', filters.brand)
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
      const searchTerm = filters.search.toLowerCase()
      console.log('🔍 Direct products search term:', filters.search, '→', searchTerm)
      
      // Use flexible ILIKE search with ALL available fields including technical_name
      query = query.or(`name.ilike.%${searchTerm}%,commercial_name.ilike.%${searchTerm}%,technical_name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%,brands.name.ilike.%${searchTerm}%,categories.name.ilike.%${searchTerm}%`)
      
      console.log('🔍 Applied search filter for:', searchTerm)
    }

    return query
  }

  /**
   * Transform direct products data to ProductWithRelations interface
   */
  private transformDirectProductsData(data: any[]): ProductWithRelations[] {
    console.log('🔍 Transforming direct products data, first item:', data[0])
    return data.map(item => ({
      id: item.id,
      slug: item.slug,
      name: item.commercial_name || item.name,
      commercial_name: item.commercial_name || item.name,
      technical_name: item.technical_name,
      display_name: item.technical_name || item.display_name,
      description: item.description,
      sku: item.sku,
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
      brand: item.brands ? {
        id: item.brands.id,
        name: item.brands.name,
        slug: item.brands.slug
      } : null,
      category: item.categories ? {
        id: item.categories.id,
        name: item.categories.name,
        slug: item.categories.slug
      } : null,
      product_images: item.product_images || []
    }))
  }

  /**
   * Apply catalog filters to query builder
   */
  private applyCatalogFilters(query: any, filters: CatalogFilters) {
    // ALWAYS filter to only show active products
    query = query.eq('is_active', true)
    
    // Note: variant_type filtering is handled at the view level
    // since catalog_products_view already excludes variant children
    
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
      const searchTerm = filters.search.toLowerCase()
      console.log('🔍 Catalog search term:', filters.search, '→', searchTerm)
      
      // Search by commercial name (display_name or name if display_name is null)
      query = query.or(`display_name.ilike.%${searchTerm}%,name.ilike.%${searchTerm}%`)
      
      console.log('🔍 Applied search filter for name/display_name:', searchTerm)
    }

    return query
  }

  /**
   * Transform catalog view data to ProductWithRelations interface
   */
  private transformCatalogData(data: any[]) {
    console.log('🔍 Transforming catalog data, first item:', data[0])
    return data.map(item => ({
      id: item.id,
      slug: item.slug,
      name: item.name, // Use commercial name from catalog view
      commercial_name: item.name, // Commercial name is in the 'name' field 
      display_name: item.display_name, // Technical name is in display_name field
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
      
      // ✨ NEW: Include variant fields
      variant_type: item.variant_type,
      variant_attributes: item.variant_attributes,
      variant_parent_id: item.variant_parent_id,
      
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
      product_images: typeof item.images_json === 'string' ? JSON.parse(item.images_json || '[]') : (item.images_json || [])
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
            product_images(*),
            offer_type,
            special_offer_text,
            commercial_name,
            variant_attributes,
            landing_page_price_cents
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
   * Get product by landing page token
   */
  async getProductByLandingPageToken(
    token: string
  ): Promise<ServiceResponse<ProductWithRelations>> {
    const cacheKey = `product_by_token:${token}`

    return this.executeQuery(
      async () => {
        return this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*),
            offer_type,
            special_offer_text,
            commercial_name,
            variant_attributes,
            landing_page_price_cents
          `)
          .eq('landing_page_token', token)
          .eq('landing_page_enabled', true)
          .eq('is_active', true)
          .is('deleted_at', null)
          .order('display_order', { 
            referencedTable: 'product_images',
            ascending: true 
          })
          .single()
      },
      cacheKey,
      10 * 60 * 1000 // 10 minutes cache for landing page products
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

    // ALWAYS exclude variant children from catalog
    query = query.neq('variant_type', 'variant')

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
      const searchTerm = `%${searchQuery.toLowerCase()}%`
      // Use flexible ILIKE search with only available fields
      query = query.or(
        `name.ilike.${searchTerm},` +
        `commercial_name.ilike.${searchTerm},` +
        `technical_name.ilike.${searchTerm},` +
        `sku.ilike.${searchTerm},` +
        `brand_name.ilike.${searchTerm},` +
        `category_name.ilike.${searchTerm}`
      )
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
   * Get variants for a parent product (including the parent itself)
   */
  async getProductWithVariants(
    productId: string
  ): Promise<ServiceResponse<{
    parent: ProductWithRelations,
    variants: ProductWithRelations[]
  }>> {
    const cacheKey = `product_with_variants:${productId}`

    return this.executeQuery(
      async () => {
        // Get the parent product
        const parentResult = await this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq('id', productId)
          .eq('is_active', true)
          .single()

        if (parentResult.error || !parentResult.data) {
          return { data: null, error: parentResult.error }
        }

        // If it's not a parent, just return it as is
        if (parentResult.data.variant_type !== 'parent') {
          return {
            data: {
              parent: parentResult.data,
              variants: []
            },
            error: null
          }
        }

        // Get all variants of this parent
        const variantsResult = await this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq('variant_parent_id', productId)
          .eq('is_active', true)
          .order('position_in_variant', { ascending: true })

        if (variantsResult.error) {
          return { data: null, error: variantsResult.error }
        }

        return {
          data: {
            parent: parentResult.data,
            variants: variantsResult.data || []
          },
          error: null
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache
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