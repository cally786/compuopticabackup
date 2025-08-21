import React from 'react'
import {
  ClockIcon,
  ChartBarIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import type { CustomerOrder } from './types'

// Currency formatting utility (expects amount in cents)
export const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(cents)
}

// Date formatting utility
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

// Order status utilities
export const getOrderStatusIcon = (status: CustomerOrder['status']): React.ReactElement => {
  const iconClass = "h-4 w-4"
  
  switch (status) {
    case 'pending':
      return React.createElement(ClockIcon, { className: `${iconClass} text-yellow-500` })
    case 'processing':
      return React.createElement(ChartBarIcon, { className: `${iconClass} text-blue-500` })
    case 'shipped':
      return React.createElement(TruckIcon, { className: `${iconClass} text-purple-500` })
    case 'delivered':
      return React.createElement(CheckCircleIcon, { className: `${iconClass} text-green-500` })
    case 'cancelled':
      return React.createElement(XCircleIcon, { className: `${iconClass} text-red-500` })
  }
}

export const getOrderStatusText = (status: CustomerOrder['status']): string => {
  const statusMap = {
    pending: 'Pendiente',
    processing: 'Procesando',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado'
  }
  return statusMap[status]
}

export const getOrderStatusColor = (status: CustomerOrder['status']): string => {
  switch (status) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800'
    case 'processing':
      return 'bg-blue-100 text-blue-800'
    case 'shipped':
      return 'bg-purple-100 text-purple-800'
    case 'delivered':
      return 'bg-green-100 text-green-800'
    case 'cancelled':
      return 'bg-red-100 text-red-800'
  }
}

// Common CSS classes
export const CSS_CLASSES = {
  button: {
    primary: 'px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors',
    secondary: 'px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors',
    danger: 'px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors',
    outline: 'flex items-center space-x-2 px-4 py-2 text-blue-600 hover:text-blue-700 border border-blue-300 rounded-md hover:bg-blue-50 transition-colors'
  },
  input: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
  card: 'bg-white rounded-lg shadow-sm',
  badge: {
    billing: 'bg-green-100 text-green-800',
    shipping: 'bg-blue-100 text-blue-800',
    default: 'bg-gray-100 text-gray-800'
  }
}

// Profile generator from user data (uses real data from user store)
export const generateMockProfile = (user: any) => ({
  id: user.id,
  firstName: user.profile?.first_name || user.user_metadata?.first_name || 'Usuario',
  lastName: user.profile?.last_name || user.user_metadata?.last_name || '',
  email: user.email,
  phone: user.profile?.phone || user.user_metadata?.phone || '+57 300 123 4567',
  dateOfBirth: user.profile?.birth_date || user.user_metadata?.birth_date || '1990-05-15',
  gender: (user.profile?.gender || user.user_metadata?.gender || 'male') as const,
  preferences: user.profile?.preferences || {
    newsletter: true,
    promotions: true,
    notifications: true
  },
  joinedAt: user.profile?.created_at || user.created_at || '2024-11-15T10:00:00Z',
  lastActiveAt: new Date().toISOString()
})