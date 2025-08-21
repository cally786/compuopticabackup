import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  ShoppingCartIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { CheckoutSteps } from '../components/features/CheckoutSteps'
import { ShippingForm } from '../components/features/ShippingForm'
import { BillingForm } from '../components/features/BillingForm'
import { CheckoutReview } from '../components/features/CheckoutReview'
import { useCheckoutStore } from '../stores/checkoutStore'
import { useCartStore } from '../stores/cartStore'
import { toast } from 'react-hot-toast'
import { stockReservationService } from '../services/StockReservationService'

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate()
  const {
    currentStep,
    shippingInfo,
    selectedShippingOption,
    isLoading,
    errors,
    goToNextStep,
    goToPreviousStep,
    validateStep,
    setOrderNotes,
    orderNotes,
    resetCheckout
  } = useCheckoutStore()

  // Reset checkout when component mounts (clean slate)
  useEffect(() => {
    resetCheckout()
  }, [])

  const { items, getTotalPrice, getTotalItems } = useCartStore()
  const total = getTotalPrice() / 100 // Convert from cents to pesos
  const itemCount = getTotalItems()

  // Redirect to cart if empty
  useEffect(() => {
    if (itemCount === 0) {
      toast.error('Tu carrito está vacío')
      navigate('/cart')
    }
  }, [itemCount, navigate])

  // Amazon pattern: No stock validation until payment
  // Stock will be validated and reserved only when payment button is clicked

  // Auto progress when shipping info changes and is complete
  useEffect(() => {
    if (currentStep === 'shipping' && shippingInfo.address?.city && shippingInfo.firstName) {
      const timer = setTimeout(() => {
        // Check if shipping form is valid without triggering state updates
        const isValid = shippingInfo.firstName && 
                        shippingInfo.lastName && 
                        shippingInfo.email && 
                        shippingInfo.phone && 
                        shippingInfo.address?.street && 
                        shippingInfo.address?.city && 
                        shippingInfo.address?.department
        
        if (isValid) {
          // Auto calculate shipping options when shipping info is complete
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [shippingInfo, currentStep])

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 'shipping') {
        toast.success('Información de envío guardada')
      } else if (currentStep === 'billing') {
        toast.success('Información de facturación guardada')
      }
      goToNextStep()
    } else {
      toast.error('Por favor completa todos los campos requeridos')
    }
  }

  const handlePreviousStep = () => {
    goToPreviousStep()
  }

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'shipping':
        return <ShippingForm />
      case 'billing':
        return <BillingForm />
      case 'review':
        return <CheckoutReview />
      default:
        return <ShippingForm />
    }
  }

  const getStepTitle = () => {
    switch (currentStep) {
      case 'shipping':
        return 'Información de envío'
      case 'billing':
        return 'Datos de facturación'
      case 'review':
        return 'Confirmar pedido'
      default:
        return 'Checkout'
    }
  }

  const canProceed = () => {
    // Read-only validation without triggering state updates
    switch (currentStep) {
      case 'shipping':
        return !!(shippingInfo.firstName && 
                  shippingInfo.lastName && 
                  shippingInfo.email && 
                  shippingInfo.phone && 
                  shippingInfo.address?.street && 
                  shippingInfo.address?.city && 
                  shippingInfo.address?.department)
      case 'billing':
        return true // Implement billing validation if needed
      case 'review':
        return true // Review step can always proceed
      default:
        return false
    }
  }

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ShoppingCartIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Tu carrito está vacío
          </h2>
          <p className="text-gray-600 mb-4">
            Agrega productos para continuar con el checkout
          </p>
          <button
            onClick={() => navigate('/catalog')}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Ver catálogo
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/cart')}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeftIcon className="w-5 h-5" />
                Volver al carrito
              </button>
              <div className="hidden sm:block w-px h-6 bg-gray-300" />
              <h1 className="text-xl font-semibold text-gray-900">
                {getStepTitle()}
              </h1>
            </div>
            
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>{itemCount} producto{itemCount !== 1 ? 's' : ''}</span>
              <span className="font-semibold text-gray-900">
                ${total.toLocaleString('es-CO')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Progress Steps */}
            <div className="mb-8">
              <CheckoutSteps />
            </div>

            {/* Step Content */}
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6">
                {renderCurrentStep()}
              </div>

              {/* Step Navigation - Not shown on review step */}
              {currentStep !== 'review' && (
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {currentStep !== 'shipping' && (
                      <button
                        onClick={handlePreviousStep}
                        disabled={isLoading}
                        className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Anterior
                      </button>
                    )}
                    <button
                      onClick={handleNextStep}
                      disabled={isLoading || !canProceed()}
                      className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Procesando...
                        </span>
                      ) : (
                        currentStep === 'billing' ? 'Revisar pedido' : 'Continuar'
                      )}
                    </button>
                  </div>

                  {/* Validation Errors Summary */}
                  {Object.keys(errors).length > 0 && (
                    <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
                      <div className="flex items-start gap-2">
                        <ExclamationTriangleIcon className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-red-900">
                            Completa los campos requeridos:
                          </p>
                          <ul className="text-xs text-red-700 mt-1 space-y-1">
                            {Object.entries(errors).slice(0, 3).map(([key, error]) => (
                              <li key={key}>• {error}</li>
                            ))}
                            {Object.keys(errors).length > 3 && (
                              <li>• Y {Object.keys(errors).length - 3} más...</li>
                            )}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-6">
              {/* Order Summary */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Resumen del pedido
                </h3>
                
                <div className="space-y-4 mb-6">
                  {items.slice(0, 3).map((item) => (
                    <div key={`${item.product.id}-${item.addedAt}`} className="flex items-center gap-3">
                      <img
                        src={item.product.product_images?.[0]?.thumbnail_url || item.product.product_images?.[0]?.url || item.product.product_images?.[0]?.image_url || '/placeholder-product.jpg'}
                        alt={item.product.name}
                        className="w-12 h-12 object-cover rounded border"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder-product.jpg'
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">
                          {item.product.name}
                        </p>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-gray-600">
                            {item.product.brands?.name || (typeof item.product.brand === 'string' ? item.product.brand : item.product.brand?.name) || 'Sin marca'} • Cant: {item.quantity}
                          </p>
                          {(item as any).landingPagePrice && (
                            <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                              Precio especial
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-sm font-medium text-gray-900">
                        ${(((item as any).landingPagePrice || item.product.sale_price_cents || item.product.price_cents) * item.quantity / 100).toLocaleString('es-CO')}
                      </p>
                    </div>
                  ))}
                  
                  {items.length > 3 && (
                    <p className="text-sm text-gray-600 text-center py-2">
                      Y {items.length - 3} producto{items.length - 3 !== 1 ? 's' : ''} más
                    </p>
                  )}
                </div>

                <div className="border-t border-gray-200 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="text-gray-900">${total.toLocaleString('es-CO')}</span>
                  </div>
                  
                  {selectedShippingOption && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Envío</span>
                      <span className="text-gray-900">
                        ${selectedShippingOption.price.toLocaleString('es-CO')}
                      </span>
                    </div>
                  )}
                  
                  <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                    <span className="text-gray-900">Total</span>
                    <span className="text-gray-900">
                      ${(total + (selectedShippingOption?.price || 0)).toLocaleString('es-CO')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Notes */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Notas del pedido
                </h3>
                <textarea
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm"
                  placeholder="Instrucciones especiales, comentarios adicionales..."
                />
              </div>

              {/* Help */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <InformationCircleIcon className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-sm font-medium text-blue-900 mb-1">
                      ¿Necesitas ayuda?
                    </h4>
                    <p className="text-sm text-blue-700 mb-3">
                      Nuestro equipo de atención al cliente está disponible para ayudarte.
                    </p>
                    <div className="space-y-1 text-xs text-blue-600">
                      <p>📞 +57 (1) 234-5678</p>
                      <p>💬 WhatsApp: +57 300 123 4567</p>
                      <p>✉️ ayuda@compuoptica.com</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security Badge */}
              <div className="text-center">
                <div className="inline-flex items-center gap-2 px-3 py-2 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                  <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  Sitio 100% seguro
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CheckoutPage
