import React, { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  CheckCircleIcon,
  TruckIcon,
  EnvelopeIcon,
  PhoneIcon,
  CreditCardIcon,
  MapPinIcon,
  ShareIcon,
  PrinterIcon,
  ArrowDownTrayIcon,
  InformationCircleIcon,
  StarIcon,
  HeartIcon
} from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleSolid } from '@heroicons/react/24/solid'
import { orderService } from '../services'
import type { Tables } from '../services'
import { useCartStore } from '../stores/cartStore'
import { useCheckoutStore } from '../stores/checkoutStore'
import { toast } from 'react-hot-toast'

interface OrderConfirmationProps {
  orderId?: string
}

const OrderConfirmation: React.FC<OrderConfirmationProps> = () => {
  const { orderId } = useParams<{ orderId: string }>()
  const navigate = useNavigate()
  const { clearCart } = useCartStore()
  const { resetCheckout } = useCheckoutStore()
  
  const [order, setOrder] = useState<Tables<'orders'> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) {
        setError('No se encontró el ID del pedido')
        setIsLoading(false)
        return
      }

      try {
        const result = await orderService.getOrder(orderId)
        if (result.success && result.data) {
          setOrder(result.data)
          // Clear cart and checkout data after successful order
          clearCart()
          resetCheckout()
        } else {
          setError('No se pudo cargar la información del pedido')
        }
      } catch (err) {
        setError('Error al cargar el pedido')
        console.error('Error fetching order:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchOrder()
  }, [orderId, clearCart, resetCheckout])

  const handlePrint = () => {
    window.print()
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mi pedido en CompuÓptica',
          text: `¡Acabo de realizar mi pedido #${order?.order_number} en CompuÓptica!`,
          url: window.location.href
        })
      } catch (err) {
        console.log('Error sharing:', err)
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href)
      toast.success('Enlace copiado al portapapeles')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getEstimatedDelivery = () => {
    if (!order) return ''
    
    const orderDate = new Date(order.created_at)
    const deliveryDays = order.shipping_method === 'express' ? 2 : 
                        order.shipping_method === 'same_day' ? 0 : 3
    
    const deliveryDate = new Date(orderDate)
    deliveryDate.setDate(deliveryDate.getDate() + deliveryDays)
    
    return deliveryDate.toLocaleDateString('es-CO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'text-green-600 bg-green-100'
      case 'processing':
        return 'text-blue-600 bg-blue-100'
      case 'shipped':
        return 'text-purple-600 bg-purple-100'
      case 'delivered':
        return 'text-green-600 bg-green-100'
      case 'cancelled':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendiente'
      case 'confirmed':
        return 'Confirmado'
      case 'processing':
        return 'En preparación'
      case 'shipped':
        return 'Enviado'
      case 'delivered':
        return 'Entregado'
      case 'cancelled':
        return 'Cancelado'
      default:
        return status
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando información del pedido...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <InformationCircleIcon className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Error al cargar el pedido
          </h2>
          <p className="text-gray-600 mb-4">
            {error || 'No se pudo encontrar la información del pedido'}
          </p>
          <button
            onClick={() => navigate('/catalog')}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Volver al catálogo
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Success Header */}
      <div className="bg-green-600 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
          <CheckCircleSolid className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-2">
            ¡Pedido confirmado!
          </h1>
          <p className="text-green-100 text-lg">
            Gracias por tu compra. Hemos recibido tu pedido correctamente.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Order Summary Card */}
        <div className="bg-white rounded-lg shadow-sm mb-8">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Pedido #{order.order_number}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Realizado el {formatDate(order.created_at)}
                </p>
              </div>
              <div className="mt-4 sm:mt-0 flex items-center gap-3">
                <span className={`
                  px-3 py-1 rounded-full text-xs font-medium
                  ${getStatusColor(order.status)}
                `}>
                  {getStatusText(order.status)}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={handleShare}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Compartir"
                  >
                    <ShareIcon className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handlePrint}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Imprimir"
                  >
                    <PrinterIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Shipping Information */}
              <div>
                <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <TruckIcon className="w-5 h-5" />
                  Información de envío
                </h3>
                <div className="text-sm text-gray-600 space-y-2">
                  <p><strong>{order.customer_name}</strong></p>
                  <p>{order.shipping_address.address_line_1}</p>
                  {order.shipping_address.address_line_2 && (
                    <p>{order.shipping_address.address_line_2}</p>
                  )}
                  <p>
                    {order.shipping_address.neighborhood}, {order.shipping_address.city}
                  </p>
                  <p>{order.shipping_address.state}, {order.shipping_address.country}</p>
                  {order.shipping_address.postal_code && (
                    <p>Código postal: {order.shipping_address.postal_code}</p>
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <EnvelopeIcon className="w-5 h-5" />
                  Información de contacto
                </h3>
                <div className="text-sm text-gray-600 space-y-2">
                  <p className="flex items-center gap-2">
                    <EnvelopeIcon className="w-4 h-4" />
                    {order.customer_email}
                  </p>
                  <p className="flex items-center gap-2">
                    <PhoneIcon className="w-4 h-4" />
                    {order.customer_phone}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Order Status Timeline */}
        <div className="bg-white rounded-lg shadow-sm mb-8 p-6">
          <h3 className="font-medium text-gray-900 mb-4">
            Estado del pedido
          </h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircleSolid className="w-5 h-5" />
              <span className="text-sm font-medium">Confirmado</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200 mx-4">
              <div className="h-full bg-green-600 w-1/4"></div>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <div className="w-5 h-5 rounded-full border-2 border-gray-300"></div>
              <span className="text-sm">En preparación</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200 mx-4"></div>
            <div className="flex items-center gap-2 text-gray-400">
              <div className="w-5 h-5 rounded-full border-2 border-gray-300"></div>
              <span className="text-sm">Enviado</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200 mx-4"></div>
            <div className="flex items-center gap-2 text-gray-400">
              <div className="w-5 h-5 rounded-full border-2 border-gray-300"></div>
              <span className="text-sm">Entregado</span>
            </div>
          </div>
        </div>

        {/* Delivery Estimate */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-3">
            <TruckIcon className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-medium text-blue-900 mb-2">
                Entrega estimada
              </h3>
              <p className="text-blue-800 text-lg font-semibold mb-2">
                {getEstimatedDelivery()}
              </p>
              <p className="text-sm text-blue-700">
                Te enviaremos un email con el número de seguimiento cuando tu pedido sea despachado.
                También puedes hacer seguimiento desde tu cuenta.
              </p>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-lg shadow-sm mb-8">
          <div className="p-6 border-b border-gray-200">
            <h3 className="font-medium text-gray-900">
              Productos en tu pedido
            </h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {/* Mostrar productos reales del pedido */}
              {order?.order_items && order.order_items.length > 0 ? (
                <>
                  {order.order_items.map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {item.product_snapshot?.name || 'Producto'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Cantidad: {item.quantity}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">
                          ${(item.total_price_cents / 100).toLocaleString('es-CO')}
                        </p>
                        <p className="text-sm text-gray-600">
                          ${(item.unit_price_cents / 100).toLocaleString('es-CO')} c/u
                        </p>
                      </div>
                    </div>
                  ))}
                  
                  {/* Resumen de totales */}
                  <div className="pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal productos:</span>
                      <span>${(order.subtotal_cents / 100).toLocaleString('es-CO')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Envío:</span>
                      <span>${(order.shipping_cents / 100).toLocaleString('es-CO')}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg pt-2 border-t">
                      <span>Total:</span>
                      <span>${(order.total_cents / 100).toLocaleString('es-CO')}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-sm text-gray-600">
                  <p>No se pudieron cargar los productos del pedido.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Track Order */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-start gap-3">
              <MapPinIcon className="w-6 h-6 text-gray-400 mt-0.5" />
              <div>
                <h3 className="font-medium text-gray-900 mb-2">
                  Hacer seguimiento
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Mantente informado sobre el estado de tu pedido en tiempo real.
                </p>
                <Link
                  to={`/track-order/${order.order_number}`}
                  className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  Seguir pedido
                  <ArrowDownTrayIcon className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Customer Support */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-start gap-3">
              <PhoneIcon className="w-6 h-6 text-gray-400 mt-0.5" />
              <div>
                <h3 className="font-medium text-gray-900 mb-2">
                  ¿Necesitas ayuda?
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Nuestro equipo está listo para ayudarte con cualquier pregunta.
                </p>
                <div className="space-y-1 text-sm text-gray-600">
                  <p>📞 +57 (1) 234-5678</p>
                  <p>💬 WhatsApp: +57 300 123 4567</p>
                  <p>✉️ ayuda@compuoptica.com</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Account Creation CTA */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold text-lg mb-2">
                Crea tu cuenta para más beneficios
              </h3>
              <p className="text-blue-100 text-sm">
                Accede a tu historial de pedidos, lista de deseos y ofertas exclusivas.
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <button
                onClick={() => navigate('/register')}
                className="px-6 py-2 bg-white text-blue-600 rounded-md hover:bg-gray-100 transition-colors font-medium"
              >
                Crear cuenta
              </button>
            </div>
          </div>
        </div>

        {/* Continue Shopping */}
        <div className="text-center">
          <p className="text-gray-600 mb-4">
            ¿Buscas más productos para complementar tu estilo?
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/catalog"
              className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
            >
              Seguir comprando
            </Link>
            <Link
              to="/catalog?category=accessories"
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Ver accesorios
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderConfirmation