import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse, 
  PaginatedResponse, 
  QueryOptions,
  Tables, 
  TablesInsert, 
  TablesUpdate 
} from './supabase'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
type OrderStatusHistory = Tables<'order_status_history'>

export interface OrderWithItems extends Order {
  order_items: (OrderItem & {
    product: {
      id: string
      name: string
      slug: string
      brand: { name: string }
    }
  })[]
  order_status_history?: OrderStatusHistory[]
}

export interface CreateOrderData {
  customer_name: string
  customer_email: string
  customer_phone?: string
  shipping_address: {
    address_line_1: string
    address_line_2?: string
    city: string
    state: string
    postal_code: string
    country: string
  }
  billing_address?: {
    address_line_1: string
    address_line_2?: string
    city: string
    state: string
    postal_code: string
    country: string
  }
  items: {
    product_id: string
    quantity: number
    unit_price_cents: number
  }[]
  shipping_method?: string
  notes?: string
  source?: string
}

export interface OrderFilters {
  status?: string[]
  payment_status?: string[]
  customer_email?: string
  date_range?: [string, string]
  user_id?: string
}

export class OrderService extends BaseService {
  constructor() {
    super(supabase)
  }

  // Create Order
  async createOrder(
    orderData: CreateOrderData,
    userId?: string
  ): Promise<ServiceResponse<OrderWithItems>> {
    return this.executeQuery(
      async () => {
        console.log('🔥 ORDER SERVICE: Starting order creation process')
        console.log('🔥 ORDER SERVICE: User ID:', userId)
        console.log('🔥 ORDER SERVICE: Order data received:', JSON.stringify(orderData, null, 2))
        
        // Calculate totals
        const subtotal_cents = orderData.items.reduce(
          (sum, item) => sum + (item.unit_price_cents * item.quantity),
          0
        )

        // Basic shipping cost (could be enhanced with shipping calculator)
        const shipping_cents = 1500000 // $15,000 COP standard shipping

        const tax_cents = 0 // Tax is included in product prices
        const total_cents = subtotal_cents + shipping_cents

        // Generate order number
        const orderNumberResult = await this.client.rpc('generate_order_number')
        if (orderNumberResult.error) return orderNumberResult

        // Sanitize addresses to remove undefined values and fix country code
        const sanitizeAddress = (addr: any) => {
          if (!addr) return null
          return {
            address_line_1: addr.address_line_1 || '',
            address_line_2: addr.address_line_2 || null,
            city: addr.city || '',
            state: addr.state || '',
            postal_code: addr.postal_code || null,
            country: addr.country === 'Colombia' ? 'CO' : (addr.country || 'CO')
          }
        }

        const sanitizedShippingAddress = sanitizeAddress(orderData.shipping_address)
        const sanitizedBillingAddress = sanitizeAddress(orderData.billing_address) || sanitizedShippingAddress

        // Create order
        const orderInsert: TablesInsert<'orders'> = {
          customer_name: orderData.customer_name,
          customer_email: orderData.customer_email,
          customer_phone: orderData.customer_phone,
          shipping_address: sanitizedShippingAddress,
          billing_address: sanitizedBillingAddress,
          subtotal_cents,
          shipping_cents,
          tax_cents,
          total_cents,
          discount_cents: 0,
          order_number: orderNumberResult.data,
          shipping_method: orderData.shipping_method || 'standard',
          notes: orderData.notes,
          source: orderData.source || 'web',
          status: 'pending',
          payment_status: 'pending',
          user_id: userId || null
        }

        console.log('🔥 ORDER SERVICE: About to insert order')
        console.log('🔥 ORDER SERVICE: Order data:', JSON.stringify(orderInsert, null, 2))

        const orderResult = await this.client
          .from('orders')
          .insert(orderInsert)
          .select()
          .single()

        console.log('🔥 ORDER SERVICE: Order insert result:', JSON.stringify(orderResult, null, 2))

        if (orderResult.error) {
          console.log('🔥 ORDER SERVICE: Order insert failed with error:', JSON.stringify(orderResult.error, null, 2))
          return orderResult
        }

        const orderId = orderResult.data.id
        console.log('🔥 ORDER SERVICE: Order created successfully with ID:', orderId)

        // Get product snapshots and create order items
        const orderItems: TablesInsert<'order_items'>[] = []

        for (const item of orderData.items) {
          // Get product snapshot
          const productResult = await this.client
            .from('products')
            .select(`
              *,
              brand:brands(*),
              category:categories(*),
              product_images(*)
            `)
            .eq('id', item.product_id)
            .single()

          if (productResult.error) {
            throw new Error(`Product not found: ${item.product_id}`)
          }

          const productSnapshot = productResult.data

          orderItems.push({
            order_id: orderId,
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price_cents: item.unit_price_cents,
            total_price_cents: item.unit_price_cents * item.quantity,
            discount_cents: 0,
            product_snapshot: productSnapshot
          })
        }

        // Insert order items
        console.log('🔥 ORDER SERVICE: About to insert order items')
        console.log('🔥 ORDER SERVICE: Order ID:', orderId)
        console.log('🔥 ORDER SERVICE: Order items to insert:', JSON.stringify(orderItems, null, 2))
        
        const itemsResult = await this.client
          .from('order_items')
          .insert(orderItems)
          .select(`
            *,
            product:products(
              id,
              name,
              slug,
              brand:brands(name)
            )
          `)

        console.log('🔥 ORDER SERVICE: Items insert result:', JSON.stringify(itemsResult, null, 2))
        
        if (itemsResult.error) {
          console.log('🔥 ORDER SERVICE: Items insert failed with error:', JSON.stringify(itemsResult.error, null, 2))
          return itemsResult
        }

        // Create initial status history
        await this.client
          .from('order_status_history')
          .insert({
            order_id: orderId,
            status: 'pending',
            previous_status: null,
            automatic: true,
            notes: 'Orden creada'
          })

        // Return complete order
        return {
          data: {
            ...orderResult.data,
            order_items: itemsResult.data || []
          },
          error: null
        }
      },
      undefined, // No caching for create operations
      0
    )
  }

