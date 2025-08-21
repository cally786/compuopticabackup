// Inventory management types and interfaces

export interface InventoryItem {
  id: string
  productId: string
  productName: string
  productBrand: string
  productCategory: string
  productImage: string
  currentStock: number
  reservedStock: number
  availableStock: number
  minStock: number
  maxStock: number
  reorderPoint: number
  reorderQuantity: number
  unitCost: number
  totalValue: number
  lastRestocked: string
  supplier: string
  location: string
  status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'discontinued'
  trackInventory: boolean
  updatedAt: string
}

export interface InventoryMovement {
  id: string
  productId: string
  productName: string
  type: 'purchase' | 'sale' | 'adjustment' | 'return' | 'damaged' | 'transfer'
  quantity: number
  previousStock: number
  newStock: number
  unitCost?: number
  totalCost?: number
  reason: string
  reference?: string
  createdBy: string
  createdAt: string
}

export interface StockAlert {
  id: string
  productId: string
  productName: string
  productBrand: string
  currentStock: number
  minStock: number
  alertType: 'low_stock' | 'out_of_stock' | 'overstock'
  priority: 'critical' | 'high' | 'medium' | 'low'
  createdAt: string
  acknowledged: boolean
}

export interface InventoryFilters {
  search: string
  brand: string
  category: string
  status: 'all' | InventoryItem['status']
  supplier: string
  stockLevel: 'all' | 'low' | 'out' | 'good' | 'overstock'
}

export interface SortConfig {
  field: keyof InventoryItem | 'availableStock' | 'totalValue'
  direction: 'asc' | 'desc'
}

export interface InventoryStats {
  totalValue: number
  totalProducts: number
  lowStockCount: number
  outStockCount: number
}

export interface PaginationConfig {
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
}

export type TabType = 'inventory' | 'movements' | 'alerts'