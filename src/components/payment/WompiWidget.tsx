import React, { useEffect, useRef, useState, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import { CreditCardIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import WompiService, { 
  type WompiWidgetConfig, 
  type WompiTransactionStatus, 
  type WompiCustomer, 
  type WompiAddress,
  WOMPI_CONFIG 
} from '../../services/wompi'
import { stockReservationService } from '../../services/StockReservationService'
import { useCartStore } from '../../stores/cartStore'

// Global Wompi interface for TypeScript
declare global {
  interface Window {
    WidgetCheckout?: any
  }
}

// Wompi callback types
interface WompiCallback {
  (data: WompiCallbackData): void
}

interface WompiCallbackData {
  transaction: {
    id: string
    status: WompiTransactionStatus
    reference: string
    amount_in_cents: number
    currency: 'COP'
    payment_method_type?: string
  }
  error?: string
}

// Component props
interface WompiWidgetProps {
  amountInCents: number
  customerEmail?: string
  customerData?: WompiCustomer
  shippingAddress?: WompiAddress
  onSuccess: (data: WompiCallbackData) => void
  onError: (error: string) => void
  onPending?: (data: WompiCallbackData) => void
  disabled?: boolean
  className?: string
}

export const WompiWidget: React.FC<WompiWidgetProps> = ({
  amountInCents,
  customerEmail,
  customerData,
  shippingAddress,
  onSuccess,
  onError,
  onPending,
  disabled = false,
  className = ''
}) => {
  // Refs and state
  const widgetContainerRef = useRef<HTMLDivElement>(null)
  const scriptLoadedRef = useRef(false)
  const [isLoading, setIsLoading] = useState(false)
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const [widgetConfig, setWidgetConfig] = useState<WompiWidgetConfig | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Validate amount
  const isValidAmount = WompiService.validatePaymentAmount(amountInCents)

  // Generate widget configuration
  useEffect(() => {
    if (!isValidAmount) {
      setError(`Monto inválido. Debe estar entre ${WompiService.formatCurrency(100000)} y ${WompiService.formatCurrency(2000000000)}`)
      return
    }

    try {
      // Validate secure environment for production
      WompiService.validateSecureEnvironment()
      
      // Validate transaction data
      WompiService.validateTransactionData({
        amountInCents,
        customerEmail,
        reference: WompiService.generateReference()
      })
      
      // Check rate limiting
      const rateLimitId = customerEmail || 'anonymous'
      if (!WompiService.checkRateLimit(rateLimitId)) {
        throw new Error('Demasiadas solicitudes. Intenta nuevamente en unos minutos.')
      }
      
      const config = WompiService.createWidgetConfig({
        amountInCents,
        customerEmail,
        customerData,
        shippingAddress
      })
      
      // Debug: Check configuration (without exposing sensitive data)
      if (WompiService.isSandbox()) {
        console.log('Wompi Config Generated:', {
          reference: config.reference,
          amount: config.amountInCents,
          hasPublicKey: !!config.publicKey,
          hasSignature: !!config.signature
        })
      }
      
      setWidgetConfig(config)
      setError(null)
      
      // Log successful configuration
      WompiService.logSecurityEvent('payment_widget_configured', {
        amountInCents,
        hasCustomerEmail: !!customerEmail,
        reference: config.reference
      })
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al configurar el widget de pago'
      console.error('Widget config error:', err)
      setError(errorMessage)
      onError(errorMessage)
      
      // Log security event for configuration errors
      WompiService.logSecurityEvent('payment_widget_config_error', {
        error: errorMessage,
        amountInCents
      })
    }
  }, [amountInCents, customerEmail, customerData, shippingAddress, isValidAmount, onError])

  // Load Wompi script dynamically
  const loadWompiScript = useCallback(() => {
    if (scriptLoadedRef.current || document.querySelector('script[src*="wompi"]')) {
      console.log('Wompi script already loaded')
      setScriptLoaded(true)
      return Promise.resolve()
    }

    console.log('Loading Wompi script from:', WOMPI_CONFIG.WIDGET_URL)
    
    return new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = WOMPI_CONFIG.WIDGET_URL
      script.async = true
      script.defer = true
      
      script.onload = () => {
        console.log('Wompi script loaded successfully')
        console.log('Window.WidgetCheckout available:', !!window.WidgetCheckout)
        scriptLoadedRef.current = true
        setScriptLoaded(true)
        resolve()
      }
      
      script.onerror = (e) => {
        console.error('Failed to load Wompi script:', e)
        const errorMsg = 'Error al cargar el sistema de pagos'
        setError(errorMsg)
        reject(new Error(errorMsg))
      }
      
      document.head.appendChild(script)
    })
  }, [])

  // Release payment reservations helper function
  const releasePaymentReservations = useCallback(async () => {
    try {
      const reservationsData = sessionStorage.getItem('payment_reservations')
      if (!reservationsData) {
        console.log('⚠️ No payment reservations found to release')
        return
      }

      const reservationIds = JSON.parse(reservationsData)
      console.log('🔓 Releasing payment reservations:', reservationIds)

      for (const reservationId of reservationIds) {
        const result = await stockReservationService.releaseReservation(reservationId)
        if (result.success) {
          console.log(`✅ Released reservation ${reservationId}`)
        } else {
          console.error(`❌ Failed to release reservation ${reservationId}:`, result.error)
        }
      }

      // Clear the reservations from session storage
      sessionStorage.removeItem('payment_reservations')
      console.log('🧹 Cleared payment reservations from session storage')
    } catch (error) {
      console.error('❌ Error releasing payment reservations:', error)
    }
  }, [])

  // Handle payment callback
  const handlePaymentCallback = useCallback(async (data: WompiCallbackData) => {
    console.log('🔍 handlePaymentCallback called with data:', data)
    setIsLoading(false)
    
    if (data.error) {
      console.log('❌ Payment callback has error:', data.error)
      // Release stock reservations when there's a callback error
      await releasePaymentReservations()
      toast.error(`Error en el pago: ${data.error}`)
      onError(data.error)
      return
    }

    const { transaction } = data
    console.log('💳 Processing transaction:', transaction)
    
    // Log transaction for debugging in sandbox
    if (WompiService.isSandbox()) {
      console.log('Wompi Transaction:', transaction)
    }
    
    if (!transaction) {
      console.log('❌ No transaction in callback data')
      // Release stock reservations when no transaction received
      await releasePaymentReservations()
      onError('No se recibió información de la transacción')
      return
    }

    switch (transaction.status) {
      case 'APPROVED':
        toast.success('¡Pago aprobado exitosamente!')
        onSuccess(data)
        break
        
      case 'PENDING':
        toast.loading('Pago en proceso de verificación...')
        onPending?.(data)
        break
        
      case 'DECLINED':
        // Release stock reservations when payment is declined
        await releasePaymentReservations()
        toast.error('Pago rechazado. Intenta con otro método de pago.')
        onError('Pago rechazado por la entidad financiera')
        break
        
      case 'VOIDED':
        // Release stock reservations when payment is voided
        await releasePaymentReservations()
        toast.error('Pago cancelado.')
        onError('Pago cancelado por el usuario')
        break
        
      case 'ERROR':
        // Release stock reservations when payment has error
        await releasePaymentReservations()
        toast.error('Error en el procesamiento del pago.')
        onError('Error técnico en el procesamiento')
        break
        
      default:
        // Release stock reservations for unknown states (safety measure)
        await releasePaymentReservations()
        toast.error('Estado de pago desconocido.')
        onError(`Estado desconocido: ${transaction.status}`)
    }
  }, [onSuccess, onError, onPending])

  // Initialize Wompi widget instance
  const initializeWidget = useCallback(() => {
    if (!scriptLoaded || !widgetConfig || !window.WidgetCheckout) {
      return
    }

    try {
      console.log('Initializing Wompi widget with config:', widgetConfig)
      
      // Configuration according to official docs
      const checkoutConfig = {
        currency: 'COP',
        amountInCents: widgetConfig.amountInCents,
        reference: widgetConfig.reference,
        publicKey: widgetConfig.publicKey,
        signature: {
          integrity: widgetConfig.signature
        },
        customerData: {
          email: widgetConfig.customerEmail,
          fullName: widgetConfig.customerData?.full_name,
          phoneNumber: widgetConfig.customerData?.phone_number,
          phoneNumberPrefix: '+57',
          legalId: widgetConfig.customerData?.legal_id,
          legalIdType: widgetConfig.customerData?.legal_id_type
        }
      }
      
      console.log('Final Wompi checkout config:', checkoutConfig)
      console.log('Testing minimal config first')
      
      const checkout = new window.WidgetCheckout(checkoutConfig)
      
      // Store checkout instance for later use
      widgetContainerRef.current = checkout
      console.log('✅ Widget stored successfully, button should be enabled now')
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al inicializar el widget'
      console.error('Widget initialization error:', err)
      setError(errorMessage)
      onError(errorMessage)
    }
  }, [scriptLoaded, widgetConfig, onError])

  // Initialize widget when ready
  useEffect(() => {
    initializeWidget()
  }, [initializeWidget])

  // Load script on mount
  useEffect(() => {
    loadWompiScript().catch((err) => {
      console.error('Failed to load Wompi script:', err)
    })
  }, [loadWompiScript])

  // Handle pay button click
  const handlePayClick = useCallback(async () => {
    if (disabled || !isValidAmount || error || !widgetContainerRef.current) {
      return
    }
    
    // 🔐 Final security validation before payment
    try {
      WompiService.validateTransactionData({
        amountInCents,
        customerEmail,
        reference: widgetConfig?.reference || 'unknown'
      })
      
      // Check rate limiting one more time
      const rateLimitId = customerEmail || 'anonymous'
      if (!WompiService.checkRateLimit(rateLimitId)) {
        onError('Demasiadas solicitudes. Espera un momento e intenta nuevamente.')
        return
      }
      
      // Log payment attempt
      WompiService.logSecurityEvent('payment_attempt', {
        amountInCents,
        hasCustomerEmail: !!customerEmail,
        reference: widgetConfig?.reference
      })
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error de validación de seguridad'
      console.error('Security validation failed:', err)
      onError(errorMessage)
      return
    }
    
    const { items } = useCartStore.getState()
    setIsLoading(true)
    
    try {
      // STEP 1: Reserve stock for 5 minutes during payment (Amazon pattern)
      // Note: Stock verification already done in PaymentSection, this is the final reservation
      console.log('Reserving stock for payment (5 minutes)...')
      const cartItems = items.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      }))
      
      const reservationResult = await stockReservationService.reserveStockForPayment(cartItems)
      
      if (!reservationResult.success) {
        setIsLoading(false)
        onError(reservationResult.error?.message || 'Stock no disponible para el pago')
        return
      }
      
      // Store reservation IDs for later commit/release
      sessionStorage.setItem('payment_reservations', JSON.stringify(reservationResult.data))
      console.log('Stock reserved for payment:', reservationResult.data)
      
      // STEP 2: Open Wompi widget
      widgetContainerRef.current.open((result: any) => {
        console.log('🔍 Wompi widget result:', result)
        console.log('🔍 Result type:', typeof result)
        console.log('🔍 Has transaction:', !!result.transaction)
        console.log('🔍 Has error:', !!result.error)
        console.log('🔍 Transaction details:', result.transaction)
        console.log('🔍 Error details:', result.error)
        
        handlePaymentCallback({
          transaction: result.transaction,
          error: result.error
        })
      })
    } catch (err) {
      console.error('Error in payment process:', err)
      setIsLoading(false)
      
      // Release any stock reservations on error
      try {
        const reservationsJson = sessionStorage.getItem('payment_reservations')
        if (reservationsJson) {
          const reservationIds: string[] = JSON.parse(reservationsJson)
          const stockService = await import('../../services/StockReservationService')
          await stockService.stockReservationService.releasePaymentReservations(reservationIds)
          sessionStorage.removeItem('payment_reservations')
          console.log('✅ Payment reservations released after widget error')
        }
        
        // Also cleanup any other expired reservations
        const stockService = await import('../../services/StockReservationService')
        await stockService.stockReservationService.cleanupExpiredReservations()
        console.log('🧹 Cleaned up expired reservations after widget error')
      } catch (releaseError) {
        console.error('Failed to release payment reservations after widget error:', releaseError)
      }
      
      onError('Error al procesar el pago')
    }
  }, [disabled, isValidAmount, error, handlePaymentCallback, onError])

  // Cleanup effect to release stock reservations on component unmount or page navigation
  useEffect(() => {
    const handleBeforeUnload = async () => {
      // Short delay to allow any ongoing commit operations to complete
      await new Promise(resolve => setTimeout(resolve, 100))
      
      const reservationsJson = sessionStorage.getItem('payment_reservations')
      if (reservationsJson) {
        try {
          const reservationIds: string[] = JSON.parse(reservationsJson)
          await stockReservationService.releasePaymentReservations(reservationIds)
          sessionStorage.removeItem('payment_reservations')
          console.log('✅ Payment reservations released on page unload')
        } catch (error) {
          console.error('Failed to release reservations on unload:', error)
        }
      }
      
      // Only cleanup expired reservations when user navigates away during payment
      // Skip if this is a redirect after successful payment
      if (!window.location.href.includes('/order-confirmation/')) {
        try {
          await stockReservationService.cleanupExpiredReservations()
          console.log('🧹 Cleaned up expired reservations on page unload')
        } catch (error) {
          console.error('Failed to cleanup expired reservations on unload:', error)
        }
      } else {
        console.log('✅ Skipping cleanup on successful payment redirect')
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      // Also try to release on component unmount
      handleBeforeUnload()
    }
  }, [])

  // Render component
  if (error) {
    return (
      <div className={`p-4 bg-red-50 border border-red-200 rounded-lg ${className}`}>
        <div className="flex items-center gap-3">
          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-red-800">Error en el sistema de pagos</h3>
            <p className="text-sm text-red-600 mt-1">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!scriptLoaded || !widgetConfig) {
    return (
      <div className={`p-6 bg-gray-50 border border-gray-200 rounded-lg ${className}`}>
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Cargando sistema de pagos...</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`wompi-payment-section ${className}`}>
      {/* Payment summary */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CreditCardIcon className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-sm font-semibold text-blue-900">
                Pago Seguro con Wompi
              </h3>
              <p className="text-xs text-blue-700">
                Powered by Bancolombia • {WompiService.isSandbox() ? 'Modo Prueba' : 'Ambiente Seguro'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-blue-900">
              {WompiService.formatCurrency(amountInCents)}
            </p>
            <p className="text-xs text-blue-700">
              Ref: {widgetConfig.reference}
            </p>
          </div>
        </div>
      </div>

      {/* Payment methods info */}
      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-2">Métodos de pago disponibles:</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="bg-gray-100 px-2 py-1 rounded">Tarjetas de Crédito/Débito</span>
          <span className="bg-gray-100 px-2 py-1 rounded">PSE</span>
          <span className="bg-gray-100 px-2 py-1 rounded">Nequi</span>
          <span className="bg-gray-100 px-2 py-1 rounded">Transferencia Bancolombia</span>
        </div>
      </div>

      {/* Payment button */}
      <div className="text-center">
        <button
          onClick={() => {
            console.log('🖱️ Button clicked!')
            console.log('Button state:', {
              disabled,
              isLoading,
              hasWidget: !!widgetContainerRef.current
            })
            handlePayClick()
          }}
          disabled={disabled || isLoading || !widgetContainerRef.current}
          className="w-full max-w-md mx-auto px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Procesando pago...
            </span>
          ) : disabled ? (
            'Verificando disponibilidad...'
          ) : (
            'Pagar con Wompi'
          )}
        </button>
        
        {/* Disabled state explanation */}
        {disabled && !isLoading && (
          <p className="text-xs text-gray-500 mt-2">
            {!widgetContainerRef.current 
              ? 'Inicializando sistema de pago...'
              : 'El botón se habilitará una vez verificada la disponibilidad de stock'
            }
          </p>
        )}
      </div>

      {/* Loading overlay */}
      {isLoading && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-blue-700">Procesando pago...</span>
          </div>
        </div>
      )}

      {/* Payment security notice */}
      <div className="mt-4 text-xs text-gray-500 text-center">
        <p>🔒 Tus datos están protegidos con encriptación de grado bancario.</p>
        <p>CompuÓptica no almacena información de tarjetas de crédito.</p>
      </div>
    </div>
  )
}

export default WompiWidget