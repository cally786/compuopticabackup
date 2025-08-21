import { supabase, BaseService } from './supabase'
import type { ServiceResponse, Tables } from './supabase'
import { SiigoDirectServiceUltrathink } from './siigoDirectServiceUltrathink'
import { SiigoBusinessLogicService } from './siigoBusinessLogicService'
import { SiigoSecurityService } from './siigoSecurityService'
import { SiigoAlertingService } from './siigoAlertingService'

type Product = Tables<'products'>

export interface SiigoSyncResult {
  success: boolean
  productId: string
  siigoId?: string
  errors?: string[]
  warnings?: string[]
  syncedAt: string
}

export interface SiigoProductData {
  code: string
  name: string
  price: number
  cost?: number
  category?: string
  brand?: string
  description?: string
  specifications?: any
  stock?: number
}

export interface SyncConfiguration {
  enableBidirectionalSync: boolean
  syncInterval: number // minutes
  enableStockSync: boolean
  enablePriceSync: boolean
  enableMetadataSync: boolean
}

export class SiigoProductSyncService extends BaseService {
  private siigoService: SiigoDirectServiceUltrathink
  private businessLogic: SiigoBusinessLogicService
  private securityService: SiigoSecurityService
  private alertingService: SiigoAlertingService
  private syncConfig: SyncConfiguration

  constructor() {
    super(supabase)
    this.siigoService = SiigoDirectServiceUltrathink.getInstance()
    this.businessLogic = SiigoBusinessLogicService.getInstance()
    this.securityService = SiigoSecurityService.getInstance()
    this.alertingService = SiigoAlertingService.getInstance()
    
    this.syncConfig = {
      enableBidirectionalSync: true,
      syncInterval: 15, // 15 minutes
      enableStockSync: true,
      enablePriceSync: true,
      enableMetadataSync: false
    }
  }

  /**
   * Sync product to SIIGO
   */
  async syncProductToSiigo(productId: string): Promise<ServiceResponse<SiigoSyncResult>> {
    return this.executeQuery(
      async () => {
        try {
          // Get product data from database
          const productResult = await this.client
            .from('products')
            .select(`
              *,
              brand:brands(*),
              category:categories(*)
            `)
            .eq('id', productId)
            .single()

          if (productResult.error || !productResult.data) {
            throw new Error('Product not found')
          }

          const product = productResult.data

          // Prepare SIIGO product data
          const siigoData: SiigoProductData = {
            code: product.sku || product.slug,
            name: product.display_name || product.name,
            price: product.price_cents / 100,
            cost: product.cost_cents ? product.cost_cents / 100 : undefined,
            category: product.category?.name,
            brand: product.brand?.name,
            description: product.description,
            specifications: product.specifications,
            stock: product.stock_quantity
          }

          // Validate with business logic
          const validation = await this.businessLogic.validateProductData(siigoData)
          if (!validation.isValid) {
            throw new Error(validation.reason || 'Product validation failed')
          }

          // Sync to SIIGO
          const syncResult = await this.siigoService.createOrUpdateProduct(siigoData)

          if (!syncResult.success) {
            throw new Error(syncResult.error || 'SIIGO sync failed')
          }

          // Update product with SIIGO ID
          if (syncResult.siigoId) {
            await this.client
              .from('products')
              .update({ 
                siigo_id: syncResult.siigoId,
                siigo_synced_at: new Date().toISOString()
              })
              .eq('id', productId)
          }

          // Log sync success
          await this.logSyncActivity(productId, 'sync_to_siigo', 'success', {
            siigoId: syncResult.siigoId
          })

          return {
            data: {
              success: true,
              productId,
              siigoId: syncResult.siigoId,
              syncedAt: new Date().toISOString()
            },
            error: null
          }

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          
          // Log sync failure
          await this.logSyncActivity(productId, 'sync_to_siigo', 'error', {
            error: errorMessage
          })

          // Send alert
          await this.alertingService.sendAlert('sync_error', {
            productId,
            error: errorMessage,
            service: 'product_sync'
          })

          return {
            data: {
              success: false,
              productId,
              errors: [errorMessage],
              syncedAt: new Date().toISOString()
            },
            error: null
          }
        }
      },
      null, // No cache for sync operations
      0
    )
  }

  /**
   * Batch sync products to SIIGO
   */
  async batchSyncToSiigo(productIds: string[]): Promise<ServiceResponse<SiigoSyncResult[]>> {
    return this.executeQuery(
      async () => {
        const results: SiigoSyncResult[] = []
        const batchSize = 5 // Process in small batches to avoid rate limits

        for (let i = 0; i < productIds.length; i += batchSize) {
          const batch = productIds.slice(i, i + batchSize)
          
          const batchPromises = batch.map(async (productId) => {
            const result = await this.syncProductToSiigo(productId)
            return result.data || {
              success: false,
              productId,
              errors: ['Sync failed'],
              syncedAt: new Date().toISOString()
            }
          })

          const batchResults = await Promise.all(batchPromises)
          results.push(...batchResults)

          // Add delay between batches
          if (i + batchSize < productIds.length) {
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
        }

        return { data: results, error: null }
      },
      null, // No cache for sync operations
      0
    )
  }

  /**
   * Sync stock from SIIGO
   */
  async syncStockFromSiigo(productId: string): Promise<ServiceResponse<boolean>> {
    if (!this.syncConfig.enableStockSync) {
      return { data: false, error: { message: 'Stock sync disabled', timestamp: new Date().toISOString() }, success: false }
    }

    return this.executeQuery(
      async () => {
        try {
          // Get product with SIIGO ID
          const productResult = await this.client
            .from('products')
            .select('siigo_id, sku, slug')
            .eq('id', productId)
            .single()

          if (productResult.error || !productResult.data?.siigo_id) {
            throw new Error('Product not synced with SIIGO')
          }

          // Get stock from SIIGO
          const stockResult = await this.siigoService.getProductStock(productResult.data.siigo_id)

          if (!stockResult.success) {
            throw new Error('Failed to get stock from SIIGO')
          }

          // Update local stock
          const updateResult = await this.client
            .from('products')
            .update({ 
              stock_quantity: stockResult.available,
              siigo_stock_synced_at: new Date().toISOString()
            })
            .eq('id', productId)

          if (updateResult.error) {
            throw new Error('Failed to update local stock')
          }

          // Log sync success
          await this.logSyncActivity(productId, 'sync_stock_from_siigo', 'success', {
            oldStock: stockResult.previous,
            newStock: stockResult.available
          })

          return { data: true, error: null }

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          
          await this.logSyncActivity(productId, 'sync_stock_from_siigo', 'error', {
            error: errorMessage
          })

          return { data: false, error: new Error(errorMessage) }
        }
      },
      null, // No cache for sync operations
      0
    )
  }

  /**
   * Sync prices from SIIGO
   */
  async syncPricesFromSiigo(productId: string): Promise<ServiceResponse<boolean>> {
    if (!this.syncConfig.enablePriceSync) {
      return { data: false, error: { message: 'Price sync disabled', timestamp: new Date().toISOString() }, success: false }
    }

    return this.executeQuery(
      async () => {
        try {
          // Get product with SIIGO ID
          const productResult = await this.client
            .from('products')
            .select('siigo_id, price_cents, sale_price_cents')
            .eq('id', productId)
            .single()

          if (productResult.error || !productResult.data?.siigo_id) {
            throw new Error('Product not synced with SIIGO')
          }

          // Get prices from SIIGO
          const priceResult = await this.siigoService.getProductPrices(productResult.data.siigo_id)

          if (!priceResult.success) {
            throw new Error('Failed to get prices from SIIGO')
          }

          // Update local prices
          const updateResult = await this.client
            .from('products')
            .update({ 
              price_cents: Math.round(priceResult.price * 100),
              cost_cents: priceResult.cost ? Math.round(priceResult.cost * 100) : null,
              siigo_price_synced_at: new Date().toISOString()
            })
            .eq('id', productId)

          if (updateResult.error) {
            throw new Error('Failed to update local prices')
          }

          // Log sync success
          await this.logSyncActivity(productId, 'sync_prices_from_siigo', 'success', {
            oldPrice: productResult.data.price_cents,
            newPrice: Math.round(priceResult.price * 100)
          })

          return { data: true, error: null }

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          
          await this.logSyncActivity(productId, 'sync_prices_from_siigo', 'error', {
            error: errorMessage
          })

          return { data: false, error: new Error(errorMessage) }
        }
      },
      null, // No cache for sync operations
      0
    )
  }

  /**
   * Get sync status for products
   */
  async getSyncStatus(productIds: string[]): Promise<ServiceResponse<Array<{
    productId: string
    hasSiigoId: boolean
    lastSyncedAt?: string
    lastStockSyncAt?: string
    lastPriceSyncAt?: string
    syncErrors?: number
  }>>> {
    return this.executeQuery(
      async () => {
        // Get product sync data
        const productsResult = await this.client
          .from('products')
          .select('id, siigo_id, siigo_synced_at, siigo_stock_synced_at, siigo_price_synced_at')
          .in('id', productIds)

        if (productsResult.error) {
          throw new Error('Failed to get product sync status')
        }

        // Get sync error counts
        const errorCounts = await Promise.all(
          productIds.map(async (productId) => {
            const result = await this.client
              .from('siigo_sync_logs')
              .select('id', { count: 'exact' })
              .eq('product_id', productId)
              .eq('status', 'error')
              .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours

            return {
              productId,
              errorCount: result.count || 0
            }
          })
        )

        const statusData = productsResult.data?.map(product => {
          const errorData = errorCounts.find(e => e.productId === product.id)
          
          return {
            productId: product.id,
            hasSiigoId: !!product.siigo_id,
            lastSyncedAt: product.siigo_synced_at,
            lastStockSyncAt: product.siigo_stock_synced_at,
            lastPriceSyncAt: product.siigo_price_synced_at,
            syncErrors: errorData?.errorCount || 0
          }
        }) || []

        return { data: statusData, error: null }
      },
      `sync_status:${productIds.join(',')}`,
      2 * 60 * 1000 // 2 minutes cache
    )
  }

  /**
   * Get sync statistics
   */
  async getSyncStatistics(): Promise<ServiceResponse<{
    totalProducts: number
    syncedProducts: number
    syncRate: number
    recentSyncs: number
    recentErrors: number
  }>> {
    const cacheKey = 'siigo_sync_statistics'

    return this.executeQuery(
      async () => {
        const [totalResult, syncedResult, recentSyncsResult, recentErrorsResult] = await Promise.all([
          this.client.from('products').select('id', { count: 'exact', head: true }).is('deleted_at', null),
          this.client.from('products').select('id', { count: 'exact', head: true }).not('siigo_id', 'is', null).is('deleted_at', null),
          this.client.from('siigo_sync_logs').select('id', { count: 'exact', head: true }).eq('status', 'success').gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
          this.client.from('siigo_sync_logs').select('id', { count: 'exact', head: true }).eq('status', 'error').gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        ])

        const total = totalResult.count || 0
        const synced = syncedResult.count || 0
        const syncRate = total > 0 ? (synced / total) * 100 : 0

        return {
          data: {
            totalProducts: total,
            syncedProducts: synced,
            syncRate: Math.round(syncRate * 100) / 100,
            recentSyncs: recentSyncsResult.count || 0,
            recentErrors: recentErrorsResult.count || 0
          },
          error: null
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache
    )
  }

  /**
   * Configure sync settings
   */
  async configureSyncSettings(config: Partial<SyncConfiguration>): Promise<ServiceResponse<SyncConfiguration>> {
    this.syncConfig = { ...this.syncConfig, ...config }
    
    // Save configuration to database
    await this.client
      .from('siigo_sync_config')
      .upsert({
        id: 'default',
        config: this.syncConfig,
        updated_at: new Date().toISOString()
      })

    return {
      data: this.syncConfig,
      error: null,
      success: true
    }
  }

  /**
   * Get current sync configuration
   */
  getSyncConfiguration(): SyncConfiguration {
    return { ...this.syncConfig }
  }

  /**
   * Log sync activity
   */
  private async logSyncActivity(
    productId: string,
    operation: string,
    status: 'success' | 'error' | 'warning',
    metadata?: any
  ): Promise<void> {
    try {
      await this.client
        .from('siigo_sync_logs')
        .insert({
          product_id: productId,
          operation,
          status,
          metadata,
          created_at: new Date().toISOString()
        })
    } catch (error) {
      // Silent fail for logging
    }
  }

  /**
   * Clean up old sync logs
   */
  async cleanupSyncLogs(olderThanDays = 30): Promise<ServiceResponse<number>> {
    return this.executeQuery(
      async () => {
        const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString()
        
        const result = await this.client
          .from('siigo_sync_logs')
          .delete()
          .lt('created_at', cutoffDate)

        return { data: result.count || 0, error: result.error }
      },
      null, // No cache for cleanup operations
      0
    )
  }
}

// Export singleton instance
export const siigoProductSyncService = new SiigoProductSyncService()