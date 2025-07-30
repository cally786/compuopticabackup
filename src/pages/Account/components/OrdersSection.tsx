import React, { memo } from 'react'
import { Link } from 'react-router-dom'
import { EyeIcon } from '@heroicons/react/24/outline'
import type { CustomerOrder } from '../types'
import { 
  formatCurrency, 
  formatDate, 
  getOrderStatusIcon, 
  getOrderStatusText, 
  getOrderStatusColor,
  CSS_CLASSES 
} from '../utils'

interface OrdersSectionProps {
  orders: CustomerOrder[]
}

export const OrdersSection: React.FC<OrdersSectionProps> = memo(({ orders }) => {
  return (
    <div className="space-y-6">
      <div className={CSS_CLASSES.card}>
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Mis Pedidos</h2>
          <p className="text-gray-600">Historial completo de tus compras</p>
        </div>
        <div className="divide-y divide-gray-200">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      </div>
    </div>
  )
})

interface OrderCardProps {
  order: CustomerOrder
}

const OrderCard: React.FC<OrderCardProps> = ({ order }) => {
  return (
    <div className="p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          {getOrderStatusIcon(order.status)}
          <div>
            <h3 className="font-semibold text-gray-900">{order.orderNumber}</h3>
            <p className="text-sm text-gray-600">
              Pedido el {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getOrderStatusColor(order.status)}`}>
            {getOrderStatusText(order.status)}
          </span>
          <p className="text-lg font-semibold text-gray-900 mt-1">
            {formatCurrency(order.total)}
          </p>
        </div>
      </div>
      
      <div className="space-y-3 mb-4">
        {order.items.map((item) => (
          <OrderItem key={item.id} item={item} />
        ))}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <OrderMetadata order={order} />
        <Link
          to={`/order/${order.orderNumber}`}
          className={CSS_CLASSES.button.outline}
        >
          <EyeIcon className="h-4 w-4" />
          <span>Ver Detalles</span>
        </Link>
      </div>
    </div>
  )
}

interface OrderItemProps {
  item: CustomerOrder['items'][0]
}

const OrderItem: React.FC<OrderItemProps> = ({ item }) => {
  return (
    <div className="flex items-center space-x-4">
      <img
        src={item.productImage}
        alt={item.productName}
        className="h-16 w-16 object-cover rounded-md border"
      />
      <div className="flex-1">
        <h4 className="font-medium text-gray-900">{item.productName}</h4>
        <p className="text-sm text-gray-600">{item.productBrand}</p>
        <p className="text-sm text-gray-600">
          Cantidad: {item.quantity} • {formatCurrency(item.unitPrice)}
        </p>
      </div>
    </div>
  )
}

interface OrderMetadataProps {
  order: CustomerOrder
}

const OrderMetadata: React.FC<OrderMetadataProps> = ({ order }) => {
  return (
    <div className="flex items-center space-x-4 text-sm text-gray-600">
      <span>{order.itemCount} producto{order.itemCount !== 1 ? 's' : ''}</span>
      {order.trackingNumber && (
        <>
          <span>•</span>
          <span>Tracking: {order.trackingNumber}</span>
        </>
      )}
      {order.deliveredAt && (
        <>
          <span>•</span>
          <span>Entregado el {formatDate(order.deliveredAt)}</span>
        </>
      )}
    </div>
  )
}