  // Get Orders with filters and pagination (optimized with incremental updates)
  async getOrders(
    filters: OrderFilters = {},
    options: QueryOptions = {},
    lastSyncTimestamp?: number
  ): Promise<ServiceResponse<PaginatedResponse<OrderWithItems>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options

    const {
      status,
      payment_status,
      customer_email,
      date_range,
      user_id
    } = filters

    // Generate cache key including lastSyncTimestamp for incremental updates
    const cacheKey = lastSyncTimestamp 
      ? `orders:incremental:${JSON.stringify({ filters, options, lastSyncTimestamp })}`
      : `orders:${JSON.stringify({ filters, options })}`

    return this.executeQuery(
      async () => {
        // Use real orders table instead of materialized view to get all data
        let query = this.client
          .from('orders')
          .select(`
            *,
            order_items(
              *,
              product:products(
                id,
                name,
                slug,
                brand:brands(name),
                product_images(url, alt_text, image_type, display_order)
              )
            )
          `, { count: 'exact' })

        // Apply incremental filter if lastSyncTimestamp provided
        if (lastSyncTimestamp) {
          const syncDate = new Date(lastSyncTimestamp).toISOString()
          query = query.gte('updated_at', syncDate)
          console.log('🔄 Incremental update: loading orders modified after', syncDate)
        }

        // Apply filters
        if (status?.length) {
          query = query.in('status', status)
        }

        if (payment_status?.length) {
          query = query.in('payment_status', payment_status)
        }

        if (customer_email) {
          query = query.ilike('customer_email', `%${customer_email}%`)
        }

        if (date_range) {
          query = query
            .gte('created_at', date_range[0])
            .lte('created_at', date_range[1])
        }

        if (user_id) {
          query = query.eq('user_id', user_id)
        }

        // Apply sorting
        query = query.order(sortBy, { ascending: sortOrder === 'asc' })

        // Apply pagination
        const from = (page - 1) * limit
        query = query.range(from, from + limit - 1)

        const result = await query

        if (result.error) return result

        // Data comes directly from orders table with relations, no transformation needed
        const transformedData = result.data || []

        return {
          data: this.buildPaginatedResponse(
            transformedData,
            result.count,
            page,
            limit
          ),
          error: null
        }
      },
      cacheKey,
      // Use shorter cache for incremental updates, longer for full loads
      lastSyncTimestamp ? 2 * 60 * 1000 : 15 * 60 * 1000 // 2min for incremental, 15min for full
    )
  }

  // Get single order
  async getOrder(
    orderId: string,
    includeHistory = false
  ): Promise<ServiceResponse<OrderWithItems>> {
    const cacheKey = `order:${orderId}:${includeHistory}`

    return this.executeQuery(
      async () => {
        let select = `
          *,
          order_items(
            *,
            product:products(
              id,
              name,
              slug,
              brand:brands(name),
              product_images(url, alt_text, image_type, display_order)
            )
          )
        `

        if (includeHistory) {
          select += `,order_status_history(*)`
        }

        return this.client
          .from('orders')
          .select(select)
          .eq('id', orderId)
          .single()
      },
      cacheKey,
      30 * 60 * 1000 // 30 minutes cache for individual orders (admin optimization)
    )
  }

  // Get order by order number
  async getOrderByNumber(orderNumber: string): Promise<ServiceResponse<OrderWithItems>> {
    const cacheKey = `order_number:${orderNumber}`

    return this.executeQuery(
      async () => {
        return this.client
          .from('orders')
          .select(`
            *,
            order_items(
              *,
              product:products(
                id,
                name,
                slug,
                brand:brands(name),
                product_images(url, alt_text, image_type, display_order)
              )
            )
          `)
          .eq('order_number', orderNumber)
          .single()
      },
      cacheKey,
      45 * 60 * 1000 // 45 minutes cache for order by number (admin optimization)
    )
  }

  // Update order status
  async updateOrderStatus(
    orderId: string,
    newStatus: string,
    notes?: string,
    changedBy?: string
  ): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        // Get current order
        const currentOrderResult = await this.client
          .from('orders')
          .select('status')
          .eq('id', orderId)
          .single()

        if (currentOrderResult.error) return currentOrderResult

        const previousStatus = currentOrderResult.data.status

        // Update order status
        const updateResult = await this.client
          .from('orders')
          .update({ 
            status: newStatus,
            updated_at: new Date().toISOString()
          })
          .eq('id', orderId)

        if (updateResult.error) return updateResult

        // Add to status history
        const historyResult = await this.client
          .from('order_status_history')
          .insert({
            order_id: orderId,
            status: newStatus,
            previous_status: previousStatus,
            notes,
            changed_by: changedBy === 'admin' ? null : changedBy,
            automatic: !changedBy || changedBy === 'admin'
          })

        if (historyResult.error) return historyResult

        // Clear order cache
        this.clearCache(`order:${orderId}`)
        this.clearCache('orders:')
        this.clearCache('order_number:')

        return { data: true, error: null }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Update payment status
  async updatePaymentStatus(
    orderId: string,
    paymentStatus: string,
    paymentData?: any
  ): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const updateData: TablesUpdate<'orders'> = {
          payment_status: paymentStatus,
          updated_at: new Date().toISOString()
        }

        if (paymentData) {
          updateData.payment_data = paymentData
        }

        if (paymentStatus === 'paid') {
          updateData.confirmed_at = new Date().toISOString()
        }

        const result = await this.client
          .from('orders')
          .update(updateData)
          .eq('id', orderId)

        // Clear order cache
        this.clearCache(`order:${orderId}`)
        this.clearCache('orders:')
        this.clearCache('order_number:')

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Cancel order
  async cancelOrder(
    orderId: string,
    reason?: string,
    cancelledBy?: string
  ): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const updateResult = await this.client
          .from('orders')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
            admin_notes: reason,
            updated_at: new Date().toISOString()
          })
          .eq('id', orderId)

        if (updateResult.error) return updateResult

        // Add to status history
        await this.client
          .from('order_status_history')
          .insert({
            order_id: orderId,
            status: 'cancelled',
            notes: reason || 'Orden cancelada',
            changed_by: cancelledBy === 'admin' ? null : cancelledBy,
            automatic: !cancelledBy || cancelledBy === 'admin'
          })

        // Clear order cache
        this.clearCache(`order:${orderId}`)
        this.clearCache('orders:')
        this.clearCache('order_number:')

        return { data: true, error: null }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Get user orders (direct query for user access)
  async getUserOrders(
    userId: string,
    options: QueryOptions = {}
  ): Promise<ServiceResponse<PaginatedResponse<OrderWithItems>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options

    const cacheKey = `user_orders:${userId}:${JSON.stringify({ options })}`

    return this.executeQuery(
      async () => {
        // Query orders table directly (not admin view) for user access
        let query = this.client
          .from('orders')
          .select(`
            *,
            order_items(
              *,
              product:products(
                id,
                name,
                slug,
                brand:brands(name),
                product_images(url, alt_text, image_type, display_order)
              )
            )
          `, { count: 'exact' })
          .eq('user_id', userId)

        // Apply sorting
        query = query.order(sortBy, { ascending: sortOrder === 'asc' })

        // Apply pagination
        const from = (page - 1) * limit
        query = query.range(from, from + limit - 1)

        const result = await query

        if (result.error) return result

        return {
          data: this.buildPaginatedResponse(
            result.data || [],
            result.count,
            page,
            limit
          ),
          error: null
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache for user orders
    )
  }

  // Check if user can access order
  async canAccessOrder(orderId: string, userEmail?: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        if (userEmail) {
          const result = await this.client
            .rpc('can_access_order_by_email', { 
              order_uuid: orderId, 
              email: userEmail 
            })
          return { data: result.data || false, error: result.error }
        } else {
          const result = await this.client
            .rpc('can_access_order', { order_uuid: orderId })
          return { data: result.data || false, error: result.error }
        }
      },
      `order_access:${orderId}:${userEmail || 'user'}`,
      20 * 60 * 1000 // 20 minutes cache for access checks (admin optimization)
    )
  }

  // Clear order cache
  clearOrderCache(orderId?: string): void {
    if (orderId) {
      this.clearCache(`order:${orderId}`)
      this.clearCache('order_number:')
    } else {
      this.clearCache('orders:')
      this.clearCache('order:')
      this.clearCache('order_number:')
    }
  }
}

// Export singleton instance
export const orderService = new OrderService()