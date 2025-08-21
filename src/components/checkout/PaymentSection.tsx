import React, { useState, useEffect } from 'react'
import { CheckIcon, ExclamationTriangleIcon, ArrowPathIcon } from '@heroicons/react/24/outline'
import { useCheckoutStore } from '../../stores/checkoutStore'
import { useCartStore } from '../../stores/cartStore'
import { WompiWidget } from '../payment/WompiWidget'
import { stockReservationService } from '../../services/StockReservationService'
import type { WompiCustomer, WompiAddress } from '../../services/wompi'

interface PaymentSectionProps {
  acceptTerms: boolean
  acceptPrivacy: boolean
  stockVerified: boolean
  isStockVerificationFresh: () => boolean
  totalAmountInCents: number
  customerEmail: string
  customerData: WompiCustomer
  shippingAddress: WompiAddress
  handlePaymentSuccess: (data: any) => void
  handlePaymentError: (error: any) => void
  handlePaymentPending: (data: any) => void
  isLoading: boolean
  setCurrentStep: (step: string) => void
}

export const PaymentSection: React.FC<PaymentSectionProps> = ({
  acceptTerms,
  acceptPrivacy,
  stockVerified,
  isStockVerificationFresh,
  totalAmountInCents,
  customerEmail,
  customerData,
  shippingAddress,
  handlePaymentSuccess,
  handlePaymentError,
  handlePaymentPending,
  isLoading,
  setCurrentStep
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
  const [lastStockCheck, setLastStockCheck] = useState<number>(0)
  const [activeReservations, setActiveReservations] = useState<any[]>([])
  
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
      
      console.log('🔍 Cart items for stock check:', cartItems)
      
      const result = await stockReservationService.validateCheckoutStockDetailed(cartItems)
      console.log('🔍 Detailed stock validation result:', result)
      
      if (result.success) {
        if (result.data.allAvailable) {
          setStockStatus('available')
          setLastStockCheck(Date.now())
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
      // If cart is empty, reset stock status
      setStockStatus('available')
      setUnavailableProducts([])
      setStockErrors([])
    }
  }, [items])

  // Re-check stock when products are removed from cart due to availability
  useEffect(() => {
    if (stockStatus === 'insufficient' && items.length > 0) {
      // Check if any of the unavailable products are still in cart
      const stillUnavailable = unavailableProducts.some(unavailable => 
        items.some(item => item.product.id === unavailable.productId)
      )
      
      if (!stillUnavailable) {
        // All unavailable products were removed, re-check stock
        checkStockAvailability()
      }
    }
  }, [items, stockStatus, unavailableProducts])
  
  // Re-check stock every 30 seconds to ensure freshness
  // BUT STOP checking once stock is reserved for payment
  useEffect(() => {
    if (stockStatus === 'available' && activeReservations.length === 0) {
      const interval = setInterval(() => {
        const timeSinceCheck = Date.now() - lastStockCheck
        if (timeSinceCheck > 30000) { // 30 seconds
          console.log('🔄 Re-checking stock availability (30s refresh)')
          checkStockAvailability()
        }
      }, 30000)
      
      return () => clearInterval(interval)
    }
  }, [stockStatus, lastStockCheck, activeReservations.length])
  
  // Load active reservations
  useEffect(() => {
    const loadReservations = async () => {
      try {
        const result = await stockReservationService.getSessionReservations()
        if (result.success) {
          setActiveReservations(result.data || [])
        }
      } catch (error) {
        console.error('Error loading reservations:', error)
      }
    }
    
    loadReservations()
    // Check every 10 seconds for reservation updates
    const interval = setInterval(loadReservations, 10000)
    return () => clearInterval(interval)
  }, [])

  // Timeout to cleanup expired reservations after 5 minutes of inactivity
  useEffect(() => {
    let inactivityTimeout: NodeJS.Timeout

    const resetInactivityTimer = () => {
      if (inactivityTimeout) {
        clearTimeout(inactivityTimeout)
      }
      
      // Set 5 minute timeout for cleanup
      inactivityTimeout = setTimeout(async () => {
        console.log('⏰ 5 minutes of payment inactivity - cleaning up expired reservations')
        try {
          await stockReservationService.cleanupExpiredReservations()
        } catch (error) {
          console.error('Failed to cleanup expired reservations after inactivity:', error)
        }
      }, 5 * 60 * 1000) // 5 minutes
    }

    // Reset timer on any user interaction
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart']
    const resetTimer = () => resetInactivityTimer()
    
    events.forEach(event => {
      document.addEventListener(event, resetTimer, true)
    })

    // Start initial timer
    resetInactivityTimer()

    return () => {
      if (inactivityTimeout) {
        clearTimeout(inactivityTimeout)
      }
      events.forEach(event => {
        document.removeEventListener(event, resetTimer, true)
      })
    }
  }, [])
  
  // Check if payment can proceed
  const canProceedPayment = acceptTerms && acceptPrivacy && stockStatus === 'available'
  const isStockAvailable = stockStatus === 'available'

  const handleProceedToPayment = () => {
    console.log('Proceeding to payment with data:', {
      totalAmountInCents,
      customerEmail,
      customerData,
      shippingAddress
    })
  }

  return (
    <>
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
                
                {/* Lista de productos no disponibles */}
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
                
                <div className="flex gap-2 text-xs">
                  <button
                    onClick={checkStockAvailability}
                    className="text-blue-600 hover:text-blue-800 underline"
                  >
                    Verificar nuevamente
                  </button>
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
      
      {/* Payment Widget - Only show when stock is available and terms accepted */}
      {acceptTerms && acceptPrivacy && (
        <div className="border-t border-gray-200 pt-6">
          <WompiWidget
            amountInCents={totalAmountInCents}
            customerEmail={customerEmail}
            customerData={customerData}
            shippingAddress={shippingAddress}
            onSuccess={handlePaymentSuccess}
            onError={handlePaymentError}
            onPending={handlePaymentPending}
            disabled={isLoading || !isStockAvailable}
            className="max-w-2xl mx-auto"
          />
          
          {/* Warning when stock not available */}
          {!isStockAvailable && (
            <div className="max-w-2xl mx-auto mt-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-yellow-800">
                  <ExclamationTriangleIcon className="w-4 h-4" />
                  <span>
                    {stockStatus === 'checking' 
                      ? 'Verificando disponibilidad antes de habilitar el pago...'
                      : stockStatus === 'insufficient'
                      ? 'El pago estará disponible cuando todos los productos tengan stock suficiente'
                      : 'El pago estará disponible una vez verificada la disponibilidad'}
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
