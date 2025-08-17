// Order Table Component
// Main table display for orders with sorting capabilities

import React from 'react'
import { UserIcon, ShoppingBagIcon, ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline'
import type { AdminOrder, SortConfig, SortHandler, OrderStatusUpdateHandler } from '../types/OrderTypes'
import { formatCurrency, formatDate } from '../utils/OrderUtils'
import { OrderStatusBadge } from './OrderStatusBadge'
import { OrderActions } from './OrderActions'

interface OrderTableProps {
  orders: AdminOrder[]
  sortConfig: SortConfig
  onSort: SortHandler
  onStatusUpdate: OrderStatusUpdateHandler
  selectedOrders?: string[]
  onSelectionChange?: (orderIds: string[]) => void
  loading?: boolean
}

export const OrderTable: React.FC<OrderTableProps> = ({
  orders,
  sortConfig,
  onSort,
  onStatusUpdate,
  selectedOrders = [],
  onSelectionChange,
  loading = false
}) => {
  const getSortIcon = (field: SortConfig['field']) => {
    if (sortConfig.field !== field) return null
    
    return sortConfig.direction === 'asc' ? (
      <ArrowUpIcon className="h-4 w-4" />
    ) : (
      <ArrowDownIcon className="h-4 w-4" />
    )
  }

  const handleSelectAll = (checked: boolean) => {
    if (onSelectionChange) {
      onSelectionChange(checked ? orders.map(order => order.id) : [])
    }
  }

  const handleSelectOrder = (orderId: string, checked: boolean) => {
    if (onSelectionChange) {
      const newSelection = checked
        ? [...selectedOrders, orderId]
        : selectedOrders.filter(id => id !== orderId)
      onSelectionChange(newSelection)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="animate-pulse">
          <div className="h-12 bg-gray-200 mb-1"></div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 mb-1"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {/* Selection Checkbox */}
              {onSelectionChange && (
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedOrders.length === orders.length && orders.length > 0}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
              )}

              {/* Order Number */}
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => onSort('orderNumber')}
              >
                <div className="flex items-center space-x-1">
                  <span>Pedido</span>
                  {getSortIcon('orderNumber')}
                </div>
              </th>

              {/* Customer */}
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => onSort('customer.name')}
              >
                <div className="flex items-center space-x-1">
                  <span>Cliente</span>
                  {getSortIcon('customer.name')}
                </div>
              </th>

              {/* Items */}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Items
              </th>

              {/* Total */}
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => onSort('total')}
              >
                <div className="flex items-center space-x-1">
                  <span>Total</span>
                  {getSortIcon('total')}
                </div>
              </th>

              {/* Status */}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>


              {/* Date */}
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => onSort('createdAt')}
              >
                <div className="flex items-center space-x-1">
                  <span>Fecha</span>
                  {getSortIcon('createdAt')}
                </div>
              </th>

              {/* Actions */}
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                {/* Selection Checkbox */}
                {onSelectionChange && (
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedOrders.includes(order.id)}
                      onChange={(e) => handleSelectOrder(order.id, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                )}

                {/* Order Number */}
                <td className="px-6 py-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{order.orderNumber}</p>
                  </div>
                </td>
                
                {/* Customer */}
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                        <UserIcon className="h-4 w-4 text-gray-600" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900 truncate">{order.customer.name}</p>
                        {order.user_id ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            Registrado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                            Anónimo
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">{order.customer.email}</p>
                    </div>
                  </div>
                </td>
                
                {/* Items */}
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">
                    <p className="font-medium">{order.items.length} producto{order.items.length !== 1 ? 's' : ''}</p>
                    <p className="text-gray-500 truncate">
                      {order.items.slice(0, 2).map(item => item.productBrand).join(', ')}
                      {order.items.length > 2 && ` +${order.items.length - 2}`}
                    </p>
                  </div>
                </td>
                
                {/* Total */}
                <td className="px-6 py-4">
                  <div className="text-sm">
                    <p className="font-semibold text-gray-900">{formatCurrency(order.total)}</p>
                  </div>
                </td>
                
                {/* Status */}
                <td className="px-6 py-4">
                  <OrderStatusBadge status={order.status} size="sm" />
                </td>
                
                
                {/* Date */}
                <td className="px-6 py-4 text-sm text-gray-500">
                  {formatDate(order.createdAt)}
                </td>
                
                {/* Actions */}
                <td className="px-6 py-4 text-right text-sm font-medium">
                  <OrderActions
                    orderId={order.id}
                    currentStatus={order.status}
                    onStatusUpdate={onStatusUpdate}
                    compact={true}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {orders.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <ShoppingBagIcon className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No se encontraron pedidos
          </h3>
          <p className="text-gray-600">
            Intenta ajustar los filtros o espera nuevos pedidos
          </p>
        </div>
      )}
    </div>
  )
}

// Mobile-optimized order card view
interface OrderCardViewProps {
  orders: AdminOrder[]
  onStatusUpdate: OrderStatusUpdateHandler
  loading?: boolean
}

export const OrderCardView: React.FC<OrderCardViewProps> = ({
  orders,
  onStatusUpdate,
  loading = false
}) => {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-lg shadow p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div key={order.id} className="bg-white rounded-lg shadow p-4">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-medium text-gray-900">{order.orderNumber}</h3>
              <p className="text-sm text-gray-600">{order.customer.name}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-gray-900">{formatCurrency(order.total)}</p>
              <p className="text-sm text-gray-500">{formatDate(order.createdAt)}</p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mb-3">
            <OrderStatusBadge status={order.status} size="sm" />
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">
              {order.items.length} producto{order.items.length !== 1 ? 's' : ''}
            </span>
            <OrderActions
              orderId={order.id}
              currentStatus={order.status}
              onStatusUpdate={onStatusUpdate}
              compact={true}
            />
          </div>
        </div>
      ))}
      
      {orders.length === 0 && (
        <div className="text-center py-8">
          <ShoppingBagIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">No se encontraron pedidos</p>
        </div>
      )}
    </div>
  )
}