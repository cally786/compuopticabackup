import React, { useState } from 'react'
import { 
  MagnifyingGlassIcon,
  TruckIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  EnvelopeIcon,
  IdentificationIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { orderTrackingMCP, type MCPTrackedOrder } from '../services/orderTrackingMCP'

// Tipos para el seguimiento de pedidos
interface OrderStatus {
  id: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  date: string
  description: string
  location?: string
}

interface TrackedOrder {
  orderNumber: string
  customerEmail: string
  customerName: string
  orderDate: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  trackingNumber?: string
  estimatedDelivery?: string
  shippingAddress: {
    street: string
    city: string
    department: string
    zipCode: string
  }
  items: Array<{
    name: string
    brand: string
    quantity: number
    price: number
    image: string
  }>
  total: number
  statusHistory: OrderStatus[]
}

const OrderTracking: React.FC = () => {
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [trackedOrder, setTrackedOrder] = useState<MCPTrackedOrder | null>(null)
  const [error, setError] = useState<string | null>(null)
  
  // Mock data for demonstration
  const mockOrders: Record<string, TrackedOrder> = {
    'COMP-20250126-001': {
      orderNumber: 'COMP-20250126-001',
      customerEmail: 'juan.perez@email.com',
      customerName: 'Juan Pérez',
      orderDate: '2025-01-26T10:30:00Z',
      status: 'shipped',
      trackingNumber: 'COOR12345678',
      estimatedDelivery: '2025-01-28',
      shippingAddress: {
        street: 'Cra 15 #93-47',
        city: 'Bogotá',
        department: 'Cundinamarca',
        zipCode: '110221'
      },
      items: [
        {
          name: 'Ray-Ban Aviator Classic',
          brand: 'Ray-Ban',
          quantity: 1,
          price: 41930000, // en centavos
          image: '/images/rayban-aviator.jpg'
        }
      ],
      total: 45930000, // incluye envío
      statusHistory: [
        {
          id: '1',
          status: 'pending',
          date: '2025-01-26T10:30:00Z',
          description: 'Pedido recibido y en proceso de verificación'
        },
        {
          id: '2',
          status: 'confirmed',
          date: '2025-01-26T11:15:00Z',
          description: 'Pago confirmado, preparando productos'
        },
        {
          id: '3',
          status: 'processing',
          date: '2025-01-26T14:20:00Z',
          description: 'Productos empacados y listos para envío'
        },
        {
          id: '4',
          status: 'shipped',
          date: '2025-01-27T09:00:00Z',
          description: 'Paquete enviado con Coordinadora',
          location: 'Centro de distribución Bogotá'
        }
      ]
    },
    'COMP-20250125-002': {
      orderNumber: 'COMP-20250125-002',
      customerEmail: 'maria.garcia@email.com',
      customerName: 'María García',
      orderDate: '2025-01-25T15:45:00Z',
      status: 'delivered',
      trackingNumber: 'SERV98765432',
      shippingAddress: {
        street: 'Calle 70 #11-40',
        city: 'Medellín',
        department: 'Antioquia',
        zipCode: '050030'
      },
      items: [
        {
          name: 'Oakley Radar EV Path',
          brand: 'Oakley',
          quantity: 1,
          price: 62930000,
          image: '/images/oakley-radar.jpg'
        }
      ],
      total: 62930000,
      statusHistory: [
        {
          id: '1',
          status: 'pending',
          date: '2025-01-25T15:45:00Z',
          description: 'Pedido recibido'
        },
        {
          id: '2',
          status: 'confirmed',
          date: '2025-01-25T16:30:00Z',
          description: 'Pago confirmado'
        },
        {
          id: '3',
          status: 'processing',
          date: '2025-01-26T09:00:00Z',
          description: 'En preparación'
        },
        {
          id: '4',
          status: 'shipped',
          date: '2025-01-26T14:00:00Z',
          description: 'Enviado con Servientrega'
        },
        {
          id: '5',
          status: 'delivered',
          date: '2025-01-27T11:30:00Z',
          description: 'Entregado exitosamente',
          location: 'Medellín, Antioquia'
        }
      ]
    }
  }
  
  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setTrackedOrder(null)
    
    try {
      // ULTRATHINK MCP: Consulta real a Supabase via MCP
      const response = await orderTrackingMCP.trackOrder({
        orderNumber: orderNumber.toUpperCase(),
        customerEmail: email
      })
      
      if (!response.success) {
        setError(response.error || 'Error al buscar el pedido')
        return
      }
      
      setTrackedOrder(response.order!)
      toast.success('¡Pedido encontrado!')
      
    } catch (error) {
      console.error('ULTRATHINK MCP Error:', error)
      setError('Error de conexión. Intenta nuevamente.')
    } finally {
      setIsLoading(false)
    }
  }
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-500" />
      case 'confirmed':
        return <CheckCircleIcon className="w-5 h-5 text-blue-500" />
      case 'processing':
        return <ClockIcon className="w-5 h-5 text-blue-500" />
      case 'shipped':
        return <TruckIcon className="w-5 h-5 text-green-500" />
      case 'delivered':
        return <CheckCircleIcon className="w-5 h-5 text-green-600" />
      case 'cancelled':
        return <ExclamationTriangleIcon className="w-5 h-5 text-red-500" />
      default:
        return <ClockIcon className="w-5 h-5 text-gray-500" />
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
        return 'Desconocido'
    }
  }
  
  const formatPrice = (centavos: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(centavos / 100)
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
  
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Seguimiento de Pedido
          </h1>
          <p className="text-lg text-gray-600">
            Rastrea tu pedido en tiempo real sin necesidad de registrarte
          </p>
        </div>
        
        {/* Tracking Form */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <form onSubmit={handleTrackOrder} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="orderNumber" className="block text-sm font-medium text-gray-700 mb-2">
                  <IdentificationIcon className="w-5 h-5 inline mr-2" />
                  Número de Pedido
                </label>
                <input
                  type="text"
                  id="orderNumber"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="COMP-20250126-001"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Ejemplo: COMP-20250126-001
                </p>
              </div>
              
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  <EnvelopeIcon className="w-5 h-5 inline mr-2" />
                  Email del Pedido
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Email usado al hacer el pedido
                </p>
              </div>
            </div>
            
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
                <ExclamationTriangleIcon className="w-5 h-5 text-red-500 mr-3" />
                <p className="text-red-700">{error}</p>
              </div>
            )}
            
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  Buscando pedido...
                </>
              ) : (
                <>
                  <MagnifyingGlassIcon className="w-5 h-5 mr-2" />
                  Rastrear Pedido
                </>
              )}
            </button>
          </form>
        </div>
        
        {/* Order Details */}
        {trackedOrder && (
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Pedido {trackedOrder.orderNumber}
                  </h2>
                  <p className="text-gray-600">
                    Realizado el {orderTrackingMCP.formatDate(trackedOrder.orderDate)}
                  </p>
                </div>
                <div className="flex items-center">
                  {getStatusIcon(trackedOrder.status)}
                  <span className="ml-2 font-semibold text-gray-900">
                    {getStatusText(trackedOrder.status)}
                  </span>
                </div>
              </div>
              
              {trackedOrder.trackingNumber && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center">
                    <TruckIcon className="w-5 h-5 text-blue-600 mr-3" />
                    <div>
                      <p className="font-semibold text-blue-900">
                        Número de Rastreo: {trackedOrder.trackingNumber}
                      </p>
                      {trackedOrder.estimatedDeliveryDate && (
                        <p className="text-sm text-blue-700">
                          Entrega estimada: {orderTrackingMCP.formatDate(trackedOrder.estimatedDeliveryDate!)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              {/* Shipping Address */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Dirección de Envío</h3>
                <p className="text-gray-700">
                  {trackedOrder.customerName}<br />
                  {trackedOrder.shippingAddress.street}<br />
                  {trackedOrder.shippingAddress.city}, {trackedOrder.shippingAddress.department}<br />
                  {trackedOrder.shippingAddress.zipCode}
                </p>
              </div>
              
              {/* Order Items */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">Productos</h3>
                <div className="space-y-4">
                  {trackedOrder.items.map((item, index) => (
                    <div key={index} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                      <img
                        src={item.productSnapshot.image}
                        alt={item.productSnapshot.name}
                        className="w-16 h-16 object-contain rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/placeholder-glasses.jpg'
                        }}
                      />
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{item.productSnapshot.name}</h4>
                        <p className="text-sm text-gray-600">{item.productSnapshot.brand}</p>
                        <p className="text-sm text-gray-600">Cantidad: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {orderTrackingMCP.formatPrice(item.totalPriceCents)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="border-t pt-4 mt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-900">Total:</span>
                    <span className="text-lg font-bold text-gray-900">
                      {orderTrackingMCP.formatPrice(trackedOrder.totalCents)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Status History */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Historial del Pedido</h3>
              
              <div className="space-y-4">
                {trackedOrder.statusHistory.map((status, index) => (
                  <div key={status.id} className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      {getStatusIcon(status.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">
                        {orderTrackingMCP.getStatusText(status.status)}
                      </p>
                      <p className="text-sm text-gray-600 mb-1">
                        {status.notes}
                      </p>
                      <p className="text-xs text-gray-500">
                        {orderTrackingMCP.formatDate(status.createdAt)}
                      </p>
                    </div>
                    {index < trackedOrder.statusHistory.length - 1 && (
                      <div className="w-px h-8 bg-gray-200 ml-2 mt-2"></div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {/* Help Section */}
        <div className="mt-8 bg-blue-50 rounded-xl p-6">
          <div className="flex items-start">
            <InformationCircleIcon className="w-6 h-6 text-blue-600 mr-3 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-blue-900 mb-2">¿Necesitas ayuda?</h3>
              <p className="text-blue-800 mb-3">
                Si tienes problemas para rastrear tu pedido o necesitas más información:
              </p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• WhatsApp: +57 300 123 4567</li>
                <li>• Email: soporte@compuoptica.co</li>
                <li>• Teléfono: +57 1 234 5678</li>
              </ul>
            </div>
          </div>
        </div>
        
        {/* Demo Orders */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h3 className="font-semibold text-yellow-900 mb-3">🧪 Pedidos de Prueba (Demo)</h3>
          <p className="text-yellow-800 mb-3">Puedes probar el sistema con estos datos:</p>
          <div className="space-y-2 text-sm">
            <div className="bg-white p-3 rounded border">
              <strong>Pedido 1:</strong><br />
              Número: COMP-20250126-001<br />
              Email: juan.perez@email.com
            </div>
            <div className="bg-white p-3 rounded border">
              <strong>Pedido 2:</strong><br />
              Número: COMP-20250125-002<br />
              Email: maria.garcia@email.com
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderTracking