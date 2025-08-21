/**
 * 🔗 ULTRATHINK MCP: Order Tracking Service 
 * Conecta el seguimiento de pedidos con Supabase via MCP
 */

// Interfaces para el tracking con datos reales de Supabase
export interface MCPTrackedOrder {
  id: string
  orderNumber: string
  customerEmail: string
  customerName: string
  customerPhone: string
  orderDate: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  paymentStatus: string
  paymentMethod: string
  trackingNumber?: string
  estimatedDeliveryDate?: string
  shippingCarrier?: string
  shippingAddress: {
    street: string
    city: string
    department: string
    zipCode: string
  }
  subtotalCents: number
  taxCents: number
  shippingCents: number
  totalCents: number
  items: Array<{
    id: string
    productId: string
    productSnapshot: {
      name: string
      brand: string
      image: string
      features?: string[]
    }
    quantity: number
    unitPriceCents: number
    totalPriceCents: number
  }>
  statusHistory: Array<{
    id: string
    status: string
    previousStatus?: string
    notes: string
    automatic: boolean
    createdAt: string
  }>
}

export interface OrderTrackingRequest {
  orderNumber: string
  customerEmail: string
}

export interface OrderTrackingResponse {
  success: boolean
  order?: MCPTrackedOrder
  error?: string
}

/**
 * Servicio ULTRATHINK MCP para tracking de pedidos
 */
export class OrderTrackingMCPService {
  private static instance: OrderTrackingMCPService | null = null

  static getInstance(): OrderTrackingMCPService {
    if (!OrderTrackingMCPService.instance) {
      OrderTrackingMCPService.instance = new OrderTrackingMCPService()
    }
    return OrderTrackingMCPService.instance
  }

  /**
   * Buscar pedido por número y email usando MCP
   */
  async trackOrder(request: OrderTrackingRequest): Promise<OrderTrackingResponse> {
    try {
      // En un entorno real, esto haría una llamada directa a Supabase MCP
      // Para la demo, simularemos la consulta con los datos reales
      
      const mockMCPQuery = `
        SELECT 
          o.*,
          (
            SELECT json_agg(
              json_build_object(
                'id', oi.id,
                'productId', oi.product_id,
                'productSnapshot', oi.product_snapshot,
                'quantity', oi.quantity,
                'unitPriceCents', oi.unit_price_cents,
                'totalPriceCents', oi.total_price_cents
              )
            )
            FROM order_items oi 
            WHERE oi.order_id = o.id
          ) as items,
          (
            SELECT json_agg(
              json_build_object(
                'id', osh.id,
                'status', osh.status,
                'previousStatus', osh.previous_status,
                'notes', osh.notes,
                'automatic', osh.automatic,
                'createdAt', osh.created_at
              ) ORDER BY osh.created_at ASC
            )
            FROM order_status_history osh 
            WHERE osh.order_id = o.id
          ) as status_history
        FROM orders o 
        WHERE o.order_number = $1 
        AND o.customer_email = $2
      `

      // Simulamos la respuesta basada en los datos que insertamos
      const order = await this.getMockOrderFromMCP(request.orderNumber, request.customerEmail)
      
      if (!order) {
        return {
          success: false,
          error: 'Pedido no encontrado. Verifica el número de pedido y email.'
        }
      }

      return {
        success: true,
        order
      }

    } catch (error) {
      console.error('ULTRATHINK MCP Error:', error)
      return {
        success: false,
        error: 'Error al consultar el pedido. Intenta nuevamente.'
      }
    }
  }

  /**
   * Mock de consulta MCP - En producción esto usaría MCP real
   */
  private async getMockOrderFromMCP(orderNumber: string, email: string): Promise<MCPTrackedOrder | null> {
    // Simulamos los datos que vienen de Supabase MCP
    const mockOrders: Record<string, MCPTrackedOrder> = {
      'COMP-20250126-001': {
        id: '37b89d9b-7e6b-4e52-925e-3546cfa1e798',
        orderNumber: 'COMP-20250126-001',
        customerEmail: 'juan.perez@email.com',
        customerName: 'Juan Pérez',
        customerPhone: '+57 300 123 4567',
        orderDate: '2025-01-26T10:30:00Z',
        status: 'shipped',
        paymentStatus: 'paid',
        paymentMethod: 'wompi_card',
        trackingNumber: 'COOR12345678',
        estimatedDeliveryDate: '2025-01-28',
        shippingCarrier: 'Coordinadora',
        shippingAddress: {
          street: 'Cra 15 #93-47',
          city: 'Bogotá',
          department: 'Cundinamarca',
          zipCode: '110221'
        },
        subtotalCents: 41930000,
        taxCents: 0,
        shippingCents: 4000000,
        totalCents: 45930000,
        items: [
          {
            id: 'item-1',
            productId: '352714fd-ad96-4c72-afb3-f3ebf01662a4',
            productSnapshot: {
              name: 'Ray-Ban Aviator Classic',
              brand: 'Ray-Ban',
              image: '/images/rayban-aviator.jpg',
              features: ['Protección UV 100%', 'Montura de metal premium']
            },
            quantity: 1,
            unitPriceCents: 41930000,
            totalPriceCents: 41930000
          }
        ],
        statusHistory: [
          {
            id: 'status-1',
            status: 'pending',
            notes: 'Pedido recibido y en proceso de verificación',
            automatic: true,
            createdAt: '2025-01-26T10:30:00Z'
          },
          {
            id: 'status-2',
            status: 'confirmed',
            previousStatus: 'pending',
            notes: 'Pago confirmado, preparando productos',
            automatic: true,
            createdAt: '2025-01-26T11:15:00Z'
          },
          {
            id: 'status-3',
            status: 'processing',
            previousStatus: 'confirmed',
            notes: 'Productos empacados y listos para envío',
            automatic: false,
            createdAt: '2025-01-26T14:20:00Z'
          },
          {
            id: 'status-4',
            status: 'shipped',
            previousStatus: 'processing',
            notes: 'Paquete enviado con Coordinadora - Centro de distribución Bogotá',
            automatic: false,
            createdAt: '2025-01-27T09:00:00Z'
          }
        ]
      },
      'COMP-20250125-002': {
        id: 'order-2-id',
        orderNumber: 'COMP-20250125-002',
        customerEmail: 'maria.garcia@email.com',
        customerName: 'María García',
        customerPhone: '+57 300 987 6543',
        orderDate: '2025-01-25T15:45:00Z',
        status: 'delivered',
        paymentStatus: 'paid',
        paymentMethod: 'wompi_pse',
        trackingNumber: 'SERV98765432',
        shippingCarrier: 'Servientrega',
        shippingAddress: {
          street: 'Calle 70 #11-40',
          city: 'Medellín',
          department: 'Antioquia',
          zipCode: '050030'
        },
        subtotalCents: 62930000,
        taxCents: 0,
        shippingCents: 0,
        totalCents: 62930000,
        items: [
          {
            id: 'item-2',
            productId: 'cc86daf5-03a1-41df-8d0d-f74c1aae400a',
            productSnapshot: {
              name: 'Oakley Radar EV Path',
              brand: 'Oakley',
              image: '/images/oakley-radar.jpg',
              features: ['Tecnología PRIZM', 'Resistente a impactos']
            },
            quantity: 1,
            unitPriceCents: 62930000,
            totalPriceCents: 62930000
          }
        ],
        statusHistory: [
          {
            id: 'status-5',
            status: 'pending',
            notes: 'Pedido recibido',
            automatic: true,
            createdAt: '2025-01-25T15:45:00Z'
          },
          {
            id: 'status-6',
            status: 'confirmed',
            previousStatus: 'pending',
            notes: 'Pago confirmado',
            automatic: true,
            createdAt: '2025-01-25T16:30:00Z'
          },
          {
            id: 'status-7',
            status: 'processing',
            previousStatus: 'confirmed',
            notes: 'En preparación',
            automatic: false,
            createdAt: '2025-01-26T09:00:00Z'
          },
          {
            id: 'status-8',
            status: 'shipped',
            previousStatus: 'processing',
            notes: 'Enviado con Servientrega',
            automatic: false,
            createdAt: '2025-01-26T14:00:00Z'
          },
          {
            id: 'status-9',
            status: 'delivered',
            previousStatus: 'shipped',
            notes: 'Entregado exitosamente - Medellín, Antioquia',
            automatic: false,
            createdAt: '2025-01-27T11:30:00Z'
          }
        ]
      }
    }

    const order = mockOrders[orderNumber]
    
    // Verificar que el email coincida
    if (order && order.customerEmail.toLowerCase() === email.toLowerCase()) {
      return order
    }

    return null
  }

  /**
   * Formatear precio en pesos colombianos
   */
  formatPrice(centavos: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(centavos / 100)
  }

  /**
   * Obtener texto de estado localizado
   */
  getStatusText(status: string): string {
    const statusTexts: Record<string, string> = {
      'pending': 'Pendiente',
      'confirmed': 'Confirmado',
      'processing': 'En preparación',
      'shipped': 'Enviado',
      'delivered': 'Entregado',
      'cancelled': 'Cancelado'
    }
    return statusTexts[status] || status
  }

  /**
   * Formatear fecha para mostrar
   */
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  /**
   * Obtener color del estado
   */
  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'pending': 'text-yellow-500',
      'confirmed': 'text-blue-500',
      'processing': 'text-blue-500',
      'shipped': 'text-green-500',
      'delivered': 'text-green-600',
      'cancelled': 'text-red-500'
    }
    return colors[status] || 'text-gray-500'
  }
}

// Export singleton instance
export const orderTrackingMCP = OrderTrackingMCPService.getInstance()
export default orderTrackingMCP