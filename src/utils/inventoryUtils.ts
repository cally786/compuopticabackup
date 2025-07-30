import type { 
  InventoryItem, 
  InventoryMovement, 
  StockAlert,
  InventoryStats 
} from '../types/inventory'

// Currency formatting
export const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(cents / 100)
}

// Date formatting
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Status utilities
export const getStatusText = (status: InventoryItem['status']): string => {
  const statusMap = {
    in_stock: 'En Stock',
    low_stock: 'Stock Bajo',
    out_of_stock: 'Agotado',
    discontinued: 'Descontinuado'
  }
  return statusMap[status]
}

export const getStatusColor = (status: InventoryItem['status']): string => {
  switch (status) {
    case 'in_stock':
      return 'bg-green-100 text-green-800'
    case 'low_stock':
      return 'bg-yellow-100 text-yellow-800'
    case 'out_of_stock':
      return 'bg-red-100 text-red-800'
    case 'discontinued':
      return 'bg-gray-100 text-gray-800'
  }
}

// Movement type utilities
export const getMovementTypeText = (type: InventoryMovement['type']): string => {
  const typeMap = {
    purchase: 'Compra',
    sale: 'Venta',
    adjustment: 'Ajuste',
    return: 'Devolución',
    damaged: 'Daño',
    transfer: 'Transferencia'
  }
  return typeMap[type]
}

// Alert priority utilities
export const getAlertPriorityColor = (priority: StockAlert['priority']): string => {
  switch (priority) {
    case 'critical':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'high':
      return 'bg-orange-100 text-orange-800 border-orange-200'
    case 'medium':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'low':
      return 'bg-blue-100 text-blue-800 border-blue-200'
  }
}

export const getAlertPriorityText = (priority: StockAlert['priority']): string => {
  const priorityMap = {
    critical: 'Crítico',
    high: 'Alto',
    medium: 'Medio',
    low: 'Bajo'
  }
  return priorityMap[priority]
}

export const getAlertTypeText = (alertType: StockAlert['alertType']): string => {
  const typeMap = {
    out_of_stock: 'Producto Agotado',
    low_stock: 'Stock Bajo',
    overstock: 'Exceso de Stock'
  }
  return typeMap[alertType]
}

// Statistics calculations
export const calculateInventoryStats = (items: InventoryItem[]): InventoryStats => {
  return {
    totalValue: items.reduce((sum, item) => sum + item.totalValue, 0),
    totalProducts: items.length,
    lowStockCount: items.filter(item => item.status === 'low_stock').length,
    outStockCount: items.filter(item => item.status === 'out_of_stock').length
  }
}

// Filter utilities
export const getUniqueValues = <T extends InventoryItem, K extends keyof T>(
  items: T[], 
  field: K
): (T[K] | 'all')[] => {
  return ['all' as const, ...new Set(items.map(item => item[field]))]
}

// Stock level calculation
export const getStockLevel = (item: InventoryItem): 'low' | 'out' | 'good' | 'overstock' => {
  if (item.currentStock === 0) return 'out'
  if (item.currentStock <= item.minStock) return 'low'
  if (item.currentStock > item.maxStock * 0.8) return 'overstock'
  return 'good'
}

// Search utility
export const matchesSearch = (item: InventoryItem, search: string): boolean => {
  const searchLower = search.toLowerCase()
  return (
    item.productName.toLowerCase().includes(searchLower) ||
    item.productBrand.toLowerCase().includes(searchLower) ||
    item.productCategory.toLowerCase().includes(searchLower) ||
    item.supplier.toLowerCase().includes(searchLower) ||
    item.location.toLowerCase().includes(searchLower)
  )
}

// Movement quantity formatting
export const formatMovementQuantity = (quantity: number): string => {
  return quantity > 0 ? `+${quantity}` : `${quantity}`
}

export const getMovementQuantityColor = (quantity: number): string => {
  return quantity > 0 ? 'text-green-600' : 'text-red-600'
}