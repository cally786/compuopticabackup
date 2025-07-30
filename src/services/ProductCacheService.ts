import { supabase, BaseService } from './supabase'
import type { ServiceResponse, Tables } from './supabase'

type Brand = Tables<'brands'>
type Category = Tables<'categories'>
type ProductImage = Tables<'product_images'>

export interface CacheConfiguration {
  ttl: number
  enableCompression?: boolean
  enablePrefetch?: boolean
}

export interface CacheStats {
  hits: number
  misses: number
  hitRate: number
  totalSize: number
  entryCount: number
}

export class ProductCacheService extends BaseService {
  private cacheStats: Map<string, { hits: number; misses: number }>
  private compressionEnabled: boolean
  private prefetchEnabled: boolean

  constructor() {
    super(supabase)
    this.cacheStats = new Map()
    this.compressionEnabled = true
    this.prefetchEnabled = true
  }

  /**
   * Enhanced cache get with statistics tracking
   */
  getCachedData<T>(key: string): T | null {
    const cached = this.cache.get(key)
    
    if (!cached) {
      this.incrementMiss(key)
      return null
    }

    if (Date.now() - cached.timestamp > cached.ttl) {
      this.cache.delete(key)
      this.incrementMiss(key)
      return null
    }

    this.incrementHit(key)
    return this.decompressData(cached.data)
  }

  /**
   * Enhanced cache set with compression and TTL management
   */
  setCachedData<T>(key: string, data: T, ttl: number): void {
    const compressedData = this.compressData(data)
    
    this.cache.set(key, {
      data: compressedData,
      timestamp: Date.now(),
      ttl
    })

    // Cleanup old entries if cache is getting too large
    if (this.cache.size > 1000) {
      this.cleanupOldEntries()
    }
  }

  /**
   * Prefetch commonly accessed data
   */
  async prefetchCommonData(): Promise<void> {
    if (!this.prefetchEnabled) return

    try {
      // Prefetch categories and brands (rarely change)
      await Promise.all([
        this.prefetchCategories(),
        this.prefetchBrands(),
        this.prefetchFeaturedProducts()
      ])
    } catch (error) {
      // Silent fail for prefetch operations
    }
  }

  /**
   * Prefetch categories with long TTL
   */
  private async prefetchCategories(): Promise<void> {
    const cacheKey = 'categories:all'
    
    if (this.getCachedData(cacheKey)) return

    const result = await this.client
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('lft')

    if (result.data) {
      this.setCachedData(cacheKey, result.data, 30 * 60 * 1000) // 30 minutes
    }
  }

  /**
   * Prefetch brands with long TTL
   */
  private async prefetchBrands(): Promise<void> {
    const cacheKey = 'brands:all'
    
    if (this.getCachedData(cacheKey)) return

    const result = await this.client
      .from('brands')
      .select('*')
      .eq('is_active', true)
      .order('name')

    if (result.data) {
      this.setCachedData(cacheKey, result.data, 30 * 60 * 1000) // 30 minutes
    }
  }

  /**
   * Prefetch featured products
   */
  private async prefetchFeaturedProducts(): Promise<void> {
    const cacheKey = 'featured_products:8'
    
    if (this.getCachedData(cacheKey)) return

    const result = await this.client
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
      .limit(8)

    if (result.data) {
      this.setCachedData(cacheKey, result.data, 5 * 60 * 1000) // 5 minutes
    }
  }

