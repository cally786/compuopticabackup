// Customer Account Types
export interface CustomerProfile {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth?: string
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say'
  preferences: {
    newsletter: boolean
    promotions: boolean
    notifications: boolean
  }
  joinedAt: string
  lastActiveAt: string
}

export interface CustomerAddress {
  id: string
  type: 'billing' | 'shipping'
  firstName: string
  lastName: string
  street: string
  city: string
  department: string
  zipCode: string
  phone: string
  isDefault: boolean
  createdAt: string
}

export interface CustomerOrder {
  id: string
  orderNumber: string
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  total: number
  itemCount: number
  createdAt: string
  deliveredAt?: string
  trackingNumber?: string
  items: OrderItem[]
}

export interface OrderItem {
  id: string
  productName: string
  productBrand: string
  productImage: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface WishlistItem {
  id: string
  productId: string
  productName: string
  productBrand: string
  productImage: string
  price: number
  salePrice?: number
  isAvailable: boolean
  addedAt: string
}

export type AccountTab = 'profile' | 'orders' | 'wishlist' | 'addresses' | 'settings'

export interface AccountTabConfig {
  id: AccountTab
  name: string
  icon: React.ComponentType<{ className?: string }>
  count?: number
}