import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { 
  ShoppingBagIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
  TruckIcon,
  TagIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import { useCartStore, useProductStore } from '../../stores'
import { CartItem } from '../../components/features/CartItem'
import { ProductCard } from '../../components/features/ProductCard'

export const CartPage: React.FC = () => {
  const navigate = useNavigate()
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)

  const {
    items,
    getTotalItems,
    getTotalPrice,
    getSubtotal,
    getShipping,
    getTax,
    isLoading,
    error,
    validateCart,
    clearCart
  } = useCartStore()

  const {
    featuredProducts,
    loadFeaturedProducts,
    isLoadingFeatured
  } = useProductStore()

  // Validate cart on page load
  useEffect(() => {
    if (items.length > 0) {
      validateCart()
    }
  }, [validateCart])

  // Load suggested products
  useEffect(() => {
    if (featuredProducts.length === 0) {
      loadFeaturedProducts(4)
    }
  }, [featuredProducts.length, loadFeaturedProducts])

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

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return

    setIsApplyingCoupon(true)
    setCouponError(null)

    // Simulate coupon validation (would be actual API call)
    setTimeout(() => {
      const validCoupons = ['DESCUENTO10', 'BIENVENIDO', 'PRIMERACOMPRA']
      
      if (validCoupons.includes(couponCode.toUpperCase())) {
        setAppliedCoupon({
          code: couponCode.toUpperCase(),
          discount: Math.round(subtotal * 0.1), // 10% discount
          type: 'percentage'
        })
        setCouponCode('')
      } else {
        setCouponError('Código de cupón inválido')
      }
      
      setIsApplyingCoupon(false)
    }, 1000)
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponError(null)
  }

  const handleCheckout = () => {
    if (items.length === 0) return
    navigate('/checkout')
  }

  const handleClearCart = () => {
    if (window.confirm('¿Estás seguro de que quieres vaciar tu carrito?')) {
      clearCart()
    }
  }

  // Empty cart state
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Breadcrumb */}
        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <nav className="flex items-center space-x-2 text-sm">
              <Link to="/" className="text-gray-500 hover:text-gray-700">
                Inicio
              </Link>
              <ChevronRightIcon className="w-4 h-4 text-gray-300" />
              <span className="text-gray-900 font-medium">Carrito</span>
            </nav>
          </div>
        </div>

        {/* Empty state */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-md mx-auto">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingBagIcon className="w-12 h-12 text-gray-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Tu carrito está vacío
            </h1>
            <p className="text-gray-600 mb-8">
              Parece que aún no has agregado ningún producto a tu carrito. 
              ¡Explora nuestro catálogo y encuentra las monturas perfectas para ti!
            </p>
            <div className="space-y-4">
              <Link
                to="/catalogo"
                className="inline-flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
              >
                Ver productos
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
              <div className="text-sm text-gray-500">
                ¿Necesitas ayuda? <Link to="/contacto" className="text-blue-600 hover:text-blue-700">Contáctanos</Link>
              </div>
            </div>
          </div>

          {/* Suggested products */}
          {featuredProducts.length > 0 && (
            <div className="mt-16">
              <h2 className="text-xl font-bold text-gray-900 mb-8 text-center">
                Productos destacados
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredProducts.map(product => (
                  <ProductCard 
                    key={product.id}
                    product={product}
                    showQuickView={false}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  const finalTotal = appliedCoupon ? total - appliedCoupon.discount : total

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-gray-500 hover:text-gray-700">
              Inicio
            </Link>
            <ChevronRightIcon className="w-4 h-4 text-gray-300" />
            <span className="text-gray-900 font-medium">Carrito</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Carrito de compras
            </h1>
            <p className="text-gray-600">
              {getTotalItems()} artículo{getTotalItems() !== 1 ? 's' : ''} en tu carrito
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              Seguir comprando
            </button>
            
            <button
              onClick={handleClearCart}
              className="text-red-600 hover:text-red-700 text-sm font-medium transition-colors"
            >
              Vaciar carrito
            </button>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-yellow-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        <div className="lg:grid lg:grid-cols-3 lg:gap-8">
          {/* Cart items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Productos ({getTotalItems()})
                </h2>
                
                {isLoading && (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-3"></div>
                    <span className="text-gray-600">Validando carrito...</span>
                  </div>
                )}

                <div className="space-y-4">
                  {items.map((item) => (
                    <CartItem 
                      key={`${item.product.id}-${item.addedAt}`}
                      item={item}
                      compact={false}
                      showControls={true}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Security badges */}
            <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className="w-5 h-5 text-green-600" />
                <span>Compra 100% segura</span>
              </div>
              <div className="flex items-center gap-2">
                <TruckIcon className="w-5 h-5 text-blue-600" />
                <span>Envío a toda Colombia</span>
              </div>
            </div>
          </div>

          {/* Order summary */}
          <div className="mt-8 lg:mt-0">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 sticky top-8">
              <div className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Resumen del pedido
                </h2>

                {/* Price breakdown */}
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">{formatPrice(subtotal)}</span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Envío:</span>
                    <span className="font-medium">
                      {shipping > 0 ? formatPrice(shipping) : 'Gratis'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">IVA (19%):</span>
                    <span className="font-medium">{formatPrice(tax)}</span>
                  </div>

                  {appliedCoupon && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Descuento ({appliedCoupon.code}):</span>
                      <span>-{formatPrice(appliedCoupon.discount)}</span>
                    </div>
                  )}
                  
                  <div className="border-t pt-3">
                    <div className="flex justify-between">
                      <span className="text-base font-semibold text-gray-900">Total:</span>
                      <span className="text-xl font-bold text-gray-900">
                        {formatPrice(finalTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Coupon code */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <TagIcon className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700">Código de descuento</span>
                  </div>
                  
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-green-800">
                          {appliedCoupon.code}
                        </span>
                        <span className="text-xs text-green-600">aplicado</span>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-green-600 hover:text-green-700 text-sm font-medium"
                      >
                        Quitar
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex">
                        <input
                          type="text"
                          placeholder="Ingresa tu código"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                        />
                        <button
                          onClick={handleApplyCoupon}
                          disabled={!couponCode.trim() || isApplyingCoupon}
                          className="px-4 py-2 bg-gray-100 text-gray-700 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
                        >
                          {isApplyingCoupon ? (
                            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            'Aplicar'
                          )}
                        </button>
                      </div>
                      
                      {couponError && (
                        <p className="text-xs text-red-600">{couponError}</p>
                      )}
                      
                      <p className="text-xs text-gray-500">
                        Códigos válidos: DESCUENTO10, BIENVENIDO, PRIMERACOMPRA
                      </p>
                    </div>
                  )}
                </div>

                {/* Free shipping notice */}
                {shipping > 0 && subtotal < 20000000 && (
                  <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-md">
                    <p className="text-sm text-blue-800">
                      🚚 ¡Agrega {formatPrice(20000000 - subtotal)} más para envío gratis!
                    </p>
                  </div>
                )}

                {/* Checkout button */}
                <button
                  onClick={handleCheckout}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 transition-colors font-medium text-base"
                >
                  Proceder al checkout
                </button>

                {/* Payment methods */}
                <div className="mt-4 text-center">
                  <p className="text-xs text-gray-500 mb-2">Métodos de pago aceptados:</p>
                  <div className="flex justify-center gap-2">
                    <div className="w-8 h-5 bg-gray-200 rounded text-xs flex items-center justify-center font-bold">VISA</div>
                    <div className="w-8 h-5 bg-gray-200 rounded text-xs flex items-center justify-center font-bold">MC</div>
                    <div className="w-8 h-5 bg-gray-200 rounded text-xs flex items-center justify-center font-bold">PSE</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Suggested products */}
        {featuredProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-xl font-bold text-gray-900 mb-8">
              También te puede interesar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.slice(0, 4).map(product => (
                <ProductCard 
                  key={product.id}
                  product={product}
                  showQuickView={false}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}