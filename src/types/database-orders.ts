/**
 * Database Order Types - Orders, Order Items, and Order Status History
 * CompuÓptica E-commerce - Order domain types
 * Last updated: January 2025
 */

import type { 
  Json, 
  BaseTableStructure, 
  BaseRow, 
  BaseInsert, 
  BaseUpdate,
  UserReferenceFields,
  OptionalUserReferenceFields
} from './database-utils'

// ==================== ORDERS ====================
export interface OrderRow extends BaseRow, UserReferenceFields {
  order_number: string
  customer_email: string
  customer_name: string
  customer_phone: string | null
  status: string
  payment_status: string
  payment_method: string | null
  payment_id: string | null
  payment_data: Json | null
  subtotal_cents: number
  tax_cents: number
  discount_cents: number
  shipping_cents: number
  total_cents: number
  shipping_address: Json
  billing_address: Json | null
  shipping_method: string | null
  shipping_carrier: string | null
  tracking_number: string | null
  estimated_delivery_date: string | null
  notes: string | null
  admin_notes: string | null
  source: string | null
  confirmed_at: string | null
  shipped_at: string | null
  delivered_at: string | null
  cancelled_at: string | null
}

export interface OrderInsert extends BaseInsert, OptionalUserReferenceFields {
  order_number: string
  customer_email: string
  customer_name: string
  customer_phone?: string | null
  status?: string
  payment_status?: string
  payment_method?: string | null
  payment_id?: string | null
  payment_data?: Json | null
  subtotal_cents: number
  tax_cents?: number
  discount_cents?: number
  shipping_cents?: number
  total_cents: number
  shipping_address: Json
  billing_address?: Json | null
  shipping_method?: string | null
  shipping_carrier?: string | null
  tracking_number?: string | null
  estimated_delivery_date?: string | null
  notes?: string | null
  admin_notes?: string | null
  source?: string | null
  confirmed_at?: string | null
  shipped_at?: string | null
  delivered_at?: string | null
  cancelled_at?: string | null
}

export interface OrderUpdate extends BaseUpdate, OptionalUserReferenceFields {
  order_number?: string
  customer_email?: string
  customer_name?: string
  customer_phone?: string | null
  status?: string
  payment_status?: string
  payment_method?: string | null
  payment_id?: string | null
  payment_data?: Json | null
  subtotal_cents?: number
  tax_cents?: number
  discount_cents?: number
  shipping_cents?: number
  total_cents?: number
  shipping_address?: Json
  billing_address?: Json | null
  shipping_method?: string | null
  shipping_carrier?: string | null
  tracking_number?: string | null
  estimated_delivery_date?: string | null
  notes?: string | null
  admin_notes?: string | null
  source?: string | null
  confirmed_at?: string | null
  shipped_at?: string | null
  delivered_at?: string | null
  cancelled_at?: string | null
}

export type OrdersTable = BaseTableStructure<OrderRow, OrderInsert, OrderUpdate>

// ==================== ORDER ITEMS ====================
export interface OrderItemRow extends BaseRow {
  order_id: string
  product_id: string
  quantity: number
  unit_price_cents: number
  total_price_cents: number
  discount_cents: number | null
  product_snapshot: Json
}

export interface OrderItemInsert extends BaseInsert {
  order_id: string
  product_id: string
  quantity: number
  unit_price_cents: number
  total_price_cents: number
  discount_cents?: number | null
  product_snapshot: Json
}

export interface OrderItemUpdate extends BaseUpdate {
  order_id?: string
  product_id?: string
  quantity?: number
  unit_price_cents?: number
  total_price_cents?: number
  discount_cents?: number | null
  product_snapshot?: Json
}

export type OrderItemsTable = BaseTableStructure<OrderItemRow, OrderItemInsert, OrderItemUpdate> & {
  Relationships: [
    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
      isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },
    {
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
      isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== ORDER STATUS HISTORY ====================
export interface OrderStatusHistoryRow extends BaseRow {
  order_id: string
  status: string
  previous_status: string | null
  notes: string | null
  changed_by: string | null
  automatic: boolean | null
}

export interface OrderStatusHistoryInsert extends BaseInsert {
  order_id: string
  status: string
  previous_status?: string | null
  notes?: string | null
  changed_by?: string | null
  automatic?: boolean | null
}

export interface OrderStatusHistoryUpdate extends BaseUpdate {
  order_id?: string
  status?: string
  previous_status?: string | null
  notes?: string | null
  changed_by?: string | null
  automatic?: boolean | null
}

export type OrderStatusHistoryTable = BaseTableStructure<OrderStatusHistoryRow, OrderStatusHistoryInsert, OrderStatusHistoryUpdate> & {
  Relationships: [
    {
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
      isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
  ]
}

// ==================== ORDER VIEWS ====================
export interface OrdersRequiringAttentionView {
  Row: {
    id: string | null
    order_number: string | null
    customer_name: string | null
    customer_email: string | null
    status: string | null
    payment_status: string | null
    total_cop: number | null
    created_at: string | null
    attention_reason: string | null
  }
  Relationships: []
}