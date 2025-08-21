import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  ArrowLeftIcon, 
  TruckIcon, 
  UserIcon, 
  CreditCardIcon,
  MapPinIcon,
  ClipboardDocumentListIcon,
  PencilIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import { orderService } from '../../services/orderService'
import type { OrderWithItems } from '../../services/orderService'
import { formatPrice, formatDate, formatDateTime } from '../../utils/formatters'

const AdminOrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<OrderWithItems | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    const loadOrder = async () => {
      if (!id) {
        setError('ID de orden no válido')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const result = await orderService.getOrder(id, true) // Include history
        
        if (result.success && result.data) {
          console.log('🔥 ADMIN ORDER DETAIL: Order data received:', {
            id: result.data.id,
            order_number: result.data.order_number,
            subtotal_cents: result.data.subtotal_cents,
            shipping_cents: result.data.shipping_cents,
            tax_cents: result.data.tax_cents,
            discount_cents: result.data.discount_cents,
            total_cents: result.data.total_cents,
            // Test formatting
            formatted_total: formatPrice(result.data.total_cents)
          })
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
  }, [id])

  const handleStatusUpdate = async (newStatus: string) => {
    if (!order) return

    try {
      setUpdating(true)
      const result = await orderService.updateOrderStatus(
        order.id, 
        newStatus, 
        `Estado cambiado por administrador a ${newStatus}`,
        'admin'
      )
      
      if (result.success) {
        // Reload order to get updated data
        const updatedResult = await orderService.getOrder(order.id, true)
        if (updatedResult.success && updatedResult.data) {
          setOrder(updatedResult.data)
        }
      }
    } catch (err) {
      console.error('Error updating status:', err)
    } finally {
      setUpdating(false)
    }
  }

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
            onClick={() => navigate('/admin/orders')}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Volver a Pedidos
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
            onClick={() => navigate('/admin/orders')}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Volver a Pedidos
          </button>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'processing': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'shipped': return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'delivered': return 'bg-green-100 text-green-800 border-green-200'
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendiente'
      case 'processing': return 'Procesando'
      case 'shipped': return 'Enviado'
      case 'delivered': return 'Entregado'
      case 'cancelled': return 'Cancelado'
      default: return status
    }
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'paid': return 'bg-green-100 text-green-800 border-green-200'
      case 'failed': return 'bg-red-100 text-red-800 border-red-200'
      case 'refunded': return 'bg-gray-100 text-gray-800 border-gray-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getPaymentStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendiente'
      case 'paid': return 'Pagado'
      case 'failed': return 'Fallido'
      case 'refunded': return 'Reembolsado'
      default: return status
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/admin/orders')}
            className="flex items-center text-gray-600 hover:text-gray-800 mb-4"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Volver a Pedidos
          </button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Orden {order.order_number}</h1>
              <p className="text-gray-600">
                Creada el {formatDateTime(order.created_at)} • ID: {order.id}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(order.status)}`}>
                {getStatusText(order.status)}
              </span>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getPaymentStatusColor(order.payment_status)}`}>
                {getPaymentStatusText(order.payment_status)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Status Management */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <ClipboardDocumentListIcon className="h-5 w-5 mr-2" />
                Gestión de Estado
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => handleStatusUpdate(status)}
                    disabled={updating || order.status === status}
                    className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                      order.status === status
                        ? getStatusColor(status)
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {getStatusText(status)}
                  </button>
                ))}
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Productos ({order.order_items?.length || 0})</h2>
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
                      alt={item.product?.name || 'Producto'}
                      className="h-20 w-20 object-cover rounded-md border"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.src = '/placeholder-product.svg'
                      }}
                    />
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{item.product?.name || 'Producto'}</h3>
                      <p className="text-sm text-gray-600">{item.product?.brand?.name || 'Sin marca'}</p>
                      <p className="text-sm text-gray-600">SKU: {item.product?.slug || 'N/A'}</p>
                      <p className="text-sm text-gray-600">Cantidad: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">{formatPrice(item.unit_price_cents)}</p>
                      <p className="text-sm text-gray-600">
                        Total: {formatPrice(item.total_price_cents)}
                      </p>
                      {item.discount_cents > 0 && (
                        <p className="text-sm text-green-600">
                          Descuento: -{formatPrice(item.discount_cents)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Status History */}
            {order.order_status_history && order.order_status_history.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Historial de Estados</h2>
                <div className="flow-root">
                  <ul className="-mb-8">
                    {order.order_status_history.map((history, idx) => (
                      <li key={history.id}>
                        <div className="relative pb-8">
                          {idx !== order.order_status_history!.length - 1 && (
                            <span
                              className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                              aria-hidden="true"
                            />
                          )}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${getStatusColor(history.status)}`}>
                                {history.status === 'delivered' && <CheckCircleIcon className="h-4 w-4" />}
                                {history.status === 'cancelled' && <XCircleIcon className="h-4 w-4" />}
                                {!['delivered', 'cancelled'].includes(history.status) && <ExclamationTriangleIcon className="h-4 w-4" />}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                              <div>
                                <p className="text-sm text-gray-500">
                                  Estado cambiado a <span className="font-medium text-gray-900">{getStatusText(history.status)}</span>
                                  {history.previous_status && (
                                    <span> desde {getStatusText(history.previous_status)}</span>
                                  )}
                                </p>
                                {history.notes && (
                                  <p className="text-sm text-gray-700 mt-1">{history.notes}</p>
                                )}
                                {history.changed_by && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    Por: {history.changed_by}
                                  </p>
                                )}
                              </div>
                              <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                {formatDateTime(history.created_at)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <CreditCardIcon className="h-5 w-5 mr-2" />
                Resumen Financiero
              </h3>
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

            {/* Customer Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <UserIcon className="h-5 w-5 mr-2" />
                Información del Cliente
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{order.customer_name}</p>
                  <p className="text-sm text-gray-600">{order.customer_email}</p>
                  {order.customer_phone && (
                    <p className="text-sm text-gray-600">{order.customer_phone}</p>
                  )}
                </div>
                {order.user_id && (
                  <div className="text-xs text-gray-500">
                    User ID: {order.user_id}
                  </div>
                )}
              </div>
            </div>

            {/* Shipping Address */}
            {order.shipping_address && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <MapPinIcon className="h-5 w-5 mr-2" />
                  Dirección de Envío
                </h3>
                <div className="text-gray-600 space-y-1">
                  <p>{order.shipping_address.address_line_1}</p>
                  {order.shipping_address.address_line_2 && (
                    <p>{order.shipping_address.address_line_2}</p>
                  )}
                  <p>{order.shipping_address.city}, {order.shipping_address.state}</p>
                  {order.shipping_address.postal_code && (
                    <p>{order.shipping_address.postal_code}</p>
                  )}
                  <p>{order.shipping_address.country}</p>
                </div>
              </div>
            )}

            {/* Shipping Method */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <TruckIcon className="h-5 w-5 mr-2" />
                Información de Envío
              </h3>
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="font-medium">Método:</span> {order.shipping_method || 'Standard'}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Costo:</span> {formatPrice(order.shipping_cents)}
                </p>
                {order.shipped_at && (
                  <p className="text-sm">
                    <span className="font-medium">Enviado:</span> {formatDateTime(order.shipped_at)}
                  </p>
                )}
                {order.delivered_at && (
                  <p className="text-sm">
                    <span className="font-medium">Entregado:</span> {formatDateTime(order.delivered_at)}
                  </p>
                )}
              </div>
            </div>

            {/* Order Notes */}
            {(order.notes || order.admin_notes) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Notas</h3>
                {order.notes && (
                  <div className="mb-3">
                    <p className="text-sm font-medium text-gray-700">Notas del cliente:</p>
                    <p className="text-sm text-gray-600 mt-1">{order.notes}</p>
                  </div>
                )}
                {order.admin_notes && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Notas administrativas:</p>
                    <p className="text-sm text-gray-600 mt-1">{order.admin_notes}</p>
                  </div>
                )}
              </div>
            )}

            {/* Payment Data */}
            {order.payment_data && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Datos de Pago</h3>
                <pre className="text-xs text-gray-600 bg-gray-50 p-3 rounded overflow-auto">
                  {JSON.stringify(order.payment_data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminOrderDetail