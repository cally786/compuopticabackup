// Application constants
export const APP_CONFIG = {
  name: 'CompuÓptica',
  description: 'Monturas modernas con tecnología de prueba virtual',
  version: '1.0.0',
} as const;

export const ROUTES = {
  HOME: '/',
  CATALOG: '/catalog',
  PRODUCT: '/product/:id',
  CART: '/cart',
  CHECKOUT: '/checkout',
  ADMIN: {
    DASHBOARD: '/admin',
    PRODUCTS: '/admin/products',
    ORDERS: '/admin/orders',
    USERS: '/admin/users',
    REPORTS: '/admin/reports',
  },
  LOGISTICS: {
    DASHBOARD: '/logistics',
    ORDERS: '/logistics/orders',
  },
} as const;

export const ORDER_STATUSES = {
  PUBLIC: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    IN_TRANSIT: 'in_transit',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
  },
  INTERNAL: {
    NEW: 'new',
    PREPARING: 'preparing',
    READY_PICKUP: 'ready_pickup',
    PICKED_UP: 'picked_up',
    DELIVERED: 'delivered',
  },
} as const;

export const USER_ROLES = {
  ADMIN: 'admin',
  LOGISTICS: 'logistics',
  CUSTOMER: 'customer',
} as const;

export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536,
} as const;