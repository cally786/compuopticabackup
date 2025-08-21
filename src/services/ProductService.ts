import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse, 
  PaginatedResponse, 
  ProductFilters,
  ProductSearchFilters,
  ProductWithRelations,
  QueryOptions,
  Tables, 
  TablesInsert, 
  TablesUpdate 
} from './supabase'

// Import modular services
import { ProductCatalogService, productCatalogService } from './ProductCatalogService'
import { ProductAdminService, productAdminService } from './ProductAdminService'
import { ProductCacheService, productCacheService } from './ProductCacheService'
// import { SiigoProductSyncService, siigoProductSyncService } from './SiigoProductSyncService' // DISABLED: Edge Functions handle sync
import { ProductQueryBuilder } from './ProductQueryBuilder'

// Re-export types for backward compatibility
export type { CatalogFilters } from './ProductCatalogService'
export type { ProductAdminFilters, ProductUpdateData, ProductCreateData } from './ProductAdminService'
// export type { SiigoSyncResult, SiigoProductData, SyncConfiguration } from './SiigoProductSyncService' // DISABLED
export type { CacheConfiguration, CacheStats } from './ProductCacheService'

type Product = Tables<'products'>
type Brand = Tables<'brands'>
type Category = Tables<'categories'>
type ProductImage = Tables<'product_images'>

// Types now imported from supabase.ts for consistency

/**
 * Main ProductService - Orchestrates all product-related operations
 * This service acts as a coordinator between specialized services while maintaining backward compatibility
 */
export class ProductService extends BaseService {
  // Service instances
  public readonly catalog: ProductCatalogService
  public readonly admin: ProductAdminService
  public readonly cache: ProductCacheService
  // public readonly siigo: SiigoProductSyncService // DISABLED: Edge Functions handle sync
  public readonly queryBuilder: ProductQueryBuilder

  constructor() {
    super(supabase)
    
    // Initialize service instances
    this.catalog = productCatalogService
    this.admin = productAdminService
    this.cache = productCacheService
    // this.siigo = siigoProductSyncService // DISABLED: Edge Functions handle sync
    this.queryBuilder = new ProductQueryBuilder(this.client)
  }

  /**
   * OPTIMIZED: Catalog products with Edge Function and caching
   * Delegates to ProductCatalogService for specialized handling
   */
  async getCatalogProducts(
    filters: {
      category?: string
      brand?: string
      priceMin?: number
      priceMax?: number
      search?: string
      featured?: boolean
      page?: number
      limit?: number
    } = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    return this.catalog.getCatalogProducts(filters)
  }

  /**
   * DEPRECATED: Direct catalog products method
   * Kept for backward compatibility - delegates to catalog service
   */
  private async getCatalogProductsDirect(filters: any): Promise<{ data: any; error: any }> {
    const result = await this.catalog.getCatalogProducts(filters)
    return { data: result.data, error: result.error }
  }

  /**
   * Get products with filters - delegates to catalog service
   */
  async getProducts(
    filters: ProductSearchFilters = {},
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    return this.catalog.getProducts(filters, options)
  }

  /**
   * Get single product - delegates to catalog service
   */
  async getProduct(
    identifier: string,
    bySlug = false
  ): Promise<ServiceResponse<ProductWithRelations>> {
    return this.catalog.getProduct(identifier, bySlug)
  }

  /**
   * Get product by landing page token - delegates to catalog service
   */
  async getProductByLandingPageToken(
    token: string
  ): Promise<ServiceResponse<ProductWithRelations>> {
    return this.catalog.getProductByLandingPageToken(token)
  }

  /**
   * Get featured products - delegates to catalog service
   */
  async getFeaturedProducts(limit = 8): Promise<ServiceResponse<ProductWithRelations[]>> {
    return this.catalog.getFeaturedProducts(limit)
  }

