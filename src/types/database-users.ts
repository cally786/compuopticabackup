/**
 * Database User Types - User Profiles and User Sessions
 * CompuÓptica E-commerce - User domain types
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

// ==================== USER PROFILES ====================
export interface UserProfileRow extends BaseRow {
  first_name: string
  last_name: string
  phone: string | null
  avatar_url: string | null
  birth_date: string | null
  gender: string | null
  role: string
  preferences: Json | null
}

export interface UserProfileInsert extends BaseInsert {
  id: string // Required for user profiles as it matches auth.users.id
  first_name: string
  last_name: string
  phone?: string | null
  avatar_url?: string | null
  birth_date?: string | null
  gender?: string | null
  role?: string
  preferences?: Json | null
}

export interface UserProfileUpdate extends BaseUpdate {
  first_name?: string
  last_name?: string
  phone?: string | null
  avatar_url?: string | null
  birth_date?: string | null
  gender?: string | null
  role?: string
  preferences?: Json | null
}

export type UserProfilesTable = BaseTableStructure<UserProfileRow, UserProfileInsert, UserProfileUpdate>

// ==================== USER SESSIONS ====================
export interface UserSessionRow extends BaseRow, UserReferenceFields {
  session_id: string
  started_at: string | null
  ended_at: string | null
  session_duration_ms: number | null
  page_views: number | null
  products_viewed: string[] | null
  added_to_cart: boolean | null
  purchased: boolean | null
  device_info: Json | null
  browser_info: Json | null
  city: string | null
  country_code: string | null
}

export interface UserSessionInsert extends BaseInsert, OptionalUserReferenceFields {
  session_id: string
  started_at?: string | null
  ended_at?: string | null
  session_duration_ms?: number | null
  page_views?: number | null
  products_viewed?: string[] | null
  added_to_cart?: boolean | null
  purchased?: boolean | null
  device_info?: Json | null
  browser_info?: Json | null
  city?: string | null
  country_code?: string | null
}

export interface UserSessionUpdate extends BaseUpdate, OptionalUserReferenceFields {
  session_id?: string
  started_at?: string | null
  ended_at?: string | null
  session_duration_ms?: number | null
  page_views?: number | null
  products_viewed?: string[] | null
  added_to_cart?: boolean | null
  purchased?: boolean | null
  device_info?: Json | null
  browser_info?: Json | null
  city?: string | null
  country_code?: string | null
}

export type UserSessionsTable = BaseTableStructure<UserSessionRow, UserSessionInsert, UserSessionUpdate>

// ==================== USER VIEWS ====================
export interface UserRoleStatsView {
  Row: {
    role: string | null
    user_count: number | null
    new_last_30_days: number | null
    first_user_created: string | null
    last_user_created: string | null
  }
  Relationships: []
}