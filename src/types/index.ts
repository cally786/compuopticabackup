// Re-export database types (primary source of truth)
export type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
  Json,
  // Core entities
  Brand,
  Category,
  Product,
  ProductImage,
  Order,
  OrderItem,
  UserProfile,
  AuditLog
} from './database'

// Legacy application types (for backward compatibility)
// Note: New code should use the database types directly
export interface User {
  id: string;
  email: string;
  role: 'admin' | 'logistics' | 'customer';
  full_name: string;
  phone?: string;
  created_at: string;
}

export interface Product3DModel {
  id: number;
  product_id: number;
  model_url: string;
  scale_factor: number;
  position_offset: {
    x: number;
    y: number;
    z: number;
  };
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface TryOnSession {
  id: number;
  product_id: number;
  user_session: string;
  duration: number;
  photos_taken: number;
  shared_social: boolean;
  converted_to_cart: boolean;
  created_at: string;
}

export interface TryOnPhoto {
  id: number;
  session_id: string;
  product_id: number;
  photo_url: string;
  created_at: string;
}

// Re-export customer traceability types
export type {
  CustomerPurchaseHistory,
  CustomerSummary,
  SalesAnalyticsItem,
  CustomerSearchResult
} from './CustomerTraceability'

// Re-export inventory types
export type {
  InventoryItem,
  InventoryMovement,
  StockAlert,
  InventoryFilters,
  SortConfig,
  InventoryStats,
  PaginationConfig,
  TabType
} from './inventory'