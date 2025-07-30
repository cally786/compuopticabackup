// Order Management Type Definitions
// Extracted from OrderManagement.tsx for better maintainability

export interface OrderCustomer {
  id: string
  name: string
  email: string
  phone: string
  address: {
    street: string
    city: string
    department: string
    zipCode: string
  }
}

export interface OrderItem {
  id: string
  productId: string
  productName: string
  productBrand: string
  productImage: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'
export type PaymentMethod = 'wompi' | 'transfer' | 'cash'

export interface AdminOrder {
  id: string
  orderNumber: string
  customer: OrderCustomer
  items: OrderItem[]
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: PaymentMethod
  subtotal: number
  shipping: number
  tax: number
  total: number
  createdAt: string
  updatedAt: string
  notes?: string
  trackingNumber?: string
  shippingCarrier?: string
  estimatedDelivery?: string
  deliveredAt?: string
}

export interface OrderFilters {
  search: string
  status: 'all' | OrderStatus
  paymentStatus: 'all' | PaymentStatus
  dateRange: 'all' | 'today' | 'week' | 'month' | 'custom'
  customDateStart?: string
  customDateEnd?: string
}

export interface SortConfig {
  field: keyof AdminOrder | 'customer.name' | 'total'
  direction: 'asc' | 'desc'
}

export interface OrderStats {
  total: number
  pending: number
  processing: number
  shipped: number
  delivered: number
  cancelled: number
  refunded: number
}

// Event handlers type definitions
export type OrderStatusUpdateHandler = (orderId: string, newStatus: OrderStatus) => Promise<void>
export type SortHandler = (field: SortConfig['field']) => void
export type FilterChangeHandler = (filters: Partial<OrderFilters>) => void