// Order Actions Component
// Handles action buttons for order management (view, update status, etc.)

import React from 'react'
import { Link } from 'react-router-dom'
import {
  EyeIcon,
  ChartBarIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import type { OrderStatus, OrderStatusUpdateHandler } from '../types/OrderTypes'
import { getNextOrderStatus, isStatusTransitionAllowed } from '../utils/OrderUtils'

interface OrderActionsProps {
  orderId: string
  currentStatus: OrderStatus
  onStatusUpdate: OrderStatusUpdateHandler
  showDetailLink?: boolean
  compact?: boolean
}

export const OrderActions: React.FC<OrderActionsProps> = ({
  orderId,
  currentStatus,
  onStatusUpdate,
  showDetailLink = true,
  compact = false
}) => {
  const handleStatusUpdate = (newStatus: OrderStatus) => {
    onStatusUpdate(orderId, newStatus)
  }

  const nextStatus = getNextOrderStatus(currentStatus)
  
  // Action button configurations
  const getActionButton = (status: OrderStatus) => {
    switch (status) {
      case 'processing':
        return {
          icon: <ChartBarIcon className="h-4 w-4" />,
          title: 'Procesar pedido',
          className: 'text-green-600 hover:text-green-700',
          onClick: () => handleStatusUpdate('processing')
        }
      case 'shipped':
        return {
          icon: <TruckIcon className="h-4 w-4" />,
          title: 'Marcar como enviado',
          className: 'text-purple-600 hover:text-purple-700',
          onClick: () => handleStatusUpdate('shipped')
        }
      case 'delivered':
        return {
          icon: <CheckCircleIcon className="h-4 w-4" />,
          title: 'Marcar como entregado',
          className: 'text-blue-600 hover:text-blue-700',
          onClick: () => handleStatusUpdate('delivered')
        }
      default:
        return null
    }
  }

  const containerClass = compact 
    ? "flex items-center space-x-1" 
    : "flex items-center justify-end space-x-2"

  return (
    <div className={containerClass}>
      {/* View Details Link */}
      {showDetailLink && (
        <Link
          to={`/admin/orders/${orderId}`}
          className="text-blue-600 hover:text-blue-700 p-1 rounded transition-colors"
          title="Ver detalles"
        >
          <EyeIcon className="h-4 w-4" />
        </Link>
      )}

      {/* Next Status Action Button */}
      {nextStatus && (() => {
        const actionButton = getActionButton(nextStatus)
        return actionButton ? (
          <button
            onClick={actionButton.onClick}
            className={`${actionButton.className} p-1 rounded transition-colors`}
            title={actionButton.title}
          >
            {actionButton.icon}
          </button>
        ) : null
      })()}

      {/* Cancel Action (only for pending and processing orders) */}
      {(currentStatus === 'pending' || currentStatus === 'processing') && (
        <button
          onClick={() => handleStatusUpdate('cancelled')}
          className="text-red-600 hover:text-red-700 p-1 rounded transition-colors"
          title="Cancelar pedido"
        >
          <XCircleIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

// Bulk Actions Component for selecting multiple orders
interface BulkOrderActionsProps {
  selectedOrderIds: string[]
  onBulkStatusUpdate: (orderIds: string[], newStatus: OrderStatus) => void
  onClearSelection: () => void
}

export const BulkOrderActions: React.FC<BulkOrderActionsProps> = ({
  selectedOrderIds,
  onBulkStatusUpdate,
  onClearSelection
}) => {
  if (selectedOrderIds.length === 0) return null

  const handleBulkAction = (status: OrderStatus) => {
    onBulkStatusUpdate(selectedOrderIds, status)
    onClearSelection()
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium text-blue-900">
            {selectedOrderIds.length} pedido{selectedOrderIds.length !== 1 ? 's' : ''} seleccionado{selectedOrderIds.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleBulkAction('processing')}
            className="px-3 py-1 text-sm font-medium text-green-700 bg-green-100 rounded-md hover:bg-green-200 transition-colors"
          >
            Procesar
          </button>
          
          <button
            onClick={() => handleBulkAction('shipped')}
            className="px-3 py-1 text-sm font-medium text-purple-700 bg-purple-100 rounded-md hover:bg-purple-200 transition-colors"
          >
            Enviar
          </button>
          
          <button
            onClick={() => handleBulkAction('cancelled')}
            className="px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 transition-colors"
          >
            Cancelar
          </button>
          
          <button
            onClick={onClearSelection}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
          >
            Limpiar
          </button>
        </div>
      </div>
    </div>
  )
}

// Quick Status Update Dropdown
interface QuickStatusUpdateProps {
  orderId: string
  currentStatus: OrderStatus
  onStatusUpdate: OrderStatusUpdateHandler
}

export const QuickStatusUpdate: React.FC<QuickStatusUpdateProps> = ({
  orderId,
  currentStatus,
  onStatusUpdate
}) => {
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value as OrderStatus
    if (newStatus !== currentStatus && isStatusTransitionAllowed(currentStatus, newStatus)) {
      onStatusUpdate(orderId, newStatus)
    }
  }

  return (
    <select
      value={currentStatus}
      onChange={handleStatusChange}
      className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <option value="pending">Pendiente</option>
      <option value="processing">Procesando</option>
      <option value="shipped">Enviado</option>
      <option value="delivered">Entregado</option>
      <option value="cancelled">Cancelado</option>
      <option value="refunded">Reembolsado</option>
    </select>
  )
}