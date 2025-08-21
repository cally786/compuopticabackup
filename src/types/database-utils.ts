/**
 * Database Utility Types - Shared helpers for database operations
 * CompuÓptica E-commerce - Extracted common patterns
 * Last updated: January 2025
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

/**
 * Base table structure that all database tables extend
 */
export interface BaseTableStructure<TRow = Record<string, any>, TInsert = Record<string, any>, TUpdate = Record<string, any>> {
  Row: TRow
  Insert: TInsert
  Update: TUpdate
  Relationships: Array<{
    foreignKeyName: string
    columns: string[]
    isOneToOne: boolean
    referencedRelation: string
    referencedColumns: string[]
  }>
}

/**
 * Common fields that appear in most tables
 */
export interface TimestampFields {
  created_at: string | null
  updated_at: string | null
}

export interface OptionalTimestampFields {
  created_at?: string | null
  updated_at?: string | null
}

/**
 * Common ID field patterns
 */
export interface BaseRow extends TimestampFields {
  id: string
}

export interface BaseInsert extends OptionalTimestampFields {
  id?: string
}

export interface BaseUpdate extends OptionalTimestampFields {
  id?: string
}

/**
 * SEO/Meta fields pattern used across products, categories, brands
 */
export interface SEOFields {
  meta_title: string | null
  meta_description: string | null
  slug: string
}

export interface OptionalSEOFields {
  meta_title?: string | null
  meta_description?: string | null
  slug?: string
}

/**
 * Active/Status fields pattern
 */
export interface ActiveStatusFields {
  is_active: boolean | null
}

export interface OptionalActiveStatusFields {
  is_active?: boolean | null
}

/**
 * Price fields pattern (in cents for precision)
 */
export interface PriceFields {
  price_cents: number
  sale_price_cents: number | null
  cost_cents: number | null
}

export interface OptionalPriceFields {
  price_cents?: number
  sale_price_cents?: number | null
  cost_cents?: number | null
}

/**
 * Stock/Inventory fields pattern
 */
export interface StockFields {
  stock_quantity: number | null
  low_stock_threshold: number | null
  track_inventory: boolean | null
}

export interface OptionalStockFields {
  stock_quantity?: number | null
  low_stock_threshold?: number | null
  track_inventory?: boolean | null
}

/**
 * User reference fields
 */
export interface UserReferenceFields {
  user_id: string | null
}

export interface OptionalUserReferenceFields {
  user_id?: string | null
}

/**
 * Soft delete pattern
 */
export interface SoftDeleteFields {
  deleted_at: string | null
}

export interface OptionalSoftDeleteFields {
  deleted_at?: string | null
}