/**
 * Database Product Types - Product, Brand, Category, and Product Images
 * CompuÓptica E-commerce - Product domain types
 * Last updated: January 2025
 */

import type { 
  Json, 
  BaseTableStructure, 
  BaseRow, 
  BaseInsert, 
  BaseUpdate,
  SEOFields,
  OptionalSEOFields,
  ActiveStatusFields,
  OptionalActiveStatusFields,
  PriceFields,
  OptionalPriceFields,
  StockFields,
  OptionalStockFields,
  SoftDeleteFields,
  OptionalSoftDeleteFields
} from './database-utils'

// ==================== PRODUCT VIDEOS ====================
export interface ProductVideoRow extends BaseRow, ActiveStatusFields {
  product_id: string
  url: string
  alt_text: string | null
  display_order: number
  video_type: 'main' | 'detail' | 'usage' | 'showcase' | 'promotional' | 'try_on' | null
  duration_seconds: number | null
  width: number | null
  height: number | null
  file_size_bytes: number | null
  format: string | null
  codec: string | null
  bitrate: number | null
  frame_rate: number | null
  thumbnail_url: string | null
  webm_url: string | null
  poster_url: string | null
  is_featured: boolean | null
  title: string | null
  caption: string | null
  family_id: string | null
  video_scope: 'product' | 'family' | 'global' | null
  color_group: string | null
  design_group: string | null
  applies_to_attributes: Json | null
  sharing_strategy: 'unique' | 'shared_family' | 'shared_design' | 'shared_color' | null
  is_catalog_video: boolean | null
  catalog_priority: number | null
  storage_path: string | null
  mime_type: string | null
  // Video trimming/clipping fields
  trim_start_seconds: number | null
  trim_end_seconds: number | null
  original_duration_seconds: number | null
  // Video cropping/framing fields
  crop_x: number | null
  crop_y: number | null
  crop_width: number | null
  crop_height: number | null
  original_width: number | null
  original_height: number | null
}

export interface ProductVideoInsert extends BaseInsert, OptionalActiveStatusFields {
  product_id: string
  url: string
  alt_text?: string | null
  display_order?: number
  video_type?: 'main' | 'detail' | 'usage' | 'showcase' | 'promotional' | 'try_on' | null
  duration_seconds?: number | null
  width?: number | null
  height?: number | null
  file_size_bytes?: number | null
  format?: string | null
  codec?: string | null
  bitrate?: number | null
  frame_rate?: number | null
  thumbnail_url?: string | null
  webm_url?: string | null
  poster_url?: string | null
  is_featured?: boolean | null
  title?: string | null
  caption?: string | null
  family_id?: string | null
  video_scope?: 'product' | 'family' | 'global' | null
  color_group?: string | null
  design_group?: string | null
  applies_to_attributes?: Json | null
  sharing_strategy?: 'unique' | 'shared_family' | 'shared_design' | 'shared_color' | null
  is_catalog_video?: boolean | null
  catalog_priority?: number | null
  storage_path?: string | null
  mime_type?: string | null
  // Video trimming/clipping fields
  trim_start_seconds?: number | null
  trim_end_seconds?: number | null
  original_duration_seconds?: number | null
  // Video cropping/framing fields
  crop_x?: number | null
  crop_y?: number | null
  crop_width?: number | null
  crop_height?: number | null
  original_width?: number | null
  original_height?: number | null
}

export interface ProductVideoUpdate extends BaseUpdate, OptionalActiveStatusFields {
  product_id?: string
  url?: string
  alt_text?: string | null
  display_order?: number
  video_type?: 'main' | 'detail' | 'usage' | 'showcase' | 'promotional' | 'try_on' | null
  duration_seconds?: number | null
  width?: number | null
  height?: number | null
  file_size_bytes?: number | null
  format?: string | null
  codec?: string | null
  bitrate?: number | null
  frame_rate?: number | null
  thumbnail_url?: string | null
  webm_url?: string | null
  poster_url?: string | null
  is_featured?: boolean | null
  title?: string | null
  caption?: string | null
  family_id?: string | null
  video_scope?: 'product' | 'family' | 'global' | null
  color_group?: string | null
  design_group?: string | null
  applies_to_attributes?: Json | null
  sharing_strategy?: 'unique' | 'shared_family' | 'shared_design' | 'shared_color' | null
  is_catalog_video?: boolean | null
  catalog_priority?: number | null
  storage_path?: string | null
  mime_type?: string | null
  // Video trimming/clipping fields
  trim_start_seconds?: number | null
  trim_end_seconds?: number | null
  original_duration_seconds?: number | null
  // Video cropping/framing fields
  crop_x?: number | null
  crop_y?: number | null
  crop_width?: number | null
  crop_height?: number | null
  original_width?: number | null
  original_height?: number | null
}

export type ProductVideosTable = BaseTableStructure<ProductVideoRow, ProductVideoInsert, ProductVideoUpdate> & {
  Relationships: [
    {
      foreignKeyName: "product_videos_product_id_fkey"
      columns: ["product_id"]
      isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== BRANDS ====================
export interface BrandRow extends BaseRow, SEOFields, ActiveStatusFields {
  name: string
  description: string | null
  logo_url: string | null
  website_url: string | null
  country_origin: string | null
  is_premium: boolean | null
}

export interface BrandInsert extends BaseInsert, OptionalSEOFields, OptionalActiveStatusFields {
  name: string
  description?: string | null
  logo_url?: string | null
  website_url?: string | null
  country_origin?: string | null
  is_premium?: boolean | null
}

export interface BrandUpdate extends BaseUpdate, OptionalSEOFields, OptionalActiveStatusFields {
  name?: string
  description?: string | null
  logo_url?: string | null
  website_url?: string | null
  country_origin?: string | null
  is_premium?: boolean | null
}

export type BrandsTable = BaseTableStructure<BrandRow, BrandInsert, BrandUpdate>

// ==================== CATEGORIES ====================
export interface CategoryRow extends BaseRow, SEOFields, ActiveStatusFields {
  name: string
  description: string | null
  image_url: string | null
  parent_id: string | null
  level: number
  lft: number
  rgt: number
}

export interface CategoryInsert extends BaseInsert, OptionalSEOFields, OptionalActiveStatusFields {
  name: string
  description?: string | null
  image_url?: string | null
  parent_id?: string | null
  level?: number
  lft: number
  rgt: number
}

export interface CategoryUpdate extends BaseUpdate, OptionalSEOFields, OptionalActiveStatusFields {
  name?: string
  description?: string | null
  image_url?: string | null
  parent_id?: string | null
  level?: number
  lft?: number
  rgt?: number
}

export type CategoriesTable = BaseTableStructure<CategoryRow, CategoryInsert, CategoryUpdate> & {
  Relationships: [
    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
      isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== PRODUCTS ====================
export interface ProductRow extends 
  BaseRow, 
  SEOFields, 
  ActiveStatusFields, 
  PriceFields, 
  StockFields, 
  SoftDeleteFields {
  name: string
  description: string | null
  sku: string
  brand_id: string
  category_id: string
  specifications: Json | null
  dimensions: Json | null
  weight_grams: number | null
  is_featured: boolean | null
  is_new: boolean | null
  search_vector: unknown | null
  technical_name: string | null
  commercial_name: string | null
  short_description: string | null
  variant_parent_id: string | null
  variant_type: 'standalone' | 'parent' | 'variant' | null
  variant_attributes: Json | null
  position_in_variant: number | null
}

export interface ProductInsert extends 
  BaseInsert, 
  OptionalSEOFields, 
  OptionalActiveStatusFields, 
  PriceFields, 
  OptionalStockFields, 
  OptionalSoftDeleteFields {
  name: string
  description?: string | null
  sku: string
  brand_id: string
  category_id: string
  specifications?: Json | null
  dimensions?: Json | null
  weight_grams?: number | null
  is_featured?: boolean | null
  is_new?: boolean | null
  search_vector?: unknown | null
  technical_name?: string | null
  commercial_name?: string | null
  short_description?: string | null
  variant_parent_id?: string | null
  variant_type?: 'standalone' | 'parent' | 'variant' | null
  variant_attributes?: Json | null
  position_in_variant?: number | null
}

export interface ProductUpdate extends 
  BaseUpdate, 
  OptionalSEOFields, 
  OptionalActiveStatusFields, 
  OptionalPriceFields, 
  OptionalStockFields, 
  OptionalSoftDeleteFields {
  name?: string
  description?: string | null
  sku?: string
  brand_id?: string
  category_id?: string
  specifications?: Json | null
  dimensions?: Json | null
  weight_grams?: number | null
  is_featured?: boolean | null
  is_new?: boolean | null
  search_vector?: unknown | null
  technical_name?: string | null
  commercial_name?: string | null
  short_description?: string | null
  variant_parent_id?: string | null
  variant_type?: 'standalone' | 'parent' | 'variant' | null
  variant_attributes?: Json | null
  position_in_variant?: number | null
}

export type ProductsTable = BaseTableStructure<ProductRow, ProductInsert, ProductUpdate> & {
  Relationships: [
    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
      isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },
    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
      isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },
    {
      foreignKeyName: "products_variant_parent_id_fkey"
      columns: ["variant_parent_id"]
      isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== PRODUCT IMAGES ====================
export interface ProductImageRow extends BaseRow, ActiveStatusFields {
  product_id: string | null
  url: string
  webp_url: string | null
  avif_url: string | null
  thumbnail_url: string | null
  alt_text: string | null
  title: string | null
  caption: string | null
  image_type: string
  display_order: number
  width: number | null
  height: number | null
  file_size_bytes: number | null
  format: string | null
  storage_path: string | null
  file_size: number | null
  mime_type: string | null
  is_primary: boolean | null
  family_id: string | null
  image_scope: string | null
  color_group: string | null
  design_group: string | null
  applies_to_attributes: Json | null
  sharing_strategy: string | null
  is_catalog_image: boolean | null
  catalog_priority: number | null
}

export interface ProductImageInsert extends BaseInsert, OptionalActiveStatusFields {
  product_id?: string | null
  url: string
  webp_url?: string | null
  avif_url?: string | null
  thumbnail_url?: string | null
  alt_text?: string | null
  title?: string | null
  caption?: string | null
  image_type?: string
  display_order?: number
  width?: number | null
  height?: number | null
  file_size_bytes?: number | null
  format?: string | null
  storage_path?: string | null
  file_size?: number | null
  mime_type?: string | null
  is_primary?: boolean | null
  family_id?: string | null
  image_scope?: string | null
  color_group?: string | null
  design_group?: string | null
  applies_to_attributes?: Json | null
  sharing_strategy?: string | null
  is_catalog_image?: boolean | null
  catalog_priority?: number | null
}

export interface ProductImageUpdate extends BaseUpdate, OptionalActiveStatusFields {
  product_id?: string | null
  url?: string
  webp_url?: string | null
  avif_url?: string | null
  thumbnail_url?: string | null
  alt_text?: string | null
  title?: string | null
  caption?: string | null
  image_type?: string
  display_order?: number
  width?: number | null
  height?: number | null
  file_size_bytes?: number | null
  format?: string | null
  storage_path?: string | null
  file_size?: number | null
  mime_type?: string | null
  is_primary?: boolean | null
  family_id?: string | null
  image_scope?: string | null
  color_group?: string | null
  design_group?: string | null
  applies_to_attributes?: Json | null
  sharing_strategy?: string | null
  is_catalog_image?: boolean | null
  catalog_priority?: number | null
}

export type ProductImagesTable = BaseTableStructure<ProductImageRow, ProductImageInsert, ProductImageUpdate> & {
  Relationships: [
    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
      isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== PRODUCT VISITS ====================
export interface ProductVisitRow extends BaseRow {
  product_id: string
  session_id: string
  user_id: string | null
  duration_ms: number | null
  viewed_details: boolean | null
  viewed_gallery: boolean | null
  added_to_cart: boolean | null
}

export interface ProductVisitInsert extends BaseInsert {
  product_id: string
  session_id: string
  user_id?: string | null
  duration_ms?: number | null
  viewed_details?: boolean | null
  viewed_gallery?: boolean | null
  added_to_cart?: boolean | null
}

export interface ProductVisitUpdate extends BaseUpdate {
  product_id?: string
  session_id?: string
  user_id?: string | null
  duration_ms?: number | null
  viewed_details?: boolean | null
  viewed_gallery?: boolean | null
  added_to_cart?: boolean | null
}

export type ProductVisitsTable = BaseTableStructure<ProductVisitRow, ProductVisitInsert, ProductVisitUpdate> & {
  Relationships: [
    {
      foreignKeyName: "product_visits_product_id_fkey"
      columns: ["product_id"]
      isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== VIEWS ====================
export interface LowStockProductsView {
  Row: {
    id: string | null
    name: string | null
    sku: string | null
    brand_name: string | null
    category_name: string | null
    stock_quantity: number | null
    low_stock_threshold: number | null
  }
  Relationships: []
}

// ==================== VARIANT UTILITY TYPES ====================
export type VariantType = 'standalone' | 'parent' | 'variant'

export interface VariantAttributes {
  color?: string
  size?: string
  material?: string
  style?: string
  [key: string]: any
}

export interface ProductWithVariants extends ProductRow {
  variants?: ProductRow[]
  parent_product?: ProductRow | null
  variant_count?: number
}

export interface CreateVariantData {
  technical_name: string
  commercial_name: string
  description?: string | null
  short_description?: string | null
  price_cents: number
  sale_price_cents?: number | null
  variant_attributes: VariantAttributes
  parent_product_id: string
  sku: string
  stock_quantity?: number | null
}

export interface AssociateVariantData {
  variant_product_id: string
  parent_product_id: string
  variant_attributes?: VariantAttributes
  position_in_variant?: number
}

// ==================== CONVENIENCE TYPE EXPORTS ====================
export type Brand = BrandRow
export type Category = CategoryRow  
export type Product = ProductRow
export type ProductImage = ProductImageRow
export type ProductVideo = ProductVideoRow
export type ProductVisit = ProductVisitRow

export type BrandInsert = BrandInsert
export type CategoryInsert = CategoryInsert
export type ProductInsert = ProductInsert
export type ProductImageInsert = ProductImageInsert
export type ProductVideoInsert = ProductVideoInsert
export type ProductVisitInsert = ProductVisitInsert

export type BrandUpdate = BrandUpdate
export type CategoryUpdate = CategoryUpdate
export type ProductUpdate = ProductUpdate
export type ProductImageUpdate = ProductImageUpdate
export type ProductVideoUpdate = ProductVideoUpdate
export type ProductVisitUpdate = ProductVisitUpdate