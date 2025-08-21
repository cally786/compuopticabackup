import React, { useEffect, useState } from 'react'
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { 
  HeartIcon, 
  ShoppingCartIcon, 
  ShareIcon,
  ArrowLeftIcon,
  StarIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { ProductImageGallery } from '../../components/features/ProductImageGallery'
import { ProductSpecifications } from '../../components/features/ProductSpecifications'
import { ProductCard } from '../../components/features/ProductCard'
import { useProductStore, useCartStore } from '../../stores'
import { useUserStore } from '../../stores/userStore'
import { wishlistService } from '../../services/WishlistService'
import { getMaterialDisplayText } from '../../types/database-products-materials'
import { toast } from 'react-hot-toast'
// Temporarily disabled for debugging
// import { useSEOAEOUltrathink } from '../../hooks/useSEOAEOUltrathink'

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [quantity, setQuantity] = useState(1)
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [selectedTab, setSelectedTab] = useState<'specs' | 'reviews'>('specs')

  const {
    currentProduct: product,
    relatedProducts,
    isLoadingProduct,
    isLoadingRelated,
    error,
    loadProduct,
    loadRelatedProducts,
    clearError
  } = useProductStore()

  const { addItem, isLoading: isAddingToCart } = useCartStore()
  const { isAuthenticated } = useUserStore()
  
  // ULTRATHINK: SEO/AEO optimization hook (temporarily disabled)
  // const { 
  //   optimizePage, 
  //   isOptimized, 
  //   optimizationScore,
  //   trackPageView 
  // } = useSEOAEOUltrathink()

  useEffect(() => {
    if (slug) {
      loadProduct(slug, true)
    }
  }, [slug, loadProduct])

  useEffect(() => {
    if (product) {
      loadRelatedProducts(product.id, 4)
      
      // Check if product is in wishlist
      if (isAuthenticated()) {
        checkWishlistStatus()
      } else {
        setIsWishlisted(false) // Reset wishlist status when user is not authenticated
      }
    }
  }, [product, isAuthenticated, loadRelatedProducts])

  const checkWishlistStatus = async () => {
    if (!product) return
    
    try {
      const result = await wishlistService.isProductInWishlist(product.id)
      if (result.success && result.data !== null) {
        setIsWishlisted(result.data)
        console.log('📋 Wishlist status checked:', product.name, '- In wishlist:', result.data)
      }
    } catch (error) {
      console.error('Error checking wishlist status:', error)
    }
  }

  // ULTRATHINK: Auto-optimize product page when product loads (temporarily disabled)
  // useEffect(() => {
  //   if (product && !isLoadingProduct) {
  //     const cityParam = searchParams.get('ciudad')
  //     const locationContext = cityParam && ['bogota', 'medellin', 'cali', 'barranquilla', 'cartagena'].includes(cityParam.toLowerCase()) 
  //       ? cityParam.charAt(0).toUpperCase() + cityParam.slice(1).toLowerCase()
  //       : undefined

  //     optimizePage({
  //       type: 'product',
  //       data: product,
  //       location: locationContext
  //     })

  //     // Track product view with enhanced data
  //     trackPageView({
  //       page: 'product',
  //       productId: product.id,
  //       productName: product.name,
  //       brand: product.brand?.name,
  //       category: product.category?.name,
  //       price: product.sale_price_cents || product.price_cents,
  //       location: locationContext,
  //       source: searchParams.get('utm_source') || 'direct'
  //     })
  //   }
  // }, [product, isLoadingProduct, searchParams, optimizePage, trackPageView])

  const handleAddToCart = async () => {
    if (!product) return
    
    const success = await addItem(product, quantity)
    if (success) {
      // Optional: Show success message or animation
    }
  }

  const handleWishlistToggle = async () => {
    console.log('🚨🚨🚨 WISHLIST TOGGLE FUNCTION CALLED!')
    
    if (!product) {
      console.log('❌ No product available')
      return
    }
    
    console.log('🔥 PRODUCT PAGE: Wishlist button clicked for product:', product.id, product.name)
    
    if (!isAuthenticated()) {
      console.log('❌ User not authenticated')
      toast.error('Debes iniciar sesión para agregar productos a favoritos')
      navigate('/auth/login')
      return
    }

    console.log('✅ User authenticated, toggling wishlist...')
    setWishlistLoading(true)
    try {
      const result = await wishlistService.toggleWishlist(product.id)
      console.log('🔄 PRODUCT PAGE: Wishlist service result:', result)
      
      if (result.success && result.data) {
        setIsWishlisted(result.data.isInWishlist)
        if (result.data.isInWishlist) {
          console.log('✅ Added to wishlist')
          toast.success(`${product.name} agregado a favoritos`)
        } else {
          console.log('✅ Removed from wishlist')
          toast.success(`${product.name} removido de favoritos`)
        }
      } else {
        console.log('❌ Error result:', result.error)
        toast.error(result.error?.message || 'Error al actualizar favoritos')
      }
    } catch (error) {
      console.error('💥 PRODUCT PAGE: Error toggling wishlist:', error)
      toast.error('Error al actualizar favoritos')
    } finally {
      setWishlistLoading(false)
      console.log('🏁 PRODUCT PAGE: Wishlist operation finished')
    }
  }

  const handleShare = async () => {
    if (navigator.share && product) {
      try {
        await navigator.share({
          title: product.name,
          text: `Mira estas monturas ${product.name} de ${typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}`,
          url: window.location.href
        })
      } catch (error) {
        // Fallback to copy URL
        copyUrlToClipboard()
      }
    } else {
      copyUrlToClipboard()
    }
  }

  const copyUrlToClipboard = () => {
    navigator.clipboard.writeText(window.location.href)
    // TODO: Show toast notification
  }

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  // Loading state
  if (isLoadingProduct) {
    return (
      <div className="min-h-screen bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ProductDetailSkeleton />
        </div>
      </div>
    )
  }

  // Error state
  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="text-red-500 mb-4">
            <XMarkIcon className="w-16 h-16 mx-auto" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Producto no encontrado
          </h1>
          <p className="text-gray-600 mb-6">
            {error || 'El producto que buscas no existe o ha sido eliminado.'}
          </p>
          <div className="space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Volver
            </button>
            <Link
              to="/catalogo"
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Ver catálogo
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const currentPrice = product.sale_price_cents || product.price_cents
  const originalPrice = product.sale_price_cents ? product.price_cents : null
  const discountPercentage = originalPrice 
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0

  const isOutOfStock = product.track_inventory && (product.stock_quantity || 0) <= 0
  const isLowStock = product.track_inventory && 
    product.stock_quantity !== null && 
    product.stock_quantity <= (product.low_stock_threshold || 5)

  // Debug log to verify component renders
  console.log('🔍 ProductDetailPage rendered for product:', product?.name, '- Button should be visible')

  return (
    <div className="min-h-screen bg-white">
      {/* ULTRATHINK: SEO optimization indicator (temporarily disabled) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-3 py-1 rounded-full text-xs">
          Product SEO: Disabled
        </div>
      )}

      {/* Breadcrumb */}
      <div className="bg-gray-50 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-gray-500 hover:text-gray-700">
              Inicio
            </Link>
            <span className="text-gray-300">/</span>
            <Link to="/catalogo" className="text-gray-500 hover:text-gray-700">
              Catálogo
            </Link>
            <span className="text-gray-300">/</span>
            <Link 
              to={`/catalogo?marca=${product.brand?.slug || ''}`}
              className="text-gray-500 hover:text-gray-700"
            >
              {typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}
            </Link>
            <span className="text-gray-300">/</span>
            <span className="text-gray-900 font-medium truncate">
              {product.name}
            </span>
          </nav>
        </div>
      </div>

      {/* Product detail */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6 transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5" />
          Volver
        </button>

        <div className="lg:grid lg:grid-cols-2 lg:gap-12">
          {/* Image gallery */}
          <div className="mb-8 lg:mb-0">
            <ProductImageGallery 
              images={product.product_images}
              productName={product.name}
            />
          </div>

          {/* Product info */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Link 
                  to={`/catalogo?marca=${product.brand?.slug || ''}`}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  {typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}
                </Link>
                {product.brand?.is_premium && (
                  <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">
                    Premium
                  </span>
                )}
              </div>
              
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {product.name}
              </h1>

              {/* Rating placeholder */}
              <div className="flex items-center gap-2 mb-4">
                <div className="flex text-yellow-400">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon key={i} className="w-5 h-5 fill-current" />
                  ))}
                </div>
                <span className="text-sm text-gray-600">(24 reseñas)</span>
              </div>

              {/* SKU */}
              <p className="text-sm text-gray-500">SKU: {product.sku}</p>
            </div>

            {/* Price */}
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold text-gray-900">
                  {formatPrice(currentPrice)}
                </span>
                {originalPrice && (
                  <>
                    <span className="text-xl text-gray-500 line-through">
                      {formatPrice(originalPrice)}
                    </span>
                    <span className="bg-red-100 text-red-800 text-sm px-2 py-1 rounded">
                      -{discountPercentage}%
                    </span>
                  </>
                )}
              </div>
              
              {/* Stock status */}
              <div className="flex items-center gap-2">
                {isOutOfStock ? (
                  <span className="flex items-center gap-1 text-red-600 text-sm">
                    <XMarkIcon className="w-4 h-4" />
                    Sin stock
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-green-600 text-sm">
                    <CheckIcon className="w-4 h-4" />
                    {isLowStock ? `Solo ${product.stock_quantity} disponibles` : 'En stock'}
                  </span>
                )}
              </div>
            </div>

            {/* Quick specs */}
            {product.specifications && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                {product.specifications.genero && (
                  <div>
                    <dt className="text-xs text-gray-500 uppercase tracking-wide">Género</dt>
                    <dd className="text-sm font-medium text-gray-900 capitalize">
                      {product.specifications.genero}
                    </dd>
                  </div>
                )}
                {product.specifications.forma && (
                  <div>
                    <dt className="text-xs text-gray-500 uppercase tracking-wide">Forma</dt>
                    <dd className="text-sm font-medium text-gray-900 capitalize">
                      {product.specifications.forma}
                    </dd>
                  </div>
                )}
                {product.specifications.material && (
                  <div>
                    <dt className="text-xs text-gray-500 uppercase tracking-wide">Material</dt>
                    <dd className="text-sm font-medium text-gray-900 capitalize">
                      {typeof product.specifications.material === 'string' 
                        ? product.specifications.material 
                        : getMaterialDisplayText(product.specifications.material)}
                    </dd>
                  </div>
                )}
                {product.specifications.color_marco && (
                  <div>
                    <dt className="text-xs text-gray-500 uppercase tracking-wide">Color</dt>
                    <dd className="text-sm font-medium text-gray-900 capitalize">
                      {product.specifications.color_marco}
                    </dd>
                  </div>
                )}
              </div>
            )}

            {/* Quantity and actions */}
            <div className="space-y-4">
              {/* Quantity selector */}
              <div className="flex items-center gap-4">
                <label htmlFor="quantity" className="text-sm font-medium text-gray-700">
                  Cantidad:
                </label>
                <div className="flex border border-gray-300 rounded-md">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="px-3 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    -
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={product.stock_quantity || undefined}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 px-3 py-2 text-center border-l border-r border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    disabled={product.stock_quantity ? quantity >= product.stock_quantity : false}
                    className="px-3 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || isAddingToCart}
                  className={`
                    flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-md font-medium transition-colors
                    ${isOutOfStock 
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                    }
                  `}
                >
                  {isAddingToCart ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <ShoppingCartIcon className="w-5 h-5" />
                  )}
                  {isOutOfStock ? 'Agotado' : 'Agregar al carrito'}
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    e.preventDefault()
                    console.log('🚨 BUTTON CLICK DETECTED - Raw click event fired!')
                    handleWishlistToggle()
                  }}
                  disabled={wishlistLoading}
                  className="p-3 border border-gray-300 rounded-md hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors z-10 relative"
                  title={isWishlisted ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                  style={{ pointerEvents: 'auto' }}
                >
                  {wishlistLoading ? (
                    <div className="w-5 h-5 border-2 border-gray-300 border-t-red-500 rounded-full animate-spin"></div>
                  ) : isWishlisted ? (
                    <HeartSolidIcon className="w-5 h-5 text-red-500" />
                  ) : (
                    <HeartIcon className="w-5 h-5 text-gray-600" />
                  )}
                </button>

                <button
                  onClick={handleShare}
                  className="p-3 border border-gray-300 rounded-md hover:border-gray-400 transition-colors"
                  title="Compartir producto"
                >
                  <ShareIcon className="w-5 h-5 text-gray-600" />
                </button>
              </div>
            </div>

            {/* Description */}
            {product.description && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Descripción</h3>
                <p className="text-gray-600 leading-relaxed">
                  {product.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-16">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setSelectedTab('specs')}
                className={`
                  py-2 px-1 border-b-2 font-medium text-sm transition-colors
                  ${selectedTab === 'specs'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                Especificaciones
              </button>
              <button
                onClick={() => setSelectedTab('reviews')}
                className={`
                  py-2 px-1 border-b-2 font-medium text-sm transition-colors
                  ${selectedTab === 'reviews'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                Reseñas (24)
              </button>
            </nav>
          </div>

          <div className="mt-8">
            {selectedTab === 'specs' ? (
              <ProductSpecifications product={product} />
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>Las reseñas se implementarán en una futura actualización.</p>
              </div>
            )}
          </div>
        </div>

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">
              Productos relacionados
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map(relatedProduct => (
                <ProductCard 
                  key={relatedProduct.id}
                  product={relatedProduct}
                  showQuickView={false}
                />
              ))}
            </div>
          </div>
        )}

        {/* ULTRATHINK: Product-specific FAQ for AEO optimization */}
        <div className="mt-16 bg-gray-50 rounded-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Preguntas Frecuentes sobre {product.name}
          </h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Cuánto cuesta {product.name}?
              </h3>
              <p className="text-gray-600">
                {product.name} de {product.brand?.name || ''} tiene un precio de {formatPrice(currentPrice)} 
                con envío gratis incluido en Colombia.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿{product.name} tiene garantía?
              </h3>
              <p className="text-gray-600">
                Sí, todas las monturas {product.brand?.name || ''} incluyendo {product.name} tienen 
                garantía de 12 meses por defectos de fabricación.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Está disponible en Colombia?
              </h3>
              <p className="text-gray-600">
                Sí, {product.name} está disponible en CompuÓptica con entrega a toda Colombia 
                en 2-5 días hábiles según tu ubicación.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Qué incluye la compra?
              </h3>
              <p className="text-gray-600">
                La compra incluye las monturas {product.name}, estuche protector, paño de limpieza, 
                garantía oficial y envío gratis a tu dirección.
              </p>
            </div>
          </div>
        </div>

        {/* ULTRATHINK: Voice search optimization - Hidden content for AEO */}
        <div className="sr-only" role="complementary" aria-label="Información para búsquedas por voz">
          <h2>{product.name} de {product.brand?.name || ''} cuesta {formatPrice(currentPrice)} en Colombia</h2>
          <p>Está disponible con envío gratis a toda Colombia</p>
          <p>Se puede comprar online en CompuÓptica</p>
          <p>Incluye garantía de doce meses por defectos de fabricación</p>
          <p>Envío gratis a Bogotá, Medellín, Cali, Barranquilla y otras ciudades</p>
          <p>Pago con tarjetas de crédito y débito colombianas</p>
          {product.specifications?.genero && (
            <p>Monturas para {product.specifications.genero}</p>
          )}
          {product.specifications?.forma && (
            <p>Forma {product.specifications.forma}</p>
          )}
          {product.specifications?.material && (
            <p>Material {typeof product.specifications.material === 'string' 
              ? product.specifications.material 
              : getMaterialDisplayText(product.specifications.material)}</p>
          )}
        </div>
      </div>
    </div>
  )
}

// Loading skeleton
const ProductDetailSkeleton: React.FC = () => {
  return (
    <div className="animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-32 mb-6" />
      <div className="lg:grid lg:grid-cols-2 lg:gap-12">
        <div className="aspect-square bg-gray-200 rounded-lg mb-8 lg:mb-0" />
        <div className="space-y-6">
          <div>
            <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
            <div className="h-8 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-32 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-16" />
          </div>
          <div>
            <div className="h-10 bg-gray-200 rounded w-40 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-24" />
          </div>
          <div className="h-20 bg-gray-200 rounded" />
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded w-20" />
            <div className="h-12 bg-gray-200 rounded" />
          </div>
          <div className="h-4 bg-gray-200 rounded w-full" />
          <div className="h-4 bg-gray-200 rounded w-2/3" />
        </div>
      </div>
    </div>
  )
}