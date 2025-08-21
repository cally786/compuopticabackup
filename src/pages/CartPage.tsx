import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  TrashIcon,
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  HeartIcon,
  TruckIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline'
import { useCartStore } from '../stores/cartStore'

const CartPage: React.FC = () => {
  const navigate = useNavigate()
  const { 
    items: cartItems, 
    removeItem, 
    updateQuantity,
    getSubtotal,
    getShipping,
    getTax,
    getTotalPrice
  } = useCartStore()

  // Calculate totals (convert from cents to pesos)
  const subtotal = getSubtotal() / 100
  const shipping = 0
  const tax = 0

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(price)
  }

  const handleUpdateQuantity = (productId: string, newQuantity: number) => {
    updateQuantity(productId, newQuantity)
  }

  const handleRemoveItem = (productId: string) => {
    removeItem(productId)
  }


  const handleProceedToCheckout = () => {
    // Amazon pattern: Direct navigation to checkout - no stock validation
    navigate('/checkout')
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ShoppingBagIcon className="w-24 h-24 text-gray-300 mx-auto mb-6" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Tu carrito está vacío
          </h2>
          <p className="text-gray-600 mb-8 max-w-md">
            Descubre nuestra increíble colección de monturas y encuentra el estilo perfecto para ti.
          </p>
          <Link
            to="/catalog"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Explorar Catálogo
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Carrito de Compras
          </h1>
          <p className="text-gray-600">
            {cartItems.length} producto{cartItems.length !== 1 ? 's' : ''} en tu carrito
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item) => {
              const product = item.product
              
              // Defensive programming: Ensure brand is safely accessible
              const safeBrand = typeof product.brands === 'string' 
                ? product.brands 
                : product.brands?.name || 
                  (typeof product.brand === 'string' ? product.brand : product.brand?.name) || 
                  'Sin marca'
              
              // Safe specifications access
              const safeColorMarco = typeof product.specifications?.color_marco === 'string' 
                ? product.specifications.color_marco 
                : 'No especificado'
              const safeTipoLente = typeof product.specifications?.tipo_lente === 'string' 
                ? product.specifications.tipo_lente 
                : 'No especificado'
              // Safe string fields
              const safeProductName = typeof product.name === 'string' 
                ? product.name 
                : (typeof product.display_name === 'string' ? product.display_name : 'Producto sin nombre')
              const safeProductSlug = typeof product.slug === 'string' ? product.slug : ''
              const primaryImage = product.product_images?.[0]?.url || product.product_images?.[0]?.image_url || '/placeholder-product.jpg'
              // Safe price calculation with defensive programming
              // Priority: Landing Page Price > Sale Price > Regular Price
              const salePriceCents = typeof product.sale_price_cents === 'number' ? product.sale_price_cents : 0
              const priceCents = typeof product.price_cents === 'number' ? product.price_cents : 0
              const landingPagePriceCents = item.landingPagePrice || 0
              const currentPriceCents = landingPagePriceCents || salePriceCents || priceCents || 0
              const currentPrice = currentPriceCents / 100
              const originalPrice = (landingPagePriceCents || salePriceCents) && priceCents ? priceCents / 100 : null
              
              return (
                <div key={product.id} className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Product Image */}
                    <div className="w-full sm:w-32 h-32 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      <img
                        src={primaryImage}
                        alt={safeProductName}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 space-y-4">
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm text-gray-500">
                              {safeBrand}
                            </p>
                            <h3 className="font-semibold text-gray-900">
                              {safeProductName}
                            </h3>
                            <div className="text-sm text-gray-600 mt-1">
                              <p>Marco: {safeColorMarco}</p>
                              <p>Lente: {safeTipoLente}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => removeItem(product.id, item.landingPagePrice)}
                            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <TrashIcon className="h-5 w-5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        {/* Quantity Controls */}
                        <div className="flex items-center space-x-3">
                          <span className="text-sm text-gray-600">Cantidad:</span>
                          <div className="flex items-center border border-gray-300 rounded-lg">
                            <button
                              onClick={() => handleUpdateQuantity(product.id, item.quantity - 1)}
                              className="p-2 hover:bg-gray-100 transition-colors"
                            >
                              <MinusIcon className="h-4 w-4" />
                            </button>
                            <span className="px-4 py-2 border-l border-r border-gray-300 min-w-[3rem] text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => handleUpdateQuantity(product.id, item.quantity + 1)}
                              className="p-2 hover:bg-gray-100 transition-colors"
                            >
                              <PlusIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-semibold text-gray-900">
                              {formatPrice(currentPrice * item.quantity)}
                            </span>
                            {originalPrice && (
                              <span className="text-sm text-gray-500 line-through">
                                {formatPrice(originalPrice * item.quantity)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-gray-600">
                              {formatPrice(currentPrice)} c/u
                            </p>
                            {item.landingPagePrice && (
                              <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                                Precio especial
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3 pt-2 border-t border-gray-100">
                        <button className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
                          <HeartIcon className="h-4 w-4" />
                          Guardar para después
                        </button>
                        <Link
                          to={`/producto/${safeProductSlug}`}
                          className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          Ver detalles
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Resumen del pedido
              </h3>

              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900">{formatPrice(subtotal)}</span>
                </div>
                <p className="text-xs text-gray-500">
                  El envío y el total final se calculan en el checkout según tu ciudad.
                </p>
              </div>

              <button
                onClick={handleProceedToCheckout}
                className="w-full mb-4 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Proceder al checkout
              </button>

              {/* Shipping Notice */}
              {false && subtotal < 200000 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <TruckIcon className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-blue-800">
                      <p className="font-medium">¡Envío gratis disponible!</p>
                      <p>
                        Agrega {formatPrice(200000 - subtotal)} más para obtener envío gratuito.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              

              {/* Continue Shopping */}
              <Link
                to="/catalog"
                className="block w-full text-center text-blue-600 hover:text-blue-800 font-medium py-2 transition-colors"
              >
                Seguir comprando
              </Link>

              {/* Security Info */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <ShieldCheckIcon className="h-5 w-5 text-green-600" />
                  <span>Compra 100% segura</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recommended Products */}
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">
            Te puede interesar
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="aspect-square bg-gray-100">
                  <img
                    src="/api/placeholder/300/300"
                    alt="Producto recomendado"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <p className="text-sm text-gray-500 mb-1">Marca</p>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    Producto Recomendado
                  </h3>
                  <p className="text-lg font-bold text-gray-900">
                    {formatPrice(350000)}
                  </p>
                  <button className="w-full mt-3 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium transition-colors">
                    Ver Detalles
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CartPage
