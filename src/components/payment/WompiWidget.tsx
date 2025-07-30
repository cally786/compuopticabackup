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

// Global Wompi interface for TypeScript
declare global {
  interface Window {
    $wompi?: {
      widget: {
        render: (containerId: string, config: WompiWidgetConfig, callback: WompiCallback) => void
      }
    }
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
      const config = WompiService.createWidgetConfig({
        amountInCents,
        customerEmail,
        customerData,
        shippingAddress
      })
      setWidgetConfig(config)
      setError(null)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al configurar el widget de pago'
      setError(errorMessage)
      onError(errorMessage)
    }
  }, [amountInCents, customerEmail, customerData, shippingAddress, isValidAmount, onError])

  // Load Wompi script dynamically
  const loadWompiScript = useCallback(() => {
    if (scriptLoadedRef.current || document.querySelector('script[src*="wompi"]')) {
      setScriptLoaded(true)
      return Promise.resolve()
    }

    return new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = WOMPI_CONFIG.WIDGET_URL
      script.async = true
      script.defer = true
      
      script.onload = () => {
        scriptLoadedRef.current = true
        setScriptLoaded(true)
        resolve()
      }
      
      script.onerror = () => {
        const errorMsg = 'Error al cargar el sistema de pagos'
        setError(errorMsg)
        reject(new Error(errorMsg))
      }
      
      document.head.appendChild(script)
    })
  }, [])

  // Handle payment callback
  const handlePaymentCallback = useCallback((data: WompiCallbackData) => {
    setIsLoading(false)
    
    if (data.error) {
      toast.error(`Error en el pago: ${data.error}`)
      onError(data.error)
      return
    }

    const { transaction } = data
    
    // Log transaction for debugging in sandbox
    if (WompiService.isSandbox()) {
      console.log('Wompi Transaction:', transaction)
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
        toast.error('Pago rechazado. Intenta con otro método de pago.')
        onError('Pago rechazado por la entidad financiera')
        break
        
      case 'VOIDED':
        toast.error('Pago cancelado.')
        onError('Pago cancelado por el usuario')
        break
        
      case 'ERROR':
        toast.error('Error en el procesamiento del pago.')
        onError('Error técnico en el procesamiento')
        break
        
      default:
        toast.error('Estado de pago desconocido.')
        onError(`Estado desconocido: ${transaction.status}`)
    }
  }, [onSuccess, onError, onPending])

  // Initialize widget when script is loaded and config is ready
  useEffect(() => {
    if (!scriptLoaded || !widgetConfig || !widgetContainerRef.current) {
      return
    }

    const containerId = `wompi-widget-${Date.now()}`
    widgetContainerRef.current.id = containerId

    try {
      // Clear previous widget content
      widgetContainerRef.current.innerHTML = ''
      
      // Render widget
      if (window.$wompi?.widget?.render) {
        window.$wompi.widget.render(containerId, widgetConfig, handlePaymentCallback)
      } else {
        throw new Error('Widget de Wompi no disponible')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al inicializar el widget'
      setError(errorMessage)
      onError(errorMessage)
    }
  }, [scriptLoaded, widgetConfig, handlePaymentCallback, onError])

  // Load script on mount
  useEffect(() => {
    loadWompiScript().catch((err) => {
      console.error('Failed to load Wompi script:', err)
    })
  }, [loadWompiScript])

  // Handle pay button click
  const handlePayClick = useCallback(() => {
    if (disabled || !isValidAmount || error) {
      return
    }
    
    setIsLoading(true)
    
    // The widget will handle the payment flow
    // Loading state will be managed by the callback
  }, [disabled, isValidAmount, error])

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

      {/* Widget container */}
      <div 
        ref={widgetContainerRef}
        className="wompi-widget-container"
        style={{ minHeight: '60px' }}
      />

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