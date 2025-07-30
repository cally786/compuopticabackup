/**
 * Database Audit Types - Audit Logs and System Tracking
 * CompuÓptica E-commerce - Audit domain types
 * Last updated: January 2025
 */

import type { 
  Json, 
  BaseTableStructure, 
  BaseRow, 
  BaseInsert, 
  BaseUpdate
} from './database-utils'

// ==================== AUDIT LOGS ====================
export interface AuditLogRow extends BaseRow {
  table_name: string
  operation: string
  record_id: string | null
  old_values: Json | null
  new_values: Json | null
  changed_by: string | null
  changed_at: string | null
}

export interface AuditLogInsert extends BaseInsert {
  table_name: string
  operation: string
  record_id?: string | null
  old_values?: Json | null
  new_values?: Json | null
  changed_by?: string | null
  changed_at?: string | null
}

export interface AuditLogUpdate extends BaseUpdate {
  table_name?: string
  operation?: string
  record_id?: string | null
  old_values?: Json | null
  new_values?: Json | null
  changed_by?: string | null
  changed_at?: string | null
}

export type AuditLogsTable = BaseTableStructure<AuditLogRow, AuditLogInsert, AuditLogUpdate>