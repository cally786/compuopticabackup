/**
 * Product Services - Modular Architecture
 * 
 * This module provides a complete product management system with specialized services:
 * - ProductCatalogService: Public-facing catalog operations with Edge Function support
 * - ProductAdminService: Administrative operations and product management
 * - ProductCacheService: Advanced caching with statistics and prefetching
 * - SiigoProductSyncService: SIIGO ERP integration and synchronization
 * - ProductQueryBuilder: Flexible query construction for complex filtering
 * - ProductService: Main orchestrator service (backward compatible)
 */

// Main service exports
export { ProductService, productService } from '../ProductService'
export { ProductCatalogService, productCatalogService } from '../ProductCatalogService'
export { ProductAdminService, productAdminService } from '../ProductAdminService'
export { ProductCacheService, productCacheService } from '../ProductCacheService'
// export { SiigoProductSyncService, siigoProductSyncService } from '../SiigoProductSyncService' // DISABLED: Edge Functions handle sync
export { ProductQueryBuilder } from '../ProductQueryBuilder'

// Type exports for backward compatibility
export type {
  CatalogFilters
} from '../ProductCatalogService'

export type {
  ProductAdminFilters,
  ProductUpdateData,
  ProductCreateData
} from '../ProductAdminService'

export type {
  CacheConfiguration,
  CacheStats
} from '../ProductCacheService'

// SIIGO types removed - Edge Functions handle sync
// export type {
//   SiigoSyncResult,
//   SiigoProductData,
//   SyncConfiguration
// } from '../SiigoProductSyncService'

export type {
  QueryBuilderOptions,
  SortOption,
  FilterGroup,
  FilterCondition
} from '../ProductQueryBuilder'

// Base types re-export
export type {
  ServiceResponse,
  PaginatedResponse,
  ProductFilters,
  ProductSearchFilters,
  ProductWithRelations,
  QueryOptions
} from '../supabase'

/**
 * Service factory functions for dependency injection
 */
export const createProductServices = () => {
  return {
    main: productService,
    catalog: productCatalogService,
    admin: productAdminService,
    cache: productCacheService,
    // siigo: siigoProductSyncService, // DISABLED: Edge Functions handle sync
    queryBuilder: new ProductQueryBuilder(productService.client)
  }
}

/**
 * Utility functions for common operations
 */
export const ProductServiceUtils = {
  /**
   * Initialize all services and warm caches
   */
  async initialize(): Promise<void> {
    await productCacheService.prefetchCommonData()
  },

  /**
   * Clear all product-related caches
   */
  clearAllCaches(): void {
    productCacheService.clearCacheWithStats()
    productService.clearProductCache()
  },

  /**
   * Get comprehensive service statistics
   */
  async getServiceStats() {
    const [cacheStats, syncStats] = await Promise.all([
      Promise.resolve(productCacheService.getCacheStats()),
      Promise.resolve({ data: null, error: null }) // SIIGO disabled
    ])

    return {
      cache: cacheStats,
      siigo: syncStats.data || null
    }
  },

  /**
   * Health check for all services
   */
  async healthCheck(): Promise<{
    catalog: boolean
    admin: boolean
    cache: boolean
    siigo: boolean
  }> {
    try {
      // Test basic operations
      const [catalogTest, adminTest, cacheTest, siigoTest] = await Promise.allSettled([
        productCatalogService.getCatalogProducts({ limit: 1 }),
        productAdminService.getAllProducts({}, { limit: 1 }),
        productCacheService.getCategories(),
        Promise.resolve({ data: true, error: null }) // SIIGO disabled
      ])

      return {
        catalog: catalogTest.status === 'fulfilled' && !catalogTest.value.error,
        admin: adminTest.status === 'fulfilled' && !adminTest.value.error,
        cache: cacheTest.status === 'fulfilled' && !cacheTest.value.error,
        siigo: siigoTest.status === 'fulfilled' && !siigoTest.value.error
      }
    } catch (error) {
      return {
        catalog: false,
        admin: false,
        cache: false,
        siigo: false
      }
    }
  }
}

/**
 * Migration helpers for existing code
 */
export const ProductServiceMigration = {
  /**
   * Get legacy service instance (backward compatibility)
   */
  getLegacyService: () => productService,

  /**
   * Map legacy method calls to new services
   */
  createLegacyAdapter: () => ({
    // Catalog operations
    getCatalogProducts: productCatalogService.getCatalogProducts.bind(productCatalogService),
    getProducts: productCatalogService.getProducts.bind(productCatalogService),
    getProduct: productCatalogService.getProduct.bind(productCatalogService),
    getFeaturedProducts: productCatalogService.getFeaturedProducts.bind(productCatalogService),
    searchProducts: productCatalogService.searchProducts.bind(productCatalogService),

    // Admin operations
    getAllProductsForAdmin: productAdminService.getAllProducts.bind(productAdminService),
    getProductForAdmin: productAdminService.getProduct.bind(productAdminService),
    toggleProductActive: productAdminService.toggleProductActive.bind(productAdminService),
    updateProductActiveStatus: productAdminService.updateProductActiveStatus.bind(productAdminService),

    // Cache operations
    getCategories: productCacheService.getCategories.bind(productCacheService),
    getBrands: productCacheService.getBrands.bind(productCacheService),
    getCategoryBySlug: productCacheService.getCategoryBySlug.bind(productCacheService),
    getBrandBySlug: productCacheService.getBrandBySlug.bind(productCacheService),

    // Cache management
    clearProductCache: productService.clearProductCache.bind(productService),
    clearCategoryCache: productService.clearCategoryCache.bind(productService),
    clearBrandCache: productService.clearBrandCache.bind(productService)
  })
}