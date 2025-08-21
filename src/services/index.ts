// Main Supabase client and types
export { supabase } from './supabase'
export type {
  Database,
  Tables,
  ServiceResponse,
  ServiceError,
  PaginatedResponse,
  QueryOptions,
  ProductFilters,
  ProductSearchFilters,
  ProductWithRelations
} from './supabase'

// Services
export { productService, ProductService } from './ProductService'
export { orderService, OrderService } from './OrderService'
export { userService, UserService } from './UserService'
export { analyticsService, AnalyticsService } from './AnalyticsService'
export { customerTraceabilityService } from './CustomerTraceabilityService'
export { dashboardService, DashboardService } from './DashboardService'
export { emailService } from './emailService'
export { emailCampaignService, EmailCampaignService } from './EmailCampaignService'
export { inventoryService, InventoryService } from './InventoryService'
export { businessAnalyticsService, BusinessAnalyticsService } from './BusinessAnalyticsService'
export { categoryService, CategoryService } from './CategoryService'
export { brandService, BrandService } from './BrandService'
export { wishlistService, WishlistService } from './WishlistService'

// Modular Product Services
export {
  ProductCatalogService,
  productCatalogService,
  ProductAdminService,
  productAdminService,
  ProductCacheService,
  productCacheService,
  // SiigoProductSyncService, // DISABLED: Edge Functions handle sync
  // siigoProductSyncService, // DISABLED: Edge Functions handle sync
  ProductQueryBuilder,
  ProductServiceUtils,
  createProductServices
} from './products'

// Email Service Exports
export { EmailService as ModularEmailService } from './email/EmailService'
export * from './email'

// Service Types (now exported from supabase.ts above)

// Modular Product Service Types
export type {
  CatalogFilters,
  ProductAdminFilters,
  ProductUpdateData,
  ProductCreateData,
  CacheConfiguration,
  CacheStats,
  // SiigoSyncResult, // DISABLED: Edge Functions handle sync
  // SiigoProductData, // DISABLED: Edge Functions handle sync
  // SyncConfiguration, // DISABLED: Edge Functions handle sync
  QueryBuilderOptions,
  SortOption,
  FilterGroup,
  FilterCondition
} from './products'

export type {
  OrderWithItems,
  CreateOrderData,
  OrderFilters
} from './OrderService'

export type {
  AuthResponse,
  CreateProfileData,
  UpdateProfileData
} from './UserService'

export type {
  SessionData,
  ProductVisitData,
  AnalyticsFilters,
  SessionAnalytics,
  ProductAnalytics
} from './AnalyticsService'

export type {
  CustomerPurchaseHistory,
  CustomerSummary,
  SalesAnalyticsItem,
  CustomerSearchResult
} from '../types/CustomerTraceability'

export type {
  DashboardStats,
  RecentOrder,
  ProductAlert,
  TopProduct
} from './DashboardService'

export type {
  CreateMovementData,
  UpdateStockData
} from './InventoryService'

export type {
  WishlistProductDetails,
  AddToWishlistResponse,
  RemoveFromWishlistResponse
} from './WishlistService'