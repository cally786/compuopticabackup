import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, TruckIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { orderService } from '../services/orderService'
import { useUserStore } from '../stores/userStore'
import type { OrderWithItems } from '../services/orderService'
import { formatPrice, formatDate } from '../utils/formatters'
import OrderProgressTracker from '../components/order/OrderProgressTracker'

const OrderDetailPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useUserStore()
  const [order, setOrder] = useState<OrderWithItems | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadOrder = async () => {
      if (!orderNumber) {
        setError('Número de orden no válido')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const result = await orderService.getOrderByNumber(orderNumber)
        
        if (result.success && result.data) {
          // Check if user can access this order
          if (isAuthenticated && user) {
            // Authenticated user - check if it's their order
            if (result.data.user_id !== user.id) {
              setError('No tienes permiso para ver esta orden')
              setLoading(false)
              return
            }
          } else {
            // Anonymous user - check by email (would need email input or session)
            // For now, redirect to login
            navigate('/auth/login', { state: { returnTo: `/order/${orderNumber}` } })
            return
          }
          
          setOrder(result.data)
        } else {
          setError('Orden no encontrada')
        }
      } catch (err) {
        setError('Error al cargar la orden')
        console.error('Error loading order:', err)
      } finally {
        setLoading(false)
      }
    }

    loadOrder()
  }, [orderNumber, user, isAuthenticated, navigate])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Error</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Volver
          </button>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Orden no encontrada</h1>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    )
  }


  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-800 mb-4"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Volver
          </button>
          
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Orden {order.order_number}</h1>
            <p className="text-gray-600">Realizada el {formatDate(order.created_at)}</p>
          </div>
        </div>

        {/* Order Progress Tracker */}
        <div className="mb-8">
          <OrderProgressTracker 
            currentStatus={order.status}
            statusHistory={order.order_status_history}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Productos</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {order.order_items?.map((item) => (
                  <div key={item.id} className="p-6 flex items-center space-x-4">
                    <img
                      src={
                        item.product?.product_images?.find(img => img.image_type === 'primary')?.url ||
                        item.product?.product_images?.[0]?.url ||
                        '/placeholder-product.svg'
                      }
                      alt={
                        item.product?.product_images?.find(img => img.image_type === 'primary')?.alt_text ||
                        item.product?.name || 
                        'Producto'
                      }
                      className="h-20 w-20 object-cover rounded-md border"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.src = '/placeholder-product.svg'
                      }}
                    />
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{item.product?.name || 'Producto'}</h3>
                      <p className="text-sm text-gray-600">{item.product?.brand?.name || 'Sin marca'}</p>
                      <p className="text-sm text-gray-600">Cantidad: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">{formatPrice(item.unit_price_cents)}</p>
                      <p className="text-sm text-gray-600">
                        Total: {formatPrice(item.total_price_cents)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary & Details */}
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Resumen</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatPrice(order.subtotal_cents)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Envío</span>
                  <span className="font-medium">{formatPrice(order.shipping_cents)}</span>
                </div>
                {order.tax_cents > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Impuestos</span>
                    <span className="font-medium">{formatPrice(order.tax_cents)}</span>
                  </div>
                )}
                {order.discount_cents > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Descuento</span>
                    <span className="font-medium">-{formatPrice(order.discount_cents)}</span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between">
                    <span className="text-lg font-semibold text-gray-900">Total</span>
                    <span className="text-lg font-semibold text-gray-900">
                      {formatPrice(order.total_cents)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            {order.shipping_address && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <TruckIcon className="h-5 w-5 mr-2" />
                  Dirección de envío
                </h3>
                <div className="text-gray-600 space-y-1">
                  <p>{order.customer_name}</p>
                  <p>{order.shipping_address.address_line_1}</p>
                  {order.shipping_address.address_line_2 && (
                    <p>{order.shipping_address.address_line_2}</p>
                  )}
                  <p>{order.shipping_address.city}, {order.shipping_address.state}</p>
                  <p>{order.shipping_address.postal_code}</p>
                  <p>{order.shipping_address.country}</p>
                </div>
              </div>
            )}

            {/* Contact Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Información de contacto</h3>
              <div className="text-gray-600 space-y-1">
                <p>{order.customer_email}</p>
                {order.customer_phone && <p>{order.customer_phone}</p>}
              </div>
            </div>

            {/* Order Notes */}
            {order.notes && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Notas del pedido</h3>
                <p className="text-gray-600">{order.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderDetailPage