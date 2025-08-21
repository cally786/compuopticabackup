// Wompi Payment Confirmation and API Service
// Handles transaction verification, webhooks, and order processing

import { 
  type WompiTransaction, 
  type WompiTransactionStatus, 
  WompiService, 
  WOMPI_CONFIG 
} from './wompi'
import * as CryptoJS from 'crypto-js'

// Transaction verification response
export interface WompiTransactionVerification {
  data: WompiTransaction
  meta: {
    available_checkouts: {
      links: string[]
      widget: boolean
    }
  }
}

// Webhook event structure
export interface WompiWebhookEvent {
  event: 'transaction.updated'
  data: {
    transaction: WompiTransaction
  }
  sent_at: string
  timestamp: number
  signature: {
    properties: string[]
    checksum: string
  }
}

// Order update payload
export interface OrderPaymentUpdate {
  orderId: string
  transactionId: string
  status: WompiTransactionStatus
  reference: string
  amountInCents: number
  paymentMethodType?: string
  paidAt?: string
  errorMessage?: string
}

// Payment confirmation result
export interface PaymentConfirmationResult {
  success: boolean
  orderId?: string
  transactionId: string
  status: WompiTransactionStatus
  message: string
  data?: WompiTransaction
}

export class WompiPaymentService {
  
  /**
   * Verify a transaction by ID using Wompi API
   * @param transactionId Wompi transaction ID
   * @returns Transaction verification data
   */
  static async verifyTransaction(transactionId: string): Promise<WompiTransactionVerification> {
    const apiUrl = WompiService.getApiUrl()
    const endpoint = `${apiUrl}/transactions/${transactionId}`
    
    try {
      console.log('🔍 Verifying transaction:', endpoint)
      
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${WOMPI_CONFIG.PRIVATE_KEY}`,
          'Content-Type': 'application/json'
        },
        mode: 'cors'
      })
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`)
      }
      
      const data: WompiTransactionVerification = await response.json()
      
      // Log in sandbox for debugging
      if (WompiService.isSandbox()) {
        console.log('Transaction verification:', data)
      }
      