  /**
   * Get related products - delegates to catalog service
   */
  async getRelatedProducts(
    productId: string,
    limit = 4
  ): Promise<ServiceResponse<ProductWithRelations[]>> {
    return this.catalog.getRelatedProducts(productId, limit)
  }

  /**
   * Get categories - delegates to cache service
   */
  async getCategories(): Promise<ServiceResponse<Category[]>> {
    return this.cache.getCategories()
  }

  /**
   * Get category by slug - delegates to cache service
   */
  async getCategoryBySlug(slug: string): Promise<ServiceResponse<Category>> {
    return this.cache.getCategoryBySlug(slug)
  }

  /**
   * Get brands - delegates to cache service
   */
  async getBrands(): Promise<ServiceResponse<Brand[]>> {
    return this.cache.getBrands()
  }

  /**
   * Get brand by slug - delegates to cache service
   */
  async getBrandBySlug(slug: string): Promise<ServiceResponse<Brand>> {
    return this.cache.getBrandBySlug(slug)
  }

  /**
   * Get product images - delegates to cache service
   */
  async getProductImages(productId: string): Promise<ServiceResponse<ProductImage[]>> {
    return this.cache.getProductImages(productId)
  }

  /**
   * Search products - delegates to catalog service
   */
  async searchProducts(
    query: string,
    filters: ProductSearchFilters = {},
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    return this.catalog.searchProducts(query, filters, options)
  }

  /**
   * Check product availability - delegates to catalog service
   */
  async checkProductAvailability(productId: string): Promise<ServiceResponse<boolean>> {
    return this.catalog.checkProductAvailability(productId)
  }

  /**
   * ADMIN: Get all products for admin panel - delegates to admin service
   */
  async getAllProductsForAdmin(
    filters: any = {},
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<ProductWithRelations>>> {
    return this.admin.getAllProducts(filters, options)
  }

  /**
   * ADMIN: Get product by ID for admin - delegates to admin service
   */
  async getProductForAdmin(productId: string): Promise<ServiceResponse<ProductWithRelations>> {
    return this.admin.getProduct(productId)
  }

  /**
   * ADMIN: Toggle product active status - delegates to admin service
   */
  async toggleProductActive(productId: string): Promise<ServiceResponse<{ is_active: boolean }>> {
    return this.admin.toggleProductActive(productId)
  }

  /**
   * ADMIN: Update product active status - delegates to admin service
   */
  async updateProductActiveStatus(
    productId: string, 
    isActive: boolean
  ): Promise<ServiceResponse<{ is_active: boolean }>> {
    return this.admin.updateProductActiveStatus(productId, isActive)
  }

  /**
   * ADMIN: Get product by ID - delegates to admin service
   */
  async getProductById(productId: string): Promise<ServiceResponse<ProductWithRelations>> {
    return this.admin.getProduct(productId)
  }

  /**
   * ADMIN: Update product - delegates to admin service
   */
  async updateProduct(
    productId: string, 
    updateData: any
  ): Promise<ServiceResponse<ProductWithRelations>> {
    return this.admin.updateProduct(productId, updateData)
  }

  /**
   * Cache management - delegates to specialized services
   */
  clearProductCache(productId?: string): void {
    this.cache.clearProductCache(productId)
    this.catalog.clearProductCache(productId)
  }

  clearCategoryCache(): void {
    this.cache.clearCategoryCache()
  }

  clearBrandCache(): void {
    this.cache.clearBrandCache()
  }

  /**
   * Get cache statistics from cache service
   */
  getCacheStats() {
    return this.cache.getCacheStats()
  }

  /**
   * Warm cache for better performance
   */
  async warmCache(productIds?: string[]): Promise<void> {
    await this.cache.warmCache(productIds)
  }

  /**
   * Prefetch common data
   */
  async prefetchCommonData(): Promise<void> {
    await this.cache.prefetchCommonData()
  }
}

// Export singleton instance
export const productService = new ProductService()