  /**
   * Get categories with enhanced caching
   */
  async getCategories(): Promise<ServiceResponse<Category[]>> {
    const cacheKey = 'categories:all'
    const cached = this.getCachedData<Category[]>(cacheKey)

    if (cached) {
      return { data: cached, error: null, success: true }
    }

    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('lft')
      },
      cacheKey,
      30 * 60 * 1000 // 30 minutes cache
    )
  }

  /**
   * Get category by slug with caching
   */
  async getCategoryBySlug(slug: string): Promise<ServiceResponse<Category>> {
    const cacheKey = `category:${slug}`
    const cached = this.getCachedData<Category>(cacheKey)

    if (cached) {
      return { data: cached, error: null, success: true }
    }

    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select('*')
          .eq('slug', slug)
          .eq('is_active', true)
          .single()
      },
      cacheKey,
      30 * 60 * 1000 // 30 minutes cache
    )
  }

  /**
   * Get brands with enhanced caching
   */
  async getBrands(): Promise<ServiceResponse<Brand[]>> {
    const cacheKey = 'brands:all'
    const cached = this.getCachedData<Brand[]>(cacheKey)

    if (cached) {
      return { data: cached, error: null, success: true }
    }

    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .eq('is_active', true)
          .order('name')
      },
      cacheKey,
      30 * 60 * 1000 // 30 minutes cache
    )
  }

  /**
   * Get brand by slug with caching
   */
  async getBrandBySlug(slug: string): Promise<ServiceResponse<Brand>> {
    const cacheKey = `brand:${slug}`
    const cached = this.getCachedData<Brand>(cacheKey)

    if (cached) {
      return { data: cached, error: null, success: true }
    }

    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .eq('slug', slug)
          .eq('is_active', true)
          .single()
      },
      cacheKey,
      30 * 60 * 1000 // 30 minutes cache
    )
  }

  /**
   * Get product images with caching
   */
  async getProductImages(productId: string): Promise<ServiceResponse<ProductImage[]>> {
    const cacheKey = `product_images:${productId}`
    const cached = this.getCachedData<ProductImage[]>(cacheKey)

    if (cached) {
      return { data: cached, error: null, success: true }
    }

    return this.executeQuery(
      async () => {
        return this.client
          .from('product_images')
          .select('*')
          .eq('product_id', productId)
          .eq('is_active', true)
          .order('display_order')
      },
      cacheKey,
      15 * 60 * 1000 // 15 minutes cache
    )
  }

  /**
   * Intelligent cache warming for popular products
   */
  async warmCache(productIds?: string[]): Promise<void> {
    try {
      // If no specific products, warm cache with featured products
      if (!productIds) {
        await this.prefetchFeaturedProducts()
        return
      }

      // Warm cache for specific products
      const promises = productIds.map(async (productId) => {
        const cacheKey = `product:${productId}`
        
        if (this.getCachedData(cacheKey)) return

        const result = await this.client
          .from('products')
          .select(`
            *,
            brand:brands(*),
            category:categories(*),
            product_images(*)
          `)
          .eq('id', productId)
          .eq('is_active', true)
          .is('deleted_at', null)
          .single()

        if (result.data) {
          this.setCachedData(cacheKey, result.data, 10 * 60 * 1000) // 10 minutes
        }
      })

      await Promise.all(promises)
    } catch (error) {
      // Silent fail for cache warming
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): CacheStats {
    let totalHits = 0
    let totalMisses = 0
    let totalSize = 0

    for (const [key, stats] of this.cacheStats) {
      totalHits += stats.hits
      totalMisses += stats.misses
    }

    // Calculate approximate cache size
    for (const [key, cached] of this.cache) {
      totalSize += JSON.stringify(cached.data).length
    }

    const totalRequests = totalHits + totalMisses
    const hitRate = totalRequests > 0 ? (totalHits / totalRequests) * 100 : 0

    return {
      hits: totalHits,
      misses: totalMisses,
      hitRate: Math.round(hitRate * 100) / 100,
      totalSize,
      entryCount: this.cache.size
    }
  }

  /**
   * Clear cache with pattern matching and statistics reset
   */
  clearCacheWithStats(pattern?: string): void {
    const keysToRemove: string[] = []

    if (!pattern) {
      this.cache.clear()
      this.cacheStats.clear()
      return
    }

    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        keysToRemove.push(key)
      }
    }

    keysToRemove.forEach(key => {
      this.cache.delete(key)
      this.cacheStats.delete(key)
    })
  }

  /**
   * Specialized cache clearing methods
   */
  clearProductCache(productId?: string): void {
    const patterns = productId 
      ? [`product:${productId}`, `admin_product:${productId}`, `product_availability:${productId}`]
      : ['products:', 'featured_products:', 'related_products:', 'catalog_optimized:', 'product_availability:']

    patterns.forEach(pattern => this.clearCacheWithStats(pattern))
  }

  clearCategoryCache(): void {
    this.clearCacheWithStats('categories:')
    this.clearCacheWithStats('category:')
  }

  clearBrandCache(): void {
    this.clearCacheWithStats('brands:')
    this.clearCacheWithStats('brand:')
  }

  clearImageCache(productId?: string): void {
    if (productId) {
      this.clearCacheWithStats(`product_images:${productId}`)
    } else {
      this.clearCacheWithStats('product_images:')
    }
  }

  /**
   * Configure cache behavior
   */
  configure(config: Partial<CacheConfiguration>): void {
    if (config.enableCompression !== undefined) {
      this.compressionEnabled = config.enableCompression
    }
    if (config.enablePrefetch !== undefined) {
      this.prefetchEnabled = config.enablePrefetch
    }
  }

  /**
   * Private helper methods
   */
  private incrementHit(key: string): void {
    const stats = this.cacheStats.get(key) || { hits: 0, misses: 0 }
    stats.hits++
    this.cacheStats.set(key, stats)
  }

  private incrementMiss(key: string): void {
    const stats = this.cacheStats.get(key) || { hits: 0, misses: 0 }
    stats.misses++
    this.cacheStats.set(key, stats)
  }

  private compressData<T>(data: T): T {
    if (!this.compressionEnabled) return data
    // In a real implementation, you might use actual compression here
    // For now, we'll just return the data as-is
    return data
  }

  private decompressData<T>(data: T): T {
    if (!this.compressionEnabled) return data
    // In a real implementation, you might decompress here
    // For now, we'll just return the data as-is
    return data
  }

  private cleanupOldEntries(): void {
    const now = Date.now()
    const keysToDelete: string[] = []

    for (const [key, cached] of this.cache) {
      if (now - cached.timestamp > cached.ttl) {
        keysToDelete.push(key)
      }
    }

    // Remove oldest 10% of entries if still too large
    if (keysToDelete.length < 100) {
      const sortedEntries = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)
        .slice(0, 100)
      
      sortedEntries.forEach(([key]) => keysToDelete.push(key))
    }

    keysToDelete.forEach(key => {
      this.cache.delete(key)
      this.cacheStats.delete(key)
    })
  }
}

// Export singleton instance
export const productCacheService = new ProductCacheService()