      return data
      
    } catch (error) {
      console.error('Error verifying transaction:', error)
      throw new Error(`Error al verificar la transacción: ${error instanceof Error ? error.message : 'Error desconocido'}`)
    }
  }

  /**
   * Verify webhook signature to ensure authenticity using HMAC SHA256
   * @param payload Webhook payload (raw string)
   * @param receivedSignature Signature from webhook headers
   * @param timestamp Timestamp from webhook headers
   * @returns Boolean indicating if signature is valid
   */
  static verifyWebhookSignature(
    payload: string, 
    receivedSignature: string,
    timestamp?: string
  ): boolean {
    try {
      // Basic validation in sandbox environment (but still verify format)
      if (WompiService.isSandbox()) {
        console.log('Webhook signature verification (sandbox):', {
          payloadLength: payload.length,
          signatureFormat: receivedSignature.substring(0, 20) + '...',
          hasTimestamp: !!timestamp
        })
        
        // In sandbox, just verify the signature format is correct
        return receivedSignature && receivedSignature.length > 0
      }
      
      // Production signature verification using HMAC SHA256
      if (!WOMPI_CONFIG.EVENTS_KEY) {
        console.error('❌ WOMPI_EVENTS_KEY not configured for webhook verification')
        return false
      }
      
      // Wompi uses HMAC SHA256: HMAC-SHA256(timestamp + '.' + payload, events_key)
      const message = timestamp ? `${timestamp}.${payload}` : payload
      const expectedSignature = CryptoJS.HmacSHA256(message, WOMPI_CONFIG.EVENTS_KEY).toString()
      
      // Compare signatures using constant-time comparison to prevent timing attacks
      const actualSignature = receivedSignature.replace('sha256=', '')
      const isValid = this.constantTimeStringEquals(expectedSignature, actualSignature)
      
      if (!isValid) {
        console.error('❌ Webhook signature verification failed')
        console.error('Expected signature:', expectedSignature.substring(0, 10) + '...')
        console.error('Received signature:', actualSignature.substring(0, 10) + '...')
      } else {
        console.log('✅ Webhook signature verified successfully')
      }
      
      return isValid
      
    } catch (error) {
      console.error('❌ Webhook signature verification error:', error)
      return false
    }
  }

  /**
   * Constant-time string comparison to prevent timing attacks
   * @param a First string
   * @param b Second string
   * @returns Boolean indicating if strings are equal
   */
  private static constantTimeStringEquals(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false
    }
    
    let result = 0
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }
    
    return result === 0
  }

  /**
   * Process webhook event from Wompi
   * @param event Webhook event data
   * @returns Processing result
   */
  static async processWebhookEvent(event: WompiWebhookEvent): Promise<PaymentConfirmationResult> {
    try {
      const { transaction } = event.data
      
      // Log webhook event in sandbox
      if (WompiService.isSandbox()) {
        console.log('Processing webhook event:', event)
      }
      
      // Verify transaction is legitimate by fetching from API
      const verification = await this.verifyTransaction(transaction.id)
      const verifiedTransaction = verification.data
      
      // Update order in database
      const updateResult = await this.updateOrderPaymentStatus({
        orderId: this.extractOrderIdFromReference(transaction.reference),
        transactionId: transaction.id,
        status: verifiedTransaction.status,
        reference: transaction.reference,
        amountInCents: verifiedTransaction.amount_in_cents,
        paymentMethodType: verifiedTransaction.payment_method_type,
        paidAt: verifiedTransaction.status === 'APPROVED' ? verifiedTransaction.updated_at : undefined,
        errorMessage: verifiedTransaction.status === 'DECLINED' ? 'Pago rechazado por la entidad financiera' : undefined
      })
      
      return {
        success: updateResult.success,
        orderId: updateResult.orderId,
        transactionId: transaction.id,
        status: verifiedTransaction.status,
        message: updateResult.message,
        data: verifiedTransaction
      }
      
    } catch (error) {
      console.error('Error processing webhook event:', error)
      return {
        success: false,
        transactionId: event.data.transaction.id,
        status: 'ERROR',
        message: `Error procesando webhook: ${error instanceof Error ? error.message : 'Error desconocido'}`
      }
    }
  }

  /**
   * Confirm payment after successful transaction
   * @param transactionId Wompi transaction ID
   * @param reference Payment reference
   * @returns Confirmation result
   */
  static async confirmPayment(
    transactionId: string, 
    reference: string
  ): Promise<PaymentConfirmationResult> {
    try {
      // Verify transaction status
      const verification = await this.verifyTransaction(transactionId)
      const transaction = verification.data
      
      if (transaction.status !== 'APPROVED') {
        return {
          success: false,
          transactionId,
          status: transaction.status,
          message: this.getStatusMessage(transaction.status)
        }
      }
      
      // Extract order ID from reference
      const orderId = this.extractOrderIdFromReference(reference)
      
      // Update order status
      const updateResult = await this.updateOrderPaymentStatus({
        orderId,
        transactionId,
        status: transaction.status,
        reference,
        amountInCents: transaction.amount_in_cents,
        paymentMethodType: transaction.payment_method_type,
        paidAt: transaction.updated_at
      })
      
      if (!updateResult.success) {
        throw new Error(updateResult.message)
      }
      
      return {
        success: true,
        orderId,
        transactionId,
        status: transaction.status,
        message: '¡Pago confirmado exitosamente!',
        data: transaction
      }
      
    } catch (error) {
      console.error('Error confirming payment:', error)
      return {
        success: false,
        transactionId,
        status: 'ERROR',
        message: `Error confirmando pago: ${error instanceof Error ? error.message : 'Error desconocido'}`
      }
    }
  }

  /**
   * Update order payment status in database
   * @param update Order payment update data
   * @returns Update result
   */
  static async updateOrderPaymentStatus(update: OrderPaymentUpdate): Promise<{
    success: boolean
    orderId: string
    message: string
  }> {
    try {
      // TODO: Implement actual database update using Supabase MCP
      // This would update the orders table with payment information
      
      // For now, simulate the update
      if (WompiService.isSandbox()) {
        console.log('Updating order payment status:', update)
      }
      
      // Simulate database update - would call MCP to update the order
      // await updateOrderInSupabase(update.orderId, {
      //   payment_status: this.mapWompiStatusToOrderStatus(update.status),
      //   transaction_id: update.transactionId,
      //   payment_method: update.paymentMethodType,
      //   paid_at: update.paidAt,
      //   payment_reference: update.reference,
      //   payment_amount_cents: update.amountInCents,
      //   payment_error: update.errorMessage,
      //   updated_at: new Date().toISOString()
      // })
      
      // Here you would call MCP to update the order
      // await updateOrderInSupabase(update.orderId, orderUpdate)
      
      return {
        success: true,
        orderId: update.orderId,
        message: 'Order payment status updated successfully'
      }
      
    } catch (error) {
      console.error('Error updating order payment status:', error)
      return {
        success: false,
        orderId: update.orderId,
        message: `Error updating order: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

  /**
   * Extract order ID from Wompi payment reference
   * @param reference Payment reference (e.g., "COMP-20250125-143022-A1B2C3")
   * @returns Order ID or reference if can't extract
   */
  static extractOrderIdFromReference(reference: string): string {
    // If reference includes order ID, extract it
    // For now, return the reference as order ID
    // In production, implement proper order ID extraction logic
    return reference
  }

  /**
   * Map Wompi transaction status to internal order status
   * @param wompiStatus Wompi transaction status
   * @returns Internal order payment status
   */
  static mapWompiStatusToOrderStatus(wompiStatus: WompiTransactionStatus): string {
    const statusMap: Record<WompiTransactionStatus, string> = {
      'APPROVED': 'paid',
      'PENDING': 'pending',
      'DECLINED': 'failed',
      'VOIDED': 'cancelled',
      'ERROR': 'failed'
    }
    
    return statusMap[wompiStatus] || 'unknown'
  }

  /**
   * Get human-readable status message
   * @param status Wompi transaction status
   * @returns Status message in Spanish
   */
  static getStatusMessage(status: WompiTransactionStatus): string {
    const messages: Record<WompiTransactionStatus, string> = {
      'APPROVED': 'Pago aprobado exitosamente',
      'PENDING': 'Pago en proceso de verificación',
      'DECLINED': 'Pago rechazado por la entidad financiera',
      'VOIDED': 'Pago cancelado',
      'ERROR': 'Error en el procesamiento del pago'
    }
    
    return messages[status] || `Estado desconocido: ${status}`
  }

  /**
   * Check if transaction is final (no more status changes expected)
   * @param status Transaction status
   * @returns Boolean indicating if status is final
   */
  static isTransactionFinal(status: WompiTransactionStatus): boolean {
    return ['APPROVED', 'DECLINED', 'VOIDED'].includes(status)
  }

  /**
   * Check if transaction was successful
   * @param status Transaction status
   * @returns Boolean indicating if transaction was successful
   */
  static isTransactionSuccessful(status: WompiTransactionStatus): boolean {
    return status === 'APPROVED'
  }

  /**
   * Get payment method display name
   * @param type Payment method type from Wompi
   * @returns Localized payment method name
   */
  static getPaymentMethodDisplayName(type?: string): string {
    if (!type) return 'Método no especificado'
    
    return WompiService.getPaymentMethodName(type)
  }

  /**
   * Format transaction for display
   * @param transaction Wompi transaction
   * @returns Formatted transaction data
   */
  static formatTransactionForDisplay(transaction: WompiTransaction) {
    return {
      id: transaction.id,
      reference: transaction.reference,
      amount: WompiService.formatCurrency(transaction.amount_in_cents),
      status: this.getStatusMessage(transaction.status),
      paymentMethod: this.getPaymentMethodDisplayName(transaction.payment_method_type),
      createdAt: new Date(transaction.created_at).toLocaleString('es-CO'),
      updatedAt: new Date(transaction.updated_at).toLocaleString('es-CO'),
      isFinal: this.isTransactionFinal(transaction.status),
      isSuccessful: this.isTransactionSuccessful(transaction.status)
    }
  }
}

export default WompiPaymentService