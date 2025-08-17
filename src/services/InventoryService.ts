import { supabase } from './supabase'
import type { ServiceResponse } from './supabase'
import type { 
  InventoryItem, 
  InventoryMovement, 
  StockAlert,
  InventoryStats 
} from '../types/inventory'

export interface CreateMovementData {
  productId: string
  movementType: 'sale' | 'purchase' | 'adjustment' | 'transfer' | 'return' | 'reservation' | 'release'
  quantity: number
  reason?: string
  reference?: string
  unitCost?: number
  warehouseId?: string
}

export interface UpdateStockData {
  productId: string
  newQuantity: number
  reason: string
  reference?: string
}

export class InventoryService {
  // Get all inventory items with current stock levels
  async getInventoryItems(): Promise<ServiceResponse<InventoryItem[]>> {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          brand:brands(name),
          category:categories(name),
          sku,
          price,
          cost_price,
          min_stock,
          max_stock,
          reorder_point,
          reorder_quantity,
          track_inventory,
          updated_at,
          product_images(url),
          product_stock(
            quantity,
            reserved_quantity,
            available_quantity,
            last_updated_at,
            warehouse:warehouses(name)
          )
        `)
        .eq('track_inventory', true)
        .eq('is_active', true)

      if (error) throw error

      const inventoryItems: InventoryItem[] = data?.map(product => {
        const stock = (product.product_stock && product.product_stock.length > 0) ? product.product_stock[0] : {}
        const image = (product.product_images && product.product_images.length > 0) ? product.product_images[0] : null
        
        return {
          id: `inv-${product.id}`,
          productId: product.id,
          productName: product.name,
          productBrand: product.brand?.name || 'Sin marca',
          productCategory: product.category?.name || 'Sin categoría',
          productImage: image?.url || 'https://cdn.compuoptica.co/images/placeholder-glasses.jpg',
          currentStock: stock.quantity || 0,
          reservedStock: stock.reserved_quantity || 0,
          availableStock: stock.available_quantity || stock.quantity || 0,
          minStock: product.min_stock || 0,
          maxStock: product.max_stock || 100,
          reorderPoint: product.reorder_point || 10,
          reorderQuantity: product.reorder_quantity || 20,
          unitCost: product.cost_price || 0,
          totalValue: (stock.quantity || 0) * (product.cost_price || 0),
          lastRestocked: stock.last_updated_at || product.updated_at,
          supplier: 'N/A', // TODO: Add supplier relationship
          location: stock.warehouse?.name || 'Almacén Principal',
          status: this.getStockStatus(stock.quantity || 0, product.min_stock || 0),
          trackInventory: product.track_inventory || true,
          updatedAt: product.updated_at
        }
      }) || []

      return { success: true, data: inventoryItems }
    } catch (error: any) {
      console.error('Error fetching inventory items:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener items de inventario',
          code: 'FETCH_INVENTORY_ERROR'
        }
      }
    }
  }

  // Get inventory movements
  async getInventoryMovements(): Promise<ServiceResponse<InventoryMovement[]>> {
    try {
      const { data, error } = await supabase
        .from('inventory_movements')
        .select(`
          id,
          product_id,
          movement_type,
          quantity,
          previous_stock,
          new_stock,
          unit_cost,
          total_cost,
          reason,
          reference,
          created_at,
          created_by,
          products(name)
        `)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      const movements: InventoryMovement[] = data?.map(movement => ({
        id: movement.id,
        productId: movement.product_id,
        productName: movement.products?.name || 'Producto desconocido',
        type: movement.movement_type as any,
        quantity: movement.quantity,
        previousStock: movement.previous_stock,
        newStock: movement.new_stock,
        unitCost: movement.unit_cost,
        totalCost: movement.total_cost,
        reason: movement.reason,
        reference: movement.reference,
        createdBy: movement.created_by || 'Sistema',
        createdAt: movement.created_at
      })) || []

      return { success: true, data: movements }
    } catch (error: any) {
      console.error('Error fetching inventory movements:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener movimientos de inventario',
          code: 'FETCH_MOVEMENTS_ERROR'
        }
      }
    }
  }

  // Get stock alerts
  async getStockAlerts(): Promise<ServiceResponse<StockAlert[]>> {
    try {
      const { data, error } = await supabase
        .from('stock_alerts')
        .select(`
          id,
          product_id,
          alert_type,
          priority,
          current_stock,
          threshold_value,
          acknowledged,
          created_at,
          products(name, brands(name))
        `)
        .eq('acknowledged', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      const alerts: StockAlert[] = data?.map(alert => ({
        id: alert.id,
        productId: alert.product_id,
        productName: alert.products?.name || 'Producto desconocido',
        productBrand: alert.products?.brands?.name || 'Sin marca',
        currentStock: alert.current_stock,
        minStock: alert.threshold_value || 0,
        alertType: alert.alert_type as any,
        priority: alert.priority as any,
        createdAt: alert.created_at,
        acknowledged: alert.acknowledged
      })) || []

      return { success: true, data: alerts }
    } catch (error: any) {
      console.error('Error fetching stock alerts:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener alertas de stock',
          code: 'FETCH_ALERTS_ERROR'
        }
      }
    }
  }

  // Create inventory movement
  async createMovement(data: CreateMovementData): Promise<ServiceResponse<InventoryMovement>> {
    try {
      // Get current stock
      const { data: stockData, error: stockError } = await supabase
        .from('product_stock')
        .select('quantity')
        .eq('product_id', data.productId)
        .single()

      // Read product fallback stock from products table
      const { data: productRow } = await supabase
        .from('products')
        .select('stock_quantity, track_inventory')
        .eq('id', data.productId)
        .single()

      // If no row in product_stock, fall back to products.stock_quantity
      const previousStock = (stockData?.quantity ?? productRow?.stock_quantity ?? 0) as number
      let newStock = previousStock + data.quantity
      if (productRow?.track_inventory) {
        // Clamp to >= 0 for tracked products
        newStock = Math.max(0, newStock)
      }

      // Create movement record
      const { data: movement, error: movementError } = await supabase
        .from('inventory_movements')
        .insert({
          product_id: data.productId,
          movement_type: data.movementType,
          quantity: data.quantity,
          previous_stock: previousStock,
          new_stock: newStock,
          unit_cost: data.unitCost,
          total_cost: data.unitCost ? data.unitCost * Math.abs(data.quantity) : null,
          reason: data.reason,
          reference: data.reference,
          warehouse_id: data.warehouseId
        })
        .select()
        .single()

      if (movementError) throw movementError

      // Upsert into product_stock
      const { error: upsertError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: data.productId,
          quantity: newStock,
          // available_quantity is a generated column (quantity - reserved_quantity)
          last_updated_at: new Date().toISOString()
        }, { onConflict: 'product_id' })

      if (upsertError) throw upsertError

      // Also update products.stock_quantity to keep UI in sync
      const { error: productsUpdateError } = await supabase
        .from('products')
        .update({ 
          stock_quantity: newStock,
          updated_at: new Date().toISOString()
        })
        .eq('id', data.productId)

      if (productsUpdateError) throw productsUpdateError

      // Check for alerts
      await this.checkAndCreateAlerts(data.productId)

      const result: InventoryMovement = {
        id: movement.id,
        productId: movement.product_id,
        productName: '', // Will be filled by calling function
        type: movement.movement_type as any,
        quantity: movement.quantity,
        previousStock: movement.previous_stock,
        newStock: movement.new_stock,
        unitCost: movement.unit_cost,
        totalCost: movement.total_cost,
        reason: movement.reason,
        reference: movement.reference,
        createdBy: 'Sistema',
        createdAt: movement.created_at
      }

      return { success: true, data: result }
    } catch (error: any) {
      console.error('Error creating inventory movement:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al crear movimiento de inventario',
          code: 'CREATE_MOVEMENT_ERROR'
        }
      }
    }
  }

  // Acknowledge alert
  async acknowledgeAlert(alertId: string): Promise<ServiceResponse<void>> {
    try {
      const { error } = await supabase
        .from('stock_alerts')
        .update({ 
          acknowledged: true,
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', alertId)

      if (error) throw error

      return { success: true, data: undefined }
    } catch (error: any) {
      console.error('Error acknowledging alert:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al reconocer alerta',
          code: 'ACKNOWLEDGE_ALERT_ERROR'
        }
      }
    }
  }

  // Calculate inventory statistics
  async getInventoryStats(): Promise<ServiceResponse<InventoryStats>> {
    try {
      const { data: items } = await this.getInventoryItems()
      
      if (!items) {
        throw new Error('No se pudieron obtener los items de inventario')
      }

      const stats: InventoryStats = {
        totalProducts: items.length,
        totalValue: items.reduce((sum, item) => sum + item.totalValue, 0),
        outOfStockItems: items.filter(item => item.currentStock === 0).length,
        lowStockItems: items.filter(item => item.currentStock > 0 && item.currentStock <= item.minStock).length,
        inStockItems: items.filter(item => item.currentStock > item.minStock).length,
        totalQuantity: items.reduce((sum, item) => sum + item.currentStock, 0),
        averageStockLevel: items.length > 0 ? 
          items.reduce((sum, item) => sum + item.currentStock, 0) / items.length : 0
      }

      return { success: true, data: stats }
    } catch (error: any) {
      console.error('Error calculating inventory stats:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al calcular estadísticas de inventario',
          code: 'CALCULATE_STATS_ERROR'
        }
      }
    }
  }

  // Private helper methods
  private getStockStatus(currentStock: number, minStock: number): 'in_stock' | 'low_stock' | 'out_of_stock' {
    if (currentStock === 0) return 'out_of_stock'
    if (currentStock <= minStock) return 'low_stock'
    return 'in_stock'
  }

  private async checkAndCreateAlerts(productId: string): Promise<void> {
    try {
      // Get product with stock info
      const { data: product, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          min_stock,
          brands(name),
          product_stock(quantity)
        `)
        .eq('id', productId)
        .single()

      if (error || !product) return

      const currentStock = product.product_stock?.[0]?.quantity || 0
      const minStock = product.min_stock || 0

      let alertType: 'low_stock' | 'out_of_stock' | null = null
      let priority: 'low' | 'medium' | 'high' | 'critical' = 'low'

      if (currentStock === 0) {
        alertType = 'out_of_stock'
        priority = 'critical'
      } else if (currentStock <= minStock) {
        alertType = 'low_stock'
        priority = 'high'
      }

      if (alertType) {
        // Check if alert already exists
        const { data: existingAlert } = await supabase
          .from('stock_alerts')
          .select('id')
          .eq('product_id', productId)
          .eq('alert_type', alertType)
          .eq('acknowledged', false)
          .single()

        if (!existingAlert) {
          await supabase
            .from('stock_alerts')
            .insert({
              product_id: productId,
              alert_type: alertType,
              priority: priority,
              current_stock: currentStock,
              threshold_value: minStock,
              message: `${product.name} tiene stock ${alertType === 'out_of_stock' ? 'agotado' : 'bajo'}`
            })
        }
      }
    } catch (error) {
      console.error('Error checking alerts:', error)
    }
  }

  // Stock reservation methods for checkout process
  async reserveStock(productId: string, quantity: number, reference?: string): Promise<ServiceResponse<void>> {
    try {
      // Get current stock info
      const { data: currentStock, error: fetchError } = await supabase
        .from('product_stock')
        .select('quantity, reserved_quantity')
        .eq('product_id', productId)
        .single()

      if (fetchError) throw fetchError

      const newReservedQuantity = (currentStock?.reserved_quantity || 0) + quantity
      const availableQuantity = (currentStock?.quantity || 0) - newReservedQuantity

      // Check if there's enough available stock
      if (availableQuantity < 0) {
        return {
          success: false,
          error: {
            message: 'No hay suficiente stock disponible para reservar',
            code: 'INSUFFICIENT_STOCK'
          }
        }
      }

      // Update reserved quantity
      const { error: updateError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: productId,
          quantity: currentStock?.quantity || 0,
          reserved_quantity: newReservedQuantity,
          last_updated_at: new Date().toISOString()
        }, { onConflict: 'product_id' })

      if (updateError) throw updateError

      // Log the reservation movement
      await supabase
        .from('inventory_movements')
        .insert({
          product_id: productId,
          movement_type: 'reservation',
          quantity: quantity,
          previous_stock: currentStock?.quantity || 0,
          new_stock: currentStock?.quantity || 0, // Stock quantity doesn't change, only reserved
          reason: 'Stock reservado para checkout',
          reference: reference || 'checkout-reserve',
          created_at: new Date().toISOString()
        })

      return { success: true, data: undefined }
    } catch (error: any) {
      console.error('Error reserving stock:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al reservar stock',
          code: 'RESERVE_STOCK_ERROR'
        }
      }
    }
  }

  async releaseReservation(productId: string, quantity: number, reference?: string): Promise<ServiceResponse<void>> {
    try {
      // Get current stock info
      const { data: currentStock, error: fetchError } = await supabase
        .from('product_stock')
        .select('quantity, reserved_quantity')
        .eq('product_id', productId)
        .single()

      if (fetchError) throw fetchError

      const newReservedQuantity = Math.max(0, (currentStock?.reserved_quantity || 0) - quantity)

      // Update reserved quantity
      const { error: updateError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: productId,
          quantity: currentStock?.quantity || 0,
          reserved_quantity: newReservedQuantity,
          last_updated_at: new Date().toISOString()
        }, { onConflict: 'product_id' })

      if (updateError) throw updateError

      // Log the release movement
      await supabase
        .from('inventory_movements')
        .insert({
          product_id: productId,
          movement_type: 'release',
          quantity: quantity,
          previous_stock: currentStock?.quantity || 0,
          new_stock: currentStock?.quantity || 0, // Stock quantity doesn't change, only reserved
          reason: 'Liberación de reserva de stock',
          reference: reference || 'checkout-release',
          created_at: new Date().toISOString()
        })

      return { success: true, data: undefined }
    } catch (error: any) {
      console.error('Error releasing reservation:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al liberar reserva',
          code: 'RELEASE_RESERVATION_ERROR'
        }
      }
    }
  }

  async commitReservation(productId: string, quantity: number, reference?: string): Promise<ServiceResponse<void>> {
    try {
      // Get current stock info
      const { data: currentStock, error: fetchError } = await supabase
        .from('product_stock')
        .select('quantity, reserved_quantity')
        .eq('product_id', productId)
        .single()

      if (fetchError) throw fetchError

      const newQuantity = Math.max(0, (currentStock?.quantity || 0) - quantity)
      const newReservedQuantity = Math.max(0, (currentStock?.reserved_quantity || 0) - quantity)

      // Update both actual and reserved quantities
      const { error: updateError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: productId,
          quantity: newQuantity,
          reserved_quantity: newReservedQuantity,
          last_updated_at: new Date().toISOString()
        }, { onConflict: 'product_id' })

      if (updateError) throw updateError

      // Update products.stock_quantity to keep UI in sync
      await supabase
        .from('products')
        .update({ 
          stock_quantity: newQuantity,
          updated_at: new Date().toISOString()
        })
        .eq('id', productId)

      // Log the sale movement
      await supabase
        .from('inventory_movements')
        .insert({
          product_id: productId,
          movement_type: 'sale',
          quantity: quantity,
          previous_stock: currentStock?.quantity || 0,
          new_stock: newQuantity,
          reason: 'Venta confirmada - stock definitivo reducido',
          reference: reference || 'checkout-commit',
          created_at: new Date().toISOString()
        })

      // Check for alerts
      await this.checkAndCreateAlerts(productId)

      return { success: true, data: undefined }
    } catch (error: any) {
      console.error('Error committing reservation:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al confirmar reserva',
          code: 'COMMIT_RESERVATION_ERROR'
        }
      }
    }
  }
}

export const inventoryService = new InventoryService()
