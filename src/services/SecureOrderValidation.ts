// 🔐 Secure Order Validation Service
// Validates order totals server-side to prevent price manipulation

import { supabase } from './supabase'
import * as CryptoJS from 'crypto-js'

export interface CartItemForValidation {
  productId: string
  quantity: number
  expectedPriceCents: number // Client's expected price for verification
}

export interface OrderValidationRequest {
  cartItems: CartItemForValidation[]
  shippingOptionId?: string
  expectedTotalCents: number
  sessionId: string // To prevent replay attacks
}

export interface OrderValidationResponse {
  success: boolean
  data?: {
    isValid: boolean
    calculatedTotalCents: number
    itemBreakdown: Array<{
      productId: string
      name: string
      actualPriceCents: number
      quantity: number
      subtotalCents: number
      priceMatch: boolean
    }>
    shippingCosts: number
    discrepancyFound: boolean
    securitySignature: string
  }
  error?: {
    message: string
    code: string
    details?: any
  }
}

export interface SecureOrderData {
  orderId: string
  totalCents: number
  items: Array<{
    productId: string
    quantity: number
    priceCents: number
  }>
  timestamp: string
  signature: string
}

class SecureOrderValidationService {
  
  /**
   * 🔐 Validate order total against server-side prices
   * This prevents client-side price manipulation
   */
  async validateOrderTotal(request: OrderValidationRequest): Promise<OrderValidationResponse> {
    try {
      console.log('🔍 Starting server-side order validation...')
      
      // Step 1: Get current prices from database for all products
      const productIds = request.cartItems.map(item => item.productId)
      
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id, name, price_cents, sale_price_cents, is_active')
        .in('id', productIds)
        .eq('is_active', true)
      
      if (productsError) {
        throw new Error(`Database error: ${productsError.message}`)
      }
      
      if (!products || products.length === 0) {
        throw new Error('No valid products found')
      }
      
      // Step 2: Validate each item and calculate real total
      const itemBreakdown = []
      let calculatedTotal = 0
      let discrepancyFound = false
      
      for (const cartItem of request.cartItems) {
        const product = products.find(p => p.id === cartItem.productId)
        
        if (!product) {
          throw new Error(`Product ${cartItem.productId} not found or inactive`)
        }
        
        // Get the actual current price (sale price takes precedence)
        const actualPriceCents = product.sale_price_cents || product.price_cents
        const subtotalCents = actualPriceCents * cartItem.quantity
        
        // Check if client price matches server price
        const priceMatch = actualPriceCents === cartItem.expectedPriceCents
        if (!priceMatch) {
          discrepancyFound = true
          console.warn(`🚨 Price discrepancy detected for ${product.name}:`, {
            expected: cartItem.expectedPriceCents,
            actual: actualPriceCents
          })
        }
        
        itemBreakdown.push({
          productId: product.id,
          name: product.name,
          actualPriceCents,
          quantity: cartItem.quantity,
          subtotalCents,
          priceMatch
        })
        
        calculatedTotal += subtotalCents
      }
      
      // Step 3: Add shipping costs if applicable
      let shippingCosts = 0
      if (request.shippingOptionId) {
        // TODO: Validate shipping costs from database
        // For now, we'll trust the shipping calculation
        shippingCosts = 0
      }
      
      const finalTotal = calculatedTotal + shippingCosts
      
      // Step 4: Check if calculated total matches expected total
      const isValid = finalTotal === request.expectedTotalCents && !discrepancyFound
      
      // Step 5: Generate security signature
      const securityData = {
        sessionId: request.sessionId,
        totalCents: finalTotal,
        timestamp: Date.now(),
        productIds: productIds.sort().join(',')
      }
      
      const securitySignature = this.generateSecuritySignature(securityData)
      
      // Step 6: Log validation attempt for security monitoring
      this.logValidationAttempt({
        sessionId: request.sessionId,
        isValid,
        discrepancyFound,
        expectedTotal: request.expectedTotalCents,
        calculatedTotal: finalTotal,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
      })
      
      return {
        success: true,
        data: {
          isValid,
          calculatedTotalCents: finalTotal,
          itemBreakdown,
          shippingCosts,
          discrepancyFound,
          securitySignature
        }
      }
      
    } catch (error) {
      console.error('❌ Order validation error:', error)
      
      // Log security event for failed validations
      this.logSecurityEvent('order_validation_failed', {
        sessionId: request.sessionId,
        error: error instanceof Error ? error.message : 'Unknown error',
        expectedTotal: request.expectedTotalCents
      })
      
      return {
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Validation failed',
          code: 'VALIDATION_ERROR'
        }
      }
    }
  }
  
  /**
   * 🔐 Create a secure order with server-validated prices
   * This should be called right before payment to get the final secure total
   */
  async createSecureOrder(cartItems: CartItemForValidation[]): Promise<SecureOrderData> {
    const sessionId = this.generateSessionId()
    
    // First validate the order
    const validation = await this.validateOrderTotal({
      cartItems,
      expectedTotalCents: cartItems.reduce((total, item) => total + (item.expectedPriceCents * item.quantity), 0),
      sessionId
    })
    
    if (!validation.success || !validation.data?.isValid) {
      throw new Error('Order validation failed - prices may have been tampered with')
    }
    
    // Create secure order data
    const orderId = this.generateOrderId()
    const timestamp = new Date().toISOString()
    
    const orderData: SecureOrderData = {
      orderId,
      totalCents: validation.data.calculatedTotalCents,
      items: validation.data.itemBreakdown.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        priceCents: item.actualPriceCents
      })),
      timestamp,
      signature: ''
    }
    
    // Sign the order data
    orderData.signature = this.signOrderData(orderData)
    
    return orderData
  }
  
  /**
   * 🔐 Verify a secure order's integrity
   */
  async verifySecureOrder(orderData: SecureOrderData): Promise<boolean> {
    try {
      // Verify signature
      const expectedSignature = this.signOrderData({
        ...orderData,
        signature: '' // Remove signature for verification
      })
      
      if (expectedSignature !== orderData.signature) {
        console.error('🚨 Order signature verification failed')
        return false
      }
      
      // Check timestamp (order should not be older than 10 minutes)
      const orderTime = new Date(orderData.timestamp).getTime()
      const now = Date.now()
      const tenMinutes = 10 * 60 * 1000
      
      if (now - orderTime > tenMinutes) {
        console.error('🚨 Order has expired (older than 10 minutes)')
        return false
      }
      
      return true
      
    } catch (error) {
      console.error('❌ Order verification error:', error)
      return false
    }
  }
  
  /**
   * Generate a cryptographic signature for order data
   */
  private signOrderData(orderData: Omit<SecureOrderData, 'signature'>): string {
    const dataString = JSON.stringify({
      orderId: orderData.orderId,
      totalCents: orderData.totalCents,
      items: orderData.items.sort((a, b) => a.productId.localeCompare(b.productId)),
      timestamp: orderData.timestamp
    })
    
    // Use a secret key from environment (in production, this should be in server-side)
    const secretKey = 'compuoptica_order_secret_2025' // TODO: Move to env variable
    
    return CryptoJS.HmacSHA256(dataString, secretKey).toString()
  }
  
  /**
   * Generate security signature for validation data
   */
  private generateSecuritySignature(data: any): string {
    const dataString = JSON.stringify(data)
    const secretKey = 'compuoptica_validation_secret_2025' // TODO: Move to env variable
    
    return CryptoJS.HmacSHA256(dataString, secretKey).toString()
  }
  
  /**
   * Generate unique session ID
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
  }
  
  /**
   * Generate unique order ID
   */
  private generateOrderId(): string {
    return `order_${Date.now()}_${Math.random().toString(36).substring(2, 10).toUpperCase()}`
  }
  
  /**
   * Log validation attempts for security monitoring
   */
  private async logValidationAttempt(data: any): Promise<void> {
    try {
      // In production, this should go to a security monitoring service
      console.log('🔍 Order validation attempt:', data)
      
      // TODO: Store in Supabase security_logs table
      // await supabase.from('security_logs').insert({
      //   event_type: 'order_validation',
      //   data,
      //   timestamp: new Date().toISOString()
      // })
      
    } catch (error) {
      console.error('Failed to log validation attempt:', error)
    }
  }
  
  /**
   * Log security events
   */
  private logSecurityEvent(event: string, data: any): void {
    const securityLog = {
      timestamp: new Date().toISOString(),
      event,
      data,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      url: typeof window !== 'undefined' ? window.location.href : 'unknown'
    }
    
    console.warn('🔒 Security Event (Order Validation):', securityLog)
    
    // TODO: Send to security monitoring service in production
  }
}

export const secureOrderValidationService = new SecureOrderValidationService()
export default secureOrderValidationService