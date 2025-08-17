import { supabase } from './supabase'
import type { ServiceResponse } from './supabase'

// Edge Function URL for SIIGO sync incremental
const SIIGO_SYNC_EDGE_FUNCTION_URL = `${supabase.supabaseUrl}/functions/v1/siigo-sync-incremental`

export interface SyncStats {
  processed: number
  updated: number
  created: number
  errors: number
  skipped: number
}

export interface SyncResponse {
  success: boolean
  message: string
  stats: SyncStats
  lastSyncTime: string
  duration: number
}

export class SiigoSyncService {
  
  /**
   * Trigger incremental sync using Edge Function (OPTIMIZED for low egress)
   */
  async triggerIncrementalSync(forceFullSync: boolean = false): Promise<ServiceResponse<SyncResponse>> {
    try {
      const syncUrl = `${SIIGO_SYNC_EDGE_FUNCTION_URL}${forceFullSync ? '?full=true' : ''}`
      
      const response = await fetch(syncUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabase.supabaseKey}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`SIIGO Sync Edge Function failed: ${response.status}`)
      }

      const data = await response.json()

      return {
        success: true,
        data
      }
    } catch (error: any) {
      console.error('Error triggering SIIGO sync:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al ejecutar sincronización SIIGO',
          code: 'SIIGO_SYNC_ERROR'
        }
      }
    }
  }

  /**
   * Get sync status and logs (light-weight query)
   */
  async getSyncStatus(): Promise<ServiceResponse<any>> {
    try {
      const { data, error } = await supabase
        .from('siigo_sync_logs')
        .select('id, status, started_at, completed_at, sync_type, products_processed, products_updated, products_created, errors_count')
        .order('started_at', { ascending: false })
        .limit(10)

      if (error) throw error

      return {
        success: true,
        data: data || []
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al obtener status de sincronización',
          code: 'SYNC_STATUS_ERROR'
        }
      }
    }
  }

  /**
   * Get latest sync summary (minimal data transfer)
   */
  async getLatestSyncSummary(): Promise<ServiceResponse<any>> {
    try {
      const { data, error } = await supabase
        .from('siigo_sync_logs')
        .select('status, completed_at, sync_type, products_processed, products_updated, products_created, errors_count, duration_ms')
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') throw error

      return {
        success: true,
        data: data || null
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al obtener resumen de sincronización',
          code: 'SYNC_SUMMARY_ERROR'
        }
      }
    }
  }
}

export const siigoSyncService = new SiigoSyncService()