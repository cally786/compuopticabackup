/**
 * Database Types - Modularized and Optimized
 * CompuÓptica E-commerce - Type-safe database access
 * Last updated: January 2025
 * 
 * This file now uses modular imports for better maintainability.
 * All types have been organized by domain while maintaining 100% backward compatibility.
 */

// Re-export everything from the modular schema for backward compatibility
export type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
  // Convenience types
  Brand,
  Category,
  Product,
  ProductImage,
  ProductVideo,
  Order,
  OrderItem,
  UserProfile,
  AuditLog,
  // Insert types
  BrandInsert,
  CategoryInsert,
  ProductInsert,
  ProductVideoInsert,
  OrderInsert,
  UserProfileInsert,
  // Update types
  BrandUpdate,
  CategoryUpdate,
  ProductUpdate,
  ProductVideoUpdate,
  OrderUpdate,
  UserProfileUpdate
} from './database-schema'

// Re-export utility types for common usage patterns
export type { Json } from './database-utils'