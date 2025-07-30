import React from 'react'
import {
  ClockIcon,
  ChartBarIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import type { CustomerOrder } from './types'

// Currency formatting utility
export const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(cents / 100)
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

// Mock data generators (for development/testing)
export const generateMockProfile = (user: any) => ({
  id: user.id,
  firstName: 'María',
  lastName: 'González Pérez',
  email: user.email,
  phone: '+57 300 123 4567',
  dateOfBirth: '1990-05-15',
  gender: 'female' as const,
  preferences: {
    newsletter: true,
    promotions: true,
    notifications: true
  },
  joinedAt: '2024-11-15T10:00:00Z',
  lastActiveAt: new Date().toISOString()
})