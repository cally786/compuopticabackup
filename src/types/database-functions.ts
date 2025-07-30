/**
 * Database Functions Types - Supabase database functions
 * CompuÓptica E-commerce - Database function types
 * Last updated: January 2025
 */

// ==================== DATABASE FUNCTIONS ====================
export interface DatabaseFunctions {
  can_access_order: {
    Args: { order_uuid: string }
    Returns: boolean
  }
  can_access_order_by_email: {
    Args: { order_uuid: string; email: string }
    Returns: boolean
  }
  can_manage_product: {
    Args: { product_uuid: string }
    Returns: boolean
  }
  generate_order_number: {
    Args: Record<PropertyKey, never>
    Returns: string
  }
  generate_sku: {
    Args: Record<PropertyKey, never>
    Returns: string
  }
  generate_slug: {
    Args: { input_text: string }
    Returns: string
  }
  get_current_user_role: {
    Args: Record<PropertyKey, never>
    Returns: string
  }
  is_admin: {
    Args: Record<PropertyKey, never>
    Returns: boolean
  }
  is_admin_or_logistics: {
    Args: Record<PropertyKey, never>
    Returns: boolean
  }
  is_product_available: {
    Args: { product_uuid: string }
    Returns: boolean
  }
}