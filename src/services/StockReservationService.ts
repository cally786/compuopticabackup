import { supabase } from './supabase'
import type { ServiceResponse } from './supabase'

export interface StockReservation {
  id: string
  product_id: string
  quantity: number
  session_id: string
  user_id?: string
  status: 'active' | 'committed' | 'expired'
  expires_at: string
  created_at: string
  updated_at: string
}

export interface ReservationResponse {
  success: boolean
  message: string
  reservation_id: string | null
}

export class StockReservationService {
  private client = supabase
  
  /**
   * Simple checkout stock validation (Amazon pattern)
   * Only validates, does NOT reserve
   */
  async validateCheckoutStock(cartItems: Array<{productId: string, quantity: number}>): Promise<ServiceResponse<boolean>> {
    try {
      for (const item of cartItems) {
        const stockResult = await this.getAvailableStock(item.productId)
        
        if (!stockResult.success) {
          return {
            success: false,
            error: {
              message: 'Error verificando stock disponible',
              code: 'STOCK_CHECK_ERROR'
            }
          }
        }
        
        if (stockResult.data < item.quantity) {
          return {
            success: false,
            error: {
              message: `Stock insuficiente. Disponible: ${stockResult.data}, solicitado: ${item.quantity}`,
              code: 'INSUFFICIENT_STOCK'
            }
          }
        }
      }
      
      return {
        success: true,
        data: true
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error validando stock',
          code: 'STOCK_VALIDATION_ERROR'
        }
      }
    }
  }

  /**
   * Detailed checkout stock validation with product information
   * Returns list of unavailable products with details
   */
  async validateCheckoutStockDetailed(cartItems: Array<{productId: string, quantity: number}>): Promise<ServiceResponse<{
    allAvailable: boolean,
    unavailableProducts: Array<{
      productId: string,
      productName: string,
      requested: number,
      available: number
    }>
  }>> {
    try {
      const unavailableProducts: Array<{
        productId: string,
        productName: string,
        requested: number,
        available: number
      }> = []

      for (const item of cartItems) {
        const stockResult = await this.getAvailableStock(item.productId)
        
        if (!stockResult.success) {
          // Get product name for error display
          const productResult = await this.client
            .from('products')
            .select('name')
            .eq('id', item.productId)
            .single()
          
          unavailableProducts.push({
            productId: item.productId,
            productName: productResult.data?.name || 'Producto desconocido',
            requested: item.quantity,
            available: 0
          })
          continue
        }
        
        if (stockResult.data < item.quantity) {
          // Get product name for error display
          const productResult = await this.client
            .from('products')
            .select('name')
            .eq('id', item.productId)
            .single()
          
          unavailableProducts.push({
            productId: item.productId,
            productName: productResult.data?.name || 'Producto desconocido',
            requested: item.quantity,
            available: stockResult.data
          })
        }
      }
      
      return {
        success: true,
        data: {
          allAvailable: unavailableProducts.length === 0,
          unavailableProducts
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error validando stock detallado',
          code: 'DETAILED_STOCK_VALIDATION_ERROR'
        }
      }
    }
  }

  /**
   * Reserve stock ONLY during payment (5 minutes)
   * Called just before payment processing
   */
  async reserveStockForPayment(cartItems: Array<{productId: string, quantity: number}>): Promise<ServiceResponse<string[]>> {
    try {
      console.log('Reserving stock for payment (5 minutes)')
      const reservationIds: string[] = []
      
      for (const item of cartItems) {
        const result = await this.reserveStock(
          item.productId,
          item.quantity,
          5 // 5 minutes only
        )
        
        if (result.success && result.data?.success) {
          reservationIds.push(result.data.reservation_id!)
        } else {
          // If any reservation fails, rollback all previous ones
          for (const reservationId of reservationIds) {
            await this.releaseReservation(reservationId)
          }
          return {
            success: false,
            error: {
              message: result.data?.message || 'Error reservando stock para pago',
              code: 'PAYMENT_RESERVATION_ERROR'
            }
          }
        }
      }
      
      return {
        success: true,
        data: reservationIds
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error reservando stock para pago',
          code: 'PAYMENT_RESERVATION_ERROR'
        }
      }
    }
  }

  /**
   * Commit reservations after successful payment
   */
  async commitPaymentReservations(reservationIds: string[]): Promise<ServiceResponse<boolean>> {
    try {
      console.log(`📝 Committing ${reservationIds.length} payment reservations...`)
      
      for (const reservationId of reservationIds) {
        console.log(`📝 Committing reservation: ${reservationId}`)
        const result = await this.commitReservation(reservationId)
        if (!result.success) {
          console.error(`❌ Failed to commit reservation ${reservationId}:`, result.error)
          throw new Error(result.error?.message || 'Failed to commit reservation')
        }
        console.log(`✅ Successfully committed reservation: ${reservationId}`)
      }
      
      console.log(`✅ All ${reservationIds.length} payment reservations committed successfully`)
      return {
        success: true,
        data: true
      }
    } catch (error: any) {
      console.error('❌ Error in commitPaymentReservations:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error confirmando reservas',
          code: 'COMMIT_RESERVATIONS_ERROR'
        }
      }
    }
  }

  /**
   * Release reservations if payment fails
   */
  async releasePaymentReservations(reservationIds: string[]): Promise<ServiceResponse<boolean>> {
    try {
      console.log(`📝 Releasing ${reservationIds.length} payment reservations...`)
      
      for (const reservationId of reservationIds) {
        const result = await this.releaseReservation(reservationId)
        if (!result.success) {
          console.error(`Failed to release reservation ${reservationId}:`, result.error)
        }
      }
      
      // Notify frontend that stock has been restored
      console.log('🔄 Stock restored from payment reservations - notifying listeners')
      this.notifyStockChange()
      
      return {
        success: true,
        data: true
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error liberando reservas',
          code: 'RELEASE_RESERVATIONS_ERROR'
        }
      }
    }
  }
  private sessionId: string
  private listeners: Set<() => void> = new Set()

  constructor() {
    // Generar o recuperar ID de sesión único
    this.sessionId = this.getOrCreateSessionId()
  }

  // Subscribe to stock changes
  onStockChange(callback: () => void) {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  // Notify all listeners of stock changes
  private notifyStockChange() {
    console.log(`🔔 Notifying ${this.listeners.size} stock change listeners`)
    this.listeners.forEach(callback => {
      try {
        callback()
      } catch (error) {
        console.error('Error in stock change listener:', error)
      }
    })
  }

  /**
   * Subscribe to stock changes
   */
  onStockChange(callback: () => void): () => void {
    this.listeners.add(callback)
    console.log(`🔔 Added stock change listener. Total listeners: ${this.listeners.size}`)
    
    // Return unsubscribe function
    return () => {
      this.listeners.delete(callback)
      console.log(`🔔 Removed stock change listener. Total listeners: ${this.listeners.size}`)
    }
  }

  private getOrCreateSessionId(): string {
    let sessionId = sessionStorage.getItem('compuoptica_session_id')
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      sessionStorage.setItem('compuoptica_session_id', sessionId)
    }
    return sessionId
  }

  /**
   * Verificar stock disponible para un producto
   */
  async getAvailableStock(productId: string): Promise<ServiceResponse<number>> {
    try {
      const { data, error } = await supabase
        .rpc('get_available_stock', { product_uuid: productId })

      if (error) throw error

      return {
        success: true,
        data: data || 0
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al verificar stock disponible',
          code: 'GET_AVAILABLE_STOCK_ERROR'
        }
      }
    }
  }

  /**
   * Reservar stock para el checkout (reduce stock real)
   */
  async reserveStock(
    productId: string, 
    quantity: number, 
    expirationMinutes: number = 5  // 5 minutes to reduce lock time
  ): Promise<ServiceResponse<ReservationResponse>> {
    try {
      console.log(`Reserving ${quantity} units of product ${productId} for ${expirationMinutes} minutes`)
      
      // Pre-validation 1: Check if there's already an active reservation for this product using RPC
      const { data: hasActiveReservation, error: reservationError } = await supabase
        .rpc('check_active_reservation', {
          user_session_id: this.sessionId,
          product_uuid: productId
        })

      if (reservationError) {
        console.warn('Could not check for existing reservations:', reservationError)
        // Continue anyway - the database constraint will catch duplicates
      } else if (hasActiveReservation) {
        return {
          success: false,
          error: {
            message: 'Ya tienes una reserva activa para este producto',
            code: 'DUPLICATE_RESERVATION'
          }
        }
      }
      
      // Pre-validation 2: Check available stock before attempting reservation
      const stockCheck = await this.getAvailableStock(productId)
      if (!stockCheck.success) {
        return {
          success: false,
          error: {
            message: 'No se pudo verificar el stock disponible',
            code: 'STOCK_CHECK_FAILED'
          }
        }
      }
      
      if (stockCheck.data < quantity) {
        return {
          success: false,
          error: {
            message: `Stock insuficiente. Disponible: ${stockCheck.data}, solicitado: ${quantity}`,
            code: 'INSUFFICIENT_STOCK'
          }
        }
      }
      
      const { data, error } = await supabase
        .rpc('reserve_stock_real', {
          product_uuid: productId,
          reserve_quantity: quantity,
          user_session_id: this.sessionId,
          expiration_minutes: expirationMinutes
        })

      if (error) throw error

      const result = data[0]
      console.log('Reservation result:', result)

      // Notify that stock has changed (reduced)
      if (result.success) {
        this.notifyStockChange()
      }

      return {
        success: true,
        data: result
      }
    } catch (error: any) {
      console.error('Error reserving stock:', error)
      
      // Better error handling for user experience
      let userMessage = 'Error al reservar stock'
      let errorCode = 'RESERVE_STOCK_ERROR'
      
      if (error.message?.includes('Stock insuficiente')) {
        userMessage = 'Stock insuficiente para completar la reserva'
        errorCode = 'INSUFFICIENT_STOCK'
      } else if (error.message?.includes('Producto no encontrado')) {
        userMessage = 'Producto no disponible'
        errorCode = 'PRODUCT_NOT_FOUND'
      } else if (error.code === '23505' || error.message?.includes('stock_reservations_active_unique')) {
        userMessage = 'Ya tienes una reserva activa para este producto'
        errorCode = 'DUPLICATE_RESERVATION'
      }
      
      return {
        success: false,
        error: {
          message: userMessage,
          code: errorCode,
          originalError: error.message
        }
      }
    }
  }

  /**
   * Liberar una reserva específica
   */
  async releaseReservation(reservationId: string): Promise<ServiceResponse<boolean>> {
    try {
      console.log(`🔓 Attempting to release reservation: ${reservationId}`)
      
      const { data, error } = await supabase
        .rpc('release_reservation', { reservation_uuid: reservationId })
      
      console.log(`🔍 RPC response - data:`, data, `error:`, error)
      
      if (error) {
        console.error(`❌ RPC error releasing reservation ${reservationId}:`, error)
        throw error
      }
      
      console.log(`✅ Successfully called release_reservation for ${reservationId}, result:`, data)

      return {
        success: true,
        data: data
      }
    } catch (error: any) {
      console.error(`❌ Exception in releaseReservation for ${reservationId}:`, error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al liberar reserva',
          code: 'RELEASE_RESERVATION_ERROR'
        }
      }
    }
  }

  /**
   * Confirmar una reserva (convertir a venta real)
   */
  async commitReservation(reservationId: string): Promise<ServiceResponse<boolean>> {
    try {
      console.error('🔥 COMMITTING INDIVIDUAL RESERVATION:', reservationId)
      const { data, error } = await supabase
        .rpc('commit_reservation', { reservation_uuid: reservationId })

      console.error('🔥 COMMIT RESERVATION RPC RESULT:', { data, error })

      if (error) throw error

      return {
        success: true,
        data: data
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al confirmar reserva',
          code: 'COMMIT_RESERVATION_ERROR'
        }
      }
    }
  }

  /**
   * Liberar todas las reservas activas de la sesión actual (restaura stock real)
   * IMPORTANTE: Solo libera reservas que NO estén siendo procesadas para pago
   */
  async releaseAllSessionReservations(): Promise<ServiceResponse<number>> {
    try {
      console.log(`Checking for releasable reservations for session: ${this.sessionId}`)
      
      // Check if there are payment reservations being processed
      const paymentReservationsJson = sessionStorage.getItem('payment_reservations')
      if (paymentReservationsJson) {
        console.log('⚠️ Payment reservations in progress - skipping session cleanup to avoid conflicts')
        return {
          success: true,
          data: 0
        }
      }
      
      // Check for confirmed reservations to help with debugging
      const { data: confirmedReservations } = await supabase
        .from('stock_reservations')
        .select('id, status')
        .eq('session_id', this.sessionId)
        .eq('status', 'confirmed')
      
      if (confirmedReservations && confirmedReservations.length > 0) {
        console.log(`✅ Found ${confirmedReservations.length} confirmed reservations - these will NOT be released`)
      }
      
      // First check if there are any active reservations to release
      const activeReservations = await this.getSessionReservations()
      if (!activeReservations.success || activeReservations.data.length === 0) {
        console.log('No active reservations found for session, skipping release operation')
        return {
          success: true,
          data: 0
        }
      }
      
      console.log(`Found ${activeReservations.data.length} active reservations to release`)
      console.log('Active reservations to release:', activeReservations.data.map(r => `${r.id} (${r.status})`))
      
      // Increased timeout to 10 seconds for database optimization
      const { data, error } = await Promise.race([
        supabase.rpc('release_all_session_stock', {
          user_session_id: this.sessionId
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Stock release timeout after 10 seconds')), 10000)
        )
      ]) as any

      if (error) {
        console.error('Error releasing session stock:', error)
        throw error
      }

      const result = data[0]
      
      // Handle the case where the function returns an error result
      if (!result.success) {
        throw new Error(result.message || 'Database function returned error')
      }
      
      console.log(`Successfully released ${result.released_count} reservations and restored stock`)

      // Notify listeners that stock has changed (increased)
      if (result.released_count > 0) {
        this.notifyStockChange()
      }

      return {
        success: true,
        data: result.released_count
      }
    } catch (error: any) {
      console.error('Error in releaseAllSessionReservations:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al liberar reservas de sesión',
          code: 'RELEASE_SESSION_RESERVATIONS_ERROR'
        }
      }
    }
  }

  /**
   * Obtener reservas activas de la sesión actual
   */
  async getSessionReservations(): Promise<ServiceResponse<StockReservation[]>> {
    try {
      const { data, error } = await supabase
        .from('stock_reservations')
        .select('*')
        .eq('session_id', this.sessionId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      if (error) throw error

      return {
        success: true,
        data: data || []
      }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al obtener reservas de sesión',
          code: 'GET_SESSION_RESERVATIONS_ERROR'
        }
      }
    }
  }

  /**
   * Limpiar reservas expiradas (llamada manual)
   */
  async cleanupExpiredReservations(): Promise<ServiceResponse<void>> {
    try {
      // First, check how many expired reservations exist
      const { data: expiredCount } = await supabase
        .from('stock_reservations')
        .select('id', { count: 'exact' })
        .eq('status', 'active')
        .lt('expires_at', new Date().toISOString())

      const hadExpiredReservations = (expiredCount?.length || 0) > 0

      // Clean up expired reservations
      const { error } = await supabase
        .rpc('cleanup_expired_reservations')

      if (error) throw error

      // Notify listeners that stock has changed (increased) if we cleaned up any reservations
      if (hadExpiredReservations) {
        console.log('🔄 Stock restored from expired reservations - notifying listeners')
        this.notifyStockChange()
      }

      return { success: true, data: undefined }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al limpiar reservas expiradas',
          code: 'CLEANUP_EXPIRED_RESERVATIONS_ERROR'
        }
      }
    }
  }

  /**
   * Obtener ID de sesión actual
   */
  getSessionId(): string {
    return this.sessionId
  }

  /**
   * Debug: Forzar liberación de reservas por session_id específico (para testing)
   */
  async forceReleaseSessionReservations(sessionId: string): Promise<ServiceResponse<number>> {
    try {
      console.log(`Force releasing reservations for session: ${sessionId}`)
      
      const { data: reservations, error: fetchError } = await supabase
        .from('stock_reservations')
        .select('id, product_id, quantity')
        .eq('session_id', sessionId)
        .eq('status', 'active')

      if (fetchError) throw fetchError

      if (!reservations || reservations.length === 0) {
        console.log('No active reservations found for specified session')
        return { success: true, data: 0 }
      }

      const { error: updateError } = await supabase
        .from('stock_reservations')
        .update({ 
          status: 'expired',
          updated_at: new Date().toISOString()
        })
        .eq('session_id', sessionId)
        .eq('status', 'active')

      if (updateError) throw updateError

      console.log(`Force released ${reservations.length} reservations`)
      return { success: true, data: reservations.length }
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Error al forzar liberación de reservas',
          code: 'FORCE_RELEASE_ERROR'
        }
      }
    }
  }
}

export const stockReservationService = new StockReservationService()