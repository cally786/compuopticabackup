// 🔐 Secure Payment Section
// Replaces PaymentSection with server-side price validation

import React, { useState, useEffect } from 'react'
import { 
  CheckIcon, 
  ExclamationTriangleIcon, 
  ArrowPathIcon,
  ShieldCheckIcon,
  ExclamationCircleIcon
} from '@heroicons/react/24/outline'
import { useCheckoutStore } from '../../stores/checkoutStore'
import { useCartStore } from '../../stores/cartStore'
import { WompiWidget } from '../payment/WompiWidget'
import { stockReservationService } from '../../services/StockReservationService'
import { WompiService } from '../../services/wompi'
import type { WompiCustomer, WompiAddress } from '../../services/wompi'

interface SecurePaymentSectionProps {
  acceptTerms: boolean
  acceptPrivacy: boolean
  totalAmountInCents: number
  customerEmail: string
  customerData: WompiCustomer
  shippingAddress: WompiAddress
  handlePaymentSuccess: (data: any) => void
  handlePaymentError: (error: any) => void
  handlePaymentPending: (data: any) => void
  isLoading: boolean
  setCurrentStep: (step: string) => void
  
  // 🔐 Security props
  priceValidationStatus: 'idle' | 'validating' | 'valid' | 'invalid' | 'error'
  validatedTotal: number | null
  isValidationFresh: boolean
  validationErrors: string[]
  validateBeforePayment: () => Promise<boolean>
  validatePricesWithServer: () => Promise<void>
  secureOrderData: any
}

export const SecurePaymentSection: React.FC<SecurePaymentSectionProps> = ({
  acceptTerms,
  acceptPrivacy,
  totalAmountInCents,
  customerEmail,
  customerData,
  shippingAddress,
  handlePaymentSuccess,
  handlePaymentError,
  handlePaymentPending,
  isLoading,
  setCurrentStep,
  priceValidationStatus,
  validatedTotal,
  isValidationFresh,
  validationErrors,
  validateBeforePayment,
  validatePricesWithServer,
  secureOrderData
}) => {
  const { items, removeItem } = useCartStore()
  const [stockStatus, setStockStatus] = useState<'checking' | 'available' | 'insufficient' | 'error'>('checking')
  const [stockErrors, setStockErrors] = useState<string[]>([])
  const [unavailableProducts, setUnavailableProducts] = useState<Array<{
    productId: string,
    productName: string,
    requested: number,
    available: number
  }>>([])
  
  // Check stock availability before allowing payment
  const checkStockAvailability = async () => {
    console.log('🔍 Checking stock availability before payment...')
    setStockStatus('checking')
    setStockErrors([])
    setUnavailableProducts([])
    
    try {
      const cartItems = items.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      }))
      
      const result = await stockReservationService.validateCheckoutStockDetailed(cartItems)
      
      if (result.success) {
        if (result.data.allAvailable) {
          setStockStatus('available')
          console.log('✅ Stock is available for all items')
        } else {
          setStockStatus('insufficient')
          setUnavailableProducts(result.data.unavailableProducts)
          console.log('❌ Some products unavailable:', result.data.unavailableProducts)
        }
      } else {
        setStockStatus('error')
        setStockErrors([result.error?.message || 'Error al verificar disponibilidad'])
      }
    } catch (error: any) {
      console.error('❌ Error checking stock:', error)
      setStockStatus('error')
      setStockErrors(['Error al verificar disponibilidad'])
    }
  }
  
  // Check stock when component mounts or when cart changes
  useEffect(() => {
    if (items.length > 0) {
      checkStockAvailability()
    } else {
      setStockStatus('available')
      setUnavailableProducts([])
      setStockErrors([])
    }
  }, [items])
  
  const isStockAvailable = stockStatus === 'available'
  const isPriceValidationOk = priceValidationStatus === 'valid' && isValidationFresh
  const canProceedToPayment = isStockAvailable && isPriceValidationOk && acceptTerms && acceptPrivacy
  
  // 🔐 Enhanced payment handler with validation
  const handleSecurePaymentAttempt = async () => {
    console.log('🔐 Starting secure payment attempt...')
    
    // Validate prices before payment
    const isValid = await validateBeforePayment()
    if (!isValid) {
      return // Validation will show appropriate error
    }
    
    // Additional security checks
    WompiService.logSecurityEvent('secure_payment_attempt', {
      validatedTotal,
      orderId: secureOrderData?.orderId,
      itemCount: items.length
    })
  }
  
  // Determine the safe total to use for payment
  const safeAmountInCents = validatedTotal !== null ? validatedTotal : totalAmountInCents
  
  // Check if there's a discrepancy between client and server totals
  const hasPriceDiscrepancy = validatedTotal !== null && validatedTotal !== totalAmountInCents
  
  return (
    <>
      {/* 🔐 Price Validation Status */}
      <div className="border-t border-gray-200 pt-6">
        <div className="max-w-2xl mx-auto mb-6">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
              🔐 Validación de precios del servidor
            </h3>
            
            {priceValidationStatus === 'idle' && (
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
                <span>Esperando validación de precios...</span>
              </div>
            )}
            
            {priceValidationStatus === 'validating' && (
              <div className="flex items-center gap-3 text-sm">
                <ArrowPathIcon className="w-4 h-4 text-blue-600 animate-spin" />
                <span className="text-blue-600">Validando precios con el servidor...</span>
              </div>
            )}
            
            {priceValidationStatus === 'valid' && (
              <div className="space-y-2">
                <div className="flex items-center gap-3 text-sm">
                  <ShieldCheckIcon className="w-4 h-4 text-green-600" />
                  <span className="text-green-600 font-medium">Precios validados por el servidor</span>
                  {!isValidationFresh && (
                    <span className="text-xs text-orange-600">(Validación antigua)</span>
                  )}
                </div>
                
                {hasPriceDiscrepancy && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                    <div className="flex items-start gap-2">
                      <ExclamationTriangleIcon className="w-4 h-4 text-yellow-600 mt-0.5" />
                      <div className="text-xs text-yellow-800">
                        <p className="font-medium">Precios actualizados</p>
                        <p>Total original: {WompiService.formatCurrency(totalAmountInCents)}</p>
                        <p>Total validado: {WompiService.formatCurrency(validatedTotal || 0)}</p>
                      </div>
                    </div>
                  </div>
                )}
                
                <button
                  onClick={validatePricesWithServer}
                  className="text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Revalidar precios
                </button>
              </div>
            )}
            
            {priceValidationStatus === 'invalid' && (
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-sm">
                  <ExclamationCircleIcon className="w-4 h-4 text-red-600 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-red-600 font-medium">
                      Discrepancia de precios detectada
                    </span>
                    <p className="text-xs text-red-600 mt-1">
                      Los precios han cambiado desde que agregaste los productos al carrito.
                    </p>
                  </div>
                </div>
                
                {validationErrors.length > 0 && (
                  <div className="space-y-1 ml-7">
                    {validationErrors.map((error, index) => (
                      <div key={index} className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1">
                        {error}
                      </div>
                    ))}
                  </div>
                )}
                
                <button
                  onClick={validatePricesWithServer}
                  className="text-xs text-blue-600 hover:text-blue-800 underline ml-7"
                >
                  Actualizar precios
                </button>
              </div>
            )}
            
            {priceValidationStatus === 'error' && (
              <div className="space-y-2">
                <div className="flex items-start gap-3 text-sm">
                  <ExclamationTriangleIcon className="w-4 h-4 text-red-600 mt-0.5" />
                  <div>
                    <span className="text-red-600 font-medium">Error de validación</span>
                    {validationErrors.map((error, index) => (
                      <p key={index} className="text-red-600 text-xs mt-1">{error}</p>
                    ))}
                  </div>
                </div>
                <button
                  onClick={validatePricesWithServer}
                  className="text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Intentar nuevamente
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stock Availability Status */}
      <div className="border-t border-gray-200 pt-6">
        <div className="max-w-2xl mx-auto mb-6">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
              📦 Verificación de disponibilidad
            </h3>
            
            {stockStatus === 'checking' && (
              <div className="flex items-center gap-3 text-sm">
                <ArrowPathIcon className="w-4 h-4 text-blue-600 animate-spin" />
                <span className="text-blue-600">Verificando disponibilidad de productos...</span>
              </div>
            )}
            
            {stockStatus === 'available' && (
              <div className="flex items-center gap-3 text-sm">
                <CheckIcon className="w-4 h-4 text-green-600" />
                <span className="text-green-600">Todos los productos están disponibles</span>
                <button
                  onClick={checkStockAvailability}
                  className="ml-auto text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Verificar nuevamente
                </button>
              </div>
            )}
            
            {stockStatus === 'insufficient' && (
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-sm">
                  <ExclamationTriangleIcon className="w-4 h-4 text-red-600 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-red-600 font-medium">
                      {unavailableProducts.length === 1 
                        ? 'El siguiente producto no está disponible:' 
                        : 'Los siguientes productos no están disponibles:'
                      }
                    </span>
                  </div>
                </div>
                
                <div className="space-y-2 ml-7">
                  {unavailableProducts.map((product) => (
                    <div key={product.productId} className="bg-red-50 border border-red-200 rounded-md p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-red-900">{product.productName}</p>
                          <p className="text-xs text-red-600 mt-1">
                            Solicitado: {product.requested} • Disponible: {product.available}
                          </p>
                        </div>
                        <button
                          onClick={() => removeItem(product.productId)}
                          className="ml-3 px-3 py-1 text-xs bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                        >
                          Quitar del carrito
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {stockStatus === 'error' && (
              <div className="space-y-2">
                <div className="flex items-start gap-3 text-sm">
                  <ExclamationTriangleIcon className="w-4 h-4 text-red-600 mt-0.5" />
                  <div>
                    <span className="text-red-600 font-medium">Error de verificación</span>
                    {stockErrors.map((error, index) => (
                      <p key={index} className="text-red-600 text-xs mt-1">{error}</p>
                    ))}
                  </div>
                </div>
                <button
                  onClick={checkStockAvailability}
                  className="text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Intentar nuevamente
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* 🔐 Secure Payment Widget */}
      {acceptTerms && acceptPrivacy && (
        <div className="border-t border-gray-200 pt-6">
          <WompiWidget
            amountInCents={safeAmountInCents}
            customerEmail={customerEmail}
            customerData={customerData}
            shippingAddress={shippingAddress}
            onSuccess={handlePaymentSuccess}
            onError={handlePaymentError}
            onPending={handlePaymentPending}
            disabled={isLoading || !canProceedToPayment}
            className="max-w-2xl mx-auto"
          />
          
          {/* Security warnings */}
          {!canProceedToPayment && (
            <div className="max-w-2xl mx-auto mt-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-yellow-800">
                  <ExclamationTriangleIcon className="w-4 h-4" />
                  <span>
                    {!isStockAvailable && stockStatus === 'checking' 
                      ? 'Verificando disponibilidad antes de habilitar el pago...'
                      : !isStockAvailable && stockStatus === 'insufficient'
                      ? 'El pago estará disponible cuando todos los productos tengan stock suficiente'
                      : !isStockAvailable
                      ? 'El pago estará disponible una vez verificada la disponibilidad'
                      : !isPriceValidationOk && priceValidationStatus === 'validating'
                      ? 'Validando precios del servidor antes de habilitar el pago...'
                      : !isPriceValidationOk && priceValidationStatus === 'invalid'
                      ? 'El pago estará disponible una vez actualizados los precios'
                      : !isPriceValidationOk
                      ? 'El pago estará disponible una vez validados los precios'
                      : 'Completa todos los requisitos para habilitar el pago'
                    }
                  </span>
                </div>
              </div>
            </div>
          )}
          
          {/* Security indicator */}
          {isPriceValidationOk && isStockAvailable && (
            <div className="max-w-2xl mx-auto mt-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-green-800">
                  <ShieldCheckIcon className="w-4 h-4" />
                  <span>
                    Pago seguro habilitado - Precios validados por el servidor
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}