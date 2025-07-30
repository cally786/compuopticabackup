import React from 'react'
import { TagIcon, TruckIcon, ShieldCheckIcon } from '@heroicons/react/24/outline'
import { useCartStore } from '../../stores'

interface CartSummaryProps {
  showCouponCode?: boolean
  showPaymentMethods?: boolean
  showShippingInfo?: boolean
  onCheckout?: () => void
  checkoutButtonText?: string
  className?: string
}

export const CartSummary: React.FC<CartSummaryProps> = ({
  showCouponCode = true,
  showPaymentMethods = true,
  showShippingInfo = true,
  onCheckout,
  checkoutButtonText = 'Proceder al checkout',
  className = ''
}) => {
  const {
    getTotalItems,
    getTotalPrice,
    getSubtotal,
    getShipping,
    getTax
  } = useCartStore()

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  const subtotal = getSubtotal()
  const shipping = getShipping()
  const tax = getTax()
  const total = getTotalPrice()

  const handleCheckout = () => {
    if (onCheckout) {
      onCheckout()
    }
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      <div className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Resumen del pedido
        </h2>

        {/* Price breakdown */}
        <div className="space-y-3 mb-6">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">
              Subtotal ({getTotalItems()} artículo{getTotalItems() !== 1 ? 's' : ''}):
            </span>
            <span className="font-medium">{formatPrice(subtotal)}</span>
          </div>
          
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Envío:</span>
            <span className="font-medium">
              {shipping > 0 ? formatPrice(shipping) : (
                <span className="text-green-600 font-semibold">Gratis</span>
              )}
            </span>
          </div>
          
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">IVA (19%):</span>
            <span className="font-medium">{formatPrice(tax)}</span>
          </div>
          
          <div className="border-t pt-3">
            <div className="flex justify-between">
              <span className="text-base font-semibold text-gray-900">Total:</span>
              <span className="text-xl font-bold text-gray-900">
                {formatPrice(total)}
              </span>
            </div>
          </div>
        </div>

        {/* Free shipping notice */}
        {showShippingInfo && shipping > 0 && subtotal < 20000000 && (
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-start gap-2">
              <TruckIcon className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm text-blue-800 font-medium">
                  ¡Envío gratis muy cerca!
                </p>
                <p className="text-xs text-blue-600">
                  Agrega {formatPrice(20000000 - subtotal)} más para envío gratis
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Coupon code section */}
        {showCouponCode && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <TagIcon className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                ¿Tienes un código de descuento?
              </span>
            </div>
            
            <div className="flex">
              <input
                type="text"
                placeholder="Código de descuento"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              <button className="px-4 py-2 bg-gray-100 text-gray-700 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 text-sm font-medium transition-colors">
                Aplicar
              </button>
            </div>
            
            <p className="text-xs text-gray-500 mt-1">
              Códigos válidos: DESCUENTO10, BIENVENIDO, PRIMERACOMPRA
            </p>
          </div>
        )}

        {/* Checkout button */}
        {onCheckout && (
          <button
            onClick={handleCheckout}
            disabled={getTotalItems() === 0}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium text-base"
          >
            {checkoutButtonText}
          </button>
        )}

        {/* Security and payment info */}
        {showPaymentMethods && (
          <>
            <div className="mt-4 text-center">
              <p className="text-xs text-gray-500 mb-2">Métodos de pago aceptados:</p>
              <div className="flex justify-center gap-2">
                <div className="w-10 h-6 bg-gradient-to-r from-blue-600 to-blue-800 rounded text-white text-xs flex items-center justify-center font-bold">
                  VISA
                </div>
                <div className="w-10 h-6 bg-gradient-to-r from-red-500 to-yellow-500 rounded text-white text-xs flex items-center justify-center font-bold">
                  MC
                </div>
                <div className="w-10 h-6 bg-gradient-to-r from-green-600 to-blue-600 rounded text-white text-xs flex items-center justify-center font-bold">
                  PSE
                </div>
                <div className="w-10 h-6 bg-gradient-to-r from-purple-600 to-blue-600 rounded text-white text-xs flex items-center justify-center font-bold">
                  Nequi
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-center items-center gap-2 text-xs text-gray-500">
              <ShieldCheckIcon className="w-4 h-4 text-green-600" />
              <span>Compra 100% segura y protegida</span>
            </div>
          </>
        )}

        {/* Shipping info */}
        {showShippingInfo && (
          <div className="mt-4 p-3 bg-gray-50 rounded-md">
            <h4 className="text-xs font-medium text-gray-900 mb-2">Información de envío:</h4>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>• Envío gratis en compras superiores a $200.000</li>
              <li>• Tiempo de entrega: 2-5 días hábiles</li>
              <li>• Cobertura nacional</li>
              <li>• Seguimiento en tiempo real</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}