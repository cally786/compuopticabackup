// Order Status Badge Component
// Displays order and payment status with appropriate styling and icons

import React from 'react'
import {
  ClockIcon,
  ChartBarIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import type { OrderStatus, PaymentStatus } from '../types/OrderTypes'
import { getStatusText, getStatusColor, getPaymentStatusText, getPaymentStatusColor } from '../utils/OrderUtils'

interface OrderStatusBadgeProps {
  status: OrderStatus
  showIcon?: boolean
  size?: 'sm' | 'md' | 'lg'
}

interface PaymentStatusBadgeProps {
  status: PaymentStatus
  size?: 'sm' | 'md' | 'lg'
}

const getStatusIcon = (status: OrderStatus) => {
  const iconClass = "h-4 w-4"
  
  switch (status) {
    case 'pending':
      return <ClockIcon className={`${iconClass} text-yellow-500`} />
    case 'processing':
      return <ChartBarIcon className={`${iconClass} text-blue-500`} />
    case 'shipped':
      return <TruckIcon className={`${iconClass} text-purple-500`} />
    case 'delivered':
      return <CheckCircleIcon className={`${iconClass} text-green-500`} />
    case 'cancelled':
      return <XCircleIcon className={`${iconClass} text-red-500`} />
    case 'refunded':
      return <ExclamationTriangleIcon className={`${iconClass} text-orange-500`} />
  }
}

const getSizeClasses = (size: 'sm' | 'md' | 'lg') => {
  switch (size) {
    case 'sm':
      return 'px-2 py-0.5 text-xs'
    case 'md':
      return 'px-2.5 py-0.5 text-xs'
    case 'lg':
      return 'px-3 py-1 text-sm'
  }
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({ 
  status, 
  showIcon = true, 
  size = 'md' 
}) => {
  const sizeClasses = getSizeClasses(size)
  
  return (
    <div className="flex items-center space-x-2">
      {showIcon && getStatusIcon(status)}
      <span className={`inline-flex items-center rounded-full font-medium ${getStatusColor(status)} ${sizeClasses}`}>
        {getStatusText(status)}
      </span>
    </div>
  )
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({ 
  status, 
  size = 'md' 
}) => {
  const sizeClasses = getSizeClasses(size)
  
  return (
    <span className={`inline-flex items-center rounded-full font-medium ${getPaymentStatusColor(status)} ${sizeClasses}`}>
      {getPaymentStatusText(status)}
    </span>
  )
}

// Combined status display component for compact views
interface CombinedStatusBadgeProps {
  orderStatus: OrderStatus
  paymentStatus: PaymentStatus
  layout?: 'horizontal' | 'vertical'
  size?: 'sm' | 'md' | 'lg'
}

export const CombinedStatusBadge: React.FC<CombinedStatusBadgeProps> = ({
  orderStatus,
  paymentStatus,
  layout = 'vertical',
  size = 'sm'
}) => {
  const containerClass = layout === 'horizontal' ? 'flex items-center space-x-2' : 'space-y-1'
  
  return (
    <div className={containerClass}>
      <OrderStatusBadge status={orderStatus} showIcon={false} size={size} />
      <PaymentStatusBadge status={paymentStatus} size={size} />
    </div>
  )
}