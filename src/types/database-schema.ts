/**
 * Database Schema Types - Main schema structure and helper types
 * CompuÓptica E-commerce - Central schema utilities
 * Last updated: January 2025
 */

import type { DatabaseFunctions } from './database-functions'
import type { AuditLogsTable } from './database-audit'
import type { 
  BrandsTable, 
  CategoriesTable, 
  ProductsTable, 
  ProductImagesTable, 
  ProductVideosTable,
  ProductVisitsTable,
  LowStockProductsView 
} from './database-products'
import type { 
  OrdersTable, 
  OrderItemsTable, 
  OrderStatusHistoryTable,
  OrdersRequiringAttentionView 
} from './database-orders'
import type { 
  UserProfilesTable, 
  UserSessionsTable,
  UserRoleStatsView 
} from './database-users'

// ==================== MAIN DATABASE SCHEMA ====================
export interface Database {
  public: {
    Tables: {
      audit_logs: AuditLogsTable
      brands: BrandsTable
      categories: CategoriesTable
      order_items: OrderItemsTable
      order_status_history: OrderStatusHistoryTable
      orders: OrdersTable
      product_images: ProductImagesTable
      product_videos: ProductVideosTable
      product_visits: ProductVisitsTable
      products: ProductsTable
      user_profiles: UserProfilesTable
      user_sessions: UserSessionsTable
    }
    Views: {
      low_stock_products: LowStockProductsView
      orders_requiring_attention: OrdersRequiringAttentionView
      user_role_stats: UserRoleStatsView
    }
    Functions: DatabaseFunctions
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// ==================== HELPER TYPES ====================
type PublicSchema = Database['public']

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema['Tables'] & PublicSchema['Views'])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions['schema']]['Tables'] &
        Database[PublicTableNameOrOptions['schema']]['Views'])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions['schema']]['Tables'] &
      Database[PublicTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema['Tables'] &
        PublicSchema['Views'])
    ? (PublicSchema['Tables'] &
        PublicSchema['Views'])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema['Tables']
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions['schema']]['Tables']
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema['Tables']
    ? PublicSchema['Tables'][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema['Tables']
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions['schema']]['Tables']
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema['Tables']
    ? PublicSchema['Tables'][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

// ==================== CONVENIENCE TYPE EXPORTS ====================
// Direct table row access for common use cases
export type Brand = Tables<'brands'>
export type Category = Tables<'categories'>
export type Product = Tables<'products'>
export type ProductImage = Tables<'product_images'>
export type Order = Tables<'orders'>
export type OrderItem = Tables<'order_items'>
export type UserProfile = Tables<'user_profiles'>
export type AuditLog = Tables<'audit_logs'>

// Insert types for forms and mutations
export type BrandInsert = TablesInsert<'brands'>
export type CategoryInsert = TablesInsert<'categories'>
export type ProductInsert = TablesInsert<'products'>
export type OrderInsert = TablesInsert<'orders'>
export type UserProfileInsert = TablesInsert<'user_profiles'>

// Update types for edits and patches
export type BrandUpdate = TablesUpdate<'brands'>
export type CategoryUpdate = TablesUpdate<'categories'>
export type ProductUpdate = TablesUpdate<'products'>
export type OrderUpdate = TablesUpdate<'orders'>
export type UserProfileUpdate = TablesUpdate<'user_profiles'>