import { useState, useEffect, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import type { 
  InventoryItem, 
  InventoryMovement, 
  StockAlert,
  InventoryFilters,
  SortConfig,
  InventoryStats
} from '../types/inventory'
import { inventoryService } from '../services'

// Load real data from Supabase
const loadInventoryData = async () => {
  try {
    const [itemsResult, movementsResult, alertsResult] = await Promise.all([
      inventoryService.getInventoryItems(),
      inventoryService.getInventoryMovements(),
      inventoryService.getStockAlerts()
    ])

    if (!itemsResult.success) {
      throw new Error(itemsResult.error?.message || 'Error loading inventory items')
    }
    if (!movementsResult.success) {
      throw new Error(movementsResult.error?.message || 'Error loading movements')
    }
    if (!alertsResult.success) {
      throw new Error(alertsResult.error?.message || 'Error loading alerts')
    }

    return {
      inventoryItems: itemsResult.data || [],
      movements: movementsResult.data || [],
      alerts: alertsResult.data || []
    }
  } catch (error) {
    console.error('Error loading inventory data:', error)
    throw error
  }
}

// Fallback mock data in case of connection issues
const getFallbackData = () => {
  const mockInventoryItems: InventoryItem[] = [
    {
      id: "inv-001",
      productId: "352714fd-ad96-4c72-afb3-f3ebf01662a4",
      productName: "Ray-Ban Aviator Classic RB3025",
      productBrand: "Ray-Ban",
      productCategory: "Aviador",
      productImage: "https://cdn.compuoptica.co/images/rayban-aviator-classic-rb3025-front.jpg",
      currentStock: 25,
      reservedStock: 3,
      availableStock: 22,
      minStock: 10,
      maxStock: 50,
      reorderPoint: 15,
      reorderQuantity: 25,
      unitCost: 24000000,
      totalValue: 60000000,
      lastRestocked: "2025-01-20T10:00:00Z",
      supplier: "Luxottica Colombia",
      location: "Almacén Principal - A1-B2",
      status: "in_stock",
      trackInventory: true,
      updatedAt: "2025-01-26T16:30:00Z"
    },
    {
      id: "inv-002",
      productId: "0cc34957-9586-43db-b8a5-2a44af2f56a9",
      productName: "Tom Ford Dimitry TF334",
      productBrand: "Tom Ford",
      productCategory: "Clásicas",
      productImage: "https://cdn.compuoptica.co/images/tomford-dimitry-tf334-front.jpg",
      currentStock: 8,
      reservedStock: 2,
      availableStock: 6,
      minStock: 8,
      maxStock: 20,
      reorderPoint: 10,
      reorderQuantity: 12,
      unitCost: 56250000,
      totalValue: 45000000,
      lastRestocked: "2025-01-18T14:30:00Z",
      supplier: "Tom Ford Eyewear",
      location: "Almacén Principal - B3-C1",
      status: "low_stock",
      trackInventory: true,
      updatedAt: "2025-01-26T14:20:00Z"
    },
    {
      id: "inv-003",
      productId: "747ad5a3-84d8-47de-b4f1-198a6ea35f77",
      productName: "Oakley Holbrook OO9102",
      productBrand: "Oakley",
      productCategory: "Deportivos",
      productImage: "https://cdn.compuoptica.co/images/oakley-holbrook-oo9102-front.jpg",
      currentStock: 20,
      reservedStock: 1,
      availableStock: 19,
      minStock: 15,
      maxStock: 40,
      reorderPoint: 18,
      reorderQuantity: 20,
      unitCost: 26250000,
      totalValue: 52500000,
      lastRestocked: "2025-01-22T09:15:00Z",
      supplier: "Oakley Sports",
      location: "Almacén Principal - C2-D1",
      status: "in_stock",
      trackInventory: true,
      updatedAt: "2025-01-26T12:45:00Z"
    },
    {
      id: "inv-004",
      productId: "513dff26-5ed4-4b7b-978d-c9892bb49520",
      productName: "Ray-Ban Wayfarer Classic RB2140",
      productBrand: "Ray-Ban",
      productCategory: "Wayfarer",
      productImage: "https://cdn.compuoptica.co/images/rayban-wayfarer-classic-rb2140-front.jpg",
      currentStock: 32,
      reservedStock: 4,
      availableStock: 28,
      minStock: 12,
      maxStock: 60,
      reorderPoint: 20,
      reorderQuantity: 30,
      unitCost: 22125000,
      totalValue: 70800000,
      lastRestocked: "2025-01-24T11:00:00Z",
      supplier: "Luxottica Colombia",
      location: "Almacén Principal - A2-B3",
      status: "in_stock",
      trackInventory: true,
      updatedAt: "2025-01-26T13:15:00Z"
    },
    {
      id: "inv-005",
      productId: "023f17cd-13fe-481a-84b2-cbbf5bbbf3d1",
      productName: "Tom Ford Anoushka TF371",
      productBrand: "Tom Ford",
      productCategory: "Cat Eye",
      productImage: "https://cdn.compuoptica.co/images/placeholder-glasses.jpg",
      currentStock: 0,
      reservedStock: 0,
      availableStock: 0,
      minStock: 5,
      maxStock: 15,
      reorderPoint: 8,
      reorderQuantity: 10,
      unitCost: 61500000,
      totalValue: 0,
      lastRestocked: "2025-01-10T16:00:00Z",
      supplier: "Tom Ford Eyewear",
      location: "Almacén Principal - B4-C2",
      status: "out_of_stock",
      trackInventory: true,
      updatedAt: "2025-01-25T18:30:00Z"
    },
    {
      id: "inv-006",
      productId: "ba575007-dcfb-4dd2-902a-7eea681c3086",
      productName: "Gucci GG0061S",
      productBrand: "Gucci",
      productCategory: "Oversized",
      productImage: "https://cdn.compuoptica.co/images/placeholder-glasses.jpg",
      currentStock: 10,
      reservedStock: 1,
      availableStock: 9,
      minStock: 6,
      maxStock: 25,
      reorderPoint: 8,
      reorderQuantity: 15,
      unitCost: 51000000,
      totalValue: 51000000,
      lastRestocked: "2025-01-19T13:45:00Z",
      supplier: "Kering Eyewear",
      location: "Almacén Principal - D1-E2",
      status: "in_stock",
      trackInventory: true,
      updatedAt: "2025-01-26T10:20:00Z"
    },
    {
      id: "inv-007",
      productId: "878b49de-c307-4bf3-ad7c-66cfa715790a",
      productName: "Hugo Boss BOSS 1521 Graduadas",
      productBrand: "Hugo Boss",
      productCategory: "Ejecutivas",
      productImage: "https://cdn.compuoptica.co/images/placeholder-glasses.jpg",
      currentStock: 2,
      reservedStock: 0,
      availableStock: 2,
      minStock: 8,
      maxStock: 20,
      reorderPoint: 10,
      reorderQuantity: 15,
      unitCost: 24000000,
      totalValue: 4800000,
      lastRestocked: "2025-01-15T08:30:00Z",
      supplier: "Safilo Group",
      location: "Almacén Principal - E2-F1",
      status: "low_stock",
      trackInventory: true,
      updatedAt: "2025-01-26T09:10:00Z"
    }
  ]

  const mockMovements: InventoryMovement[] = [
    {
      id: "mov-001",
      productId: "352714fd-ad96-4c72-afb3-f3ebf01662a4",
      productName: "Ray-Ban Aviator Classic RB3025",
      type: "sale",
      quantity: -1,
      previousStock: 26,
      newStock: 25,
      reason: "Venta - Pedido ORD-2025-001234",
      reference: "ORD-2025-001234",
      createdBy: "Sistema Automático",
      createdAt: "2025-01-26T16:30:00Z"
    },
    {
      id: "mov-002",
      productId: "0cc34957-9586-43db-b8a5-2a44af2f56a9",
      productName: "Tom Ford Dimitry TF334",
      type: "sale",
      quantity: -1,
      previousStock: 9,
      newStock: 8,
      reason: "Venta - Pedido ORD-2025-001233",
      reference: "ORD-2025-001233",
      createdBy: "Sistema Automático",
      createdAt: "2025-01-26T14:20:00Z"
    },
    {
      id: "mov-003",
      productId: "513dff26-5ed4-4b7b-978d-c9892bb49520",
      productName: "Ray-Ban Wayfarer Classic RB2140",
      type: "purchase",
      quantity: 30,
      previousStock: 2,
      newStock: 32,
      unitCost: 22125000,
      totalCost: 66375000,
      reason: "Reposición de inventario",
      reference: "PO-2025-0156",
      createdBy: "admin@compuoptica.co",
      createdAt: "2025-01-24T11:00:00Z"
    },
    {
      id: "mov-004",
      productId: "023f17cd-13fe-481a-84b2-cbbf5bbbf3d1",
      productName: "Tom Ford Anoushka TF371",
      type: "sale",
      quantity: -1,
      previousStock: 1,
      newStock: 0,
      reason: "Venta - Pedido ORD-2025-001231",
      reference: "ORD-2025-001231",
      createdBy: "Sistema Automático",
      createdAt: "2025-01-25T18:30:00Z"
    },
    {
      id: "mov-005",
      productId: "878b49de-c307-4bf3-ad7c-66cfa715790a",
      productName: "Hugo Boss BOSS 1521 Graduadas",
      type: "adjustment",
      quantity: -1,
      previousStock: 3,
      newStock: 2,
      reason: "Ajuste por daño de producto",
      reference: "ADJ-2025-0023",
      createdBy: "admin@compuoptica.co",
      createdAt: "2025-01-26T09:10:00Z"
    }
  ]

  const mockAlerts: StockAlert[] = [
    {
      id: "alert-001",
      productId: "023f17cd-13fe-481a-84b2-cbbf5bbbf3d1",
      productName: "Tom Ford Anoushka TF371",
      productBrand: "Tom Ford",
      currentStock: 0,
      minStock: 5,
      alertType: "out_of_stock",
      priority: "critical",
      createdAt: "2025-01-25T18:30:00Z",
      acknowledged: false
    },
    {
      id: "alert-002",
      productId: "0cc34957-9586-43db-b8a5-2a44af2f56a9",
      productName: "Tom Ford Dimitry TF334",
      productBrand: "Tom Ford",
      currentStock: 8,
      minStock: 8,
      alertType: "low_stock",
      priority: "high",
      createdAt: "2025-01-26T14:20:00Z",
      acknowledged: false
    },
    {
      id: "alert-003",
      productId: "878b49de-c307-4bf3-ad7c-66cfa715790a",
      productName: "Hugo Boss BOSS 1521 Graduadas",
      productBrand: "Hugo Boss",
      currentStock: 2,
      minStock: 8,
      alertType: "low_stock",
      priority: "high",
      createdAt: "2025-01-26T09:10:00Z",
      acknowledged: false
    }
  ]

  return {
    inventoryItems: mockInventoryItems,
    movements: mockMovements,
    alerts: mockAlerts
  }
}

export const useInventory = () => {
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
  const [movements, setMovements] = useState<InventoryMovement[]>([])
  const [alerts, setAlerts] = useState<StockAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Try to load real data first
        const data = await loadInventoryData()
        setInventoryItems(data.inventoryItems)
        setMovements(data.movements)
        setAlerts(data.alerts)
      } catch (err: any) {
        console.warn('Failed to load real inventory data, using fallback:', err)
        
        // Use fallback data if real data fails
        const fallbackData = getFallbackData()
        setInventoryItems(fallbackData.inventoryItems)
        setMovements(fallbackData.movements)
        setAlerts(fallbackData.alerts)
        
        setError('Usando datos de prueba - Error al conectar con la base de datos')
        toast.error('Usando datos de prueba - Error al conectar con la base de datos')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const acknowledgeAlert = async (alertId: string) => {
    try {
      const result = await inventoryService.acknowledgeAlert(alertId)
      
      if (result.success) {
        setAlerts(prev => prev.map(alert => 
          alert.id === alertId ? { ...alert, acknowledged: true } : alert
        ))
        toast.success('Alerta reconocida')
      } else {
        throw new Error(result.error?.message || 'Error al reconocer alerta')
      }
    } catch (error: any) {
      console.error('Error acknowledging alert:', error)
      toast.error(error.message || 'Error al reconocer alerta')
    }
  }

  const [stats, setStats] = useState<InventoryStats>({
    totalProducts: 0,
    totalValue: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
    inStockItems: 0,
    totalQuantity: 0,
    averageStockLevel: 0
  })

  // Calculate stats when inventory items change
  useEffect(() => {
    const calculateStats = async () => {
      if (inventoryItems.length > 0) {
        try {
          const result = await inventoryService.getInventoryStats()
          if (result.success && result.data) {
            setStats(result.data)
          } else {
            // Fallback to local calculation
            const localStats = {
              totalProducts: inventoryItems.length,
              totalValue: inventoryItems.reduce((sum, item) => sum + item.totalValue, 0),
              lowStockItems: inventoryItems.filter(item => item.currentStock <= item.minStock).length,
              outOfStockItems: inventoryItems.filter(item => item.currentStock === 0).length,
              inStockItems: inventoryItems.filter(item => item.currentStock > item.minStock).length,
              totalQuantity: inventoryItems.reduce((sum, item) => sum + item.currentStock, 0),
              averageStockLevel: inventoryItems.length > 0 ? 
                inventoryItems.reduce((sum, item) => sum + item.currentStock, 0) / inventoryItems.length : 0
            }
            setStats(localStats)
          }
        } catch (error) {
          console.error('Error calculating stats:', error)
          // Use local calculation as fallback
          const localStats = {
            totalProducts: inventoryItems.length,
            totalValue: inventoryItems.reduce((sum, item) => sum + item.totalValue, 0),
            lowStockItems: inventoryItems.filter(item => item.currentStock <= item.minStock).length,
            outOfStockItems: inventoryItems.filter(item => item.currentStock === 0).length,
            inStockItems: inventoryItems.filter(item => item.currentStock > item.minStock).length,
            totalQuantity: inventoryItems.reduce((sum, item) => sum + item.currentStock, 0),
            averageStockLevel: inventoryItems.length > 0 ? 
              inventoryItems.reduce((sum, item) => sum + item.currentStock, 0) / inventoryItems.length : 0
          }
          setStats(localStats)
        }
      }
    }

    calculateStats()
  }, [inventoryItems])

  return {
    inventoryItems,
    movements,
    alerts,
    loading,
    error,
    stats,
    acknowledgeAlert
  }
}