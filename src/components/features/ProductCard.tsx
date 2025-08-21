import React, { useState, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { HeartIcon, ShoppingCartIcon, EyeIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { useCartStore } from '../../stores'
import { formatPrice, calculateDiscountPercentage } from '../../utils/formatters'
import type { ProductWithRelations } from '../../services'

interface ProductCardProps {
  product: ProductWithRelations
  showQuickView?: boolean
  className?: string
}

export const ProductCard = React.memo<ProductCardProps>(({ 
  product, 
  showQuickView = true,
  className = ''
}) => {
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  const { addItem, isLoading } = useCartStore()

  // Memoize expensive calculations to prevent re-computation on every render
  const { primaryImage, hoverImage, priceInfo, stockInfo } = useMemo(() => {
    // 🗑️ With hard delete, all images in DB are active
    const images = product.product_images
    
    const primaryImg = images.find(img => img.image_type === 'primary') 
      || images[0]
    const hoverImg = images.find(img => img.image_type === 'hover') 
      || images[1]

    const currentPrice = product.sale_price_cents || product.price_cents
    const originalPrice = product.sale_price_cents ? product.price_cents : null
    const discountPercentage = originalPrice 
      ? calculateDiscountPercentage(originalPrice, currentPrice)
      : 0

    const isOutOfStock = product.track_inventory && (product.stock_quantity || 0) <= 0
    const isLowStock = product.track_inventory && 
      product.stock_quantity !== null && 
      product.stock_quantity <= (product.low_stock_threshold || 5)

    return {
      primaryImage: primaryImg,
      hoverImage: hoverImg,
      priceInfo: {
        current: currentPrice,
        original: originalPrice,
        discountPercentage
      },
      stockInfo: {
        isOutOfStock,
        isLowStock
      }
    }
  }, [product])

  const handleAddToCart = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (stockInfo.isOutOfStock) return
    
    await addItem(product, 1)
  }, [stockInfo.isOutOfStock, addItem, product])

  const handleWishlistToggle = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    setIsWishlisted(!isWishlisted)
    // TODO: Integrate with wishlist service when implemented
  }, [isWishlisted])

  const handleQuickView = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // TODO: Implement quick view modal
    if (process.env.NODE_ENV === 'development') {
      console.log('Quick view:', product.slug)
    }
  }, [product.slug])


  return (
    <div 
      className={`group relative bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Link wrapper for the entire card */}
      <Link to={`/producto/${product.slug}`} className="block">
        {/* Image section */}
        <div className="relative aspect-square overflow-hidden rounded-t-lg bg-gray-100">
          {/* Main product image */}
          <img
            src={primaryImage?.url || '/placeholder-product.jpg'}
            alt={primaryImage?.alt_text || product.name}
            className={`
              absolute inset-0 w-full h-full object-cover object-center
              transition-opacity duration-300 ease-in-out
              ${isHovered && hoverImage ? 'opacity-0' : 'opacity-100'}
              ${imageLoaded ? 'opacity-100' : 'opacity-0'}
            `}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            loading="lazy"
          />

          {/* Hover image */}
          {hoverImage && (
            <img
              src={hoverImage.url}
              alt={hoverImage.alt_text || `${product.name} - Vista alternativa`}
              className={`
                absolute inset-0 w-full h-full object-cover object-center
                transition-opacity duration-300 ease-in-out
                ${isHovered ? 'opacity-100' : 'opacity-0'}
              `}
              loading="lazy"
            />
          )}

          {/* Loading skeleton */}
          {!imageLoaded && !imageError && (
            <div className="absolute inset-0 bg-gray-200 animate-pulse" />
          )}

          {/* Error state */}
          {imageError && (
            <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
              <div className="text-gray-400 text-center">
                <EyeIcon className="w-8 h-8 mx-auto mb-2" />
                <span className="text-sm">Imagen no disponible</span>
              </div>
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {product.is_new && (
              <span className="px-2 py-1 bg-blue-500 text-white text-xs font-medium rounded">
                Nuevo
              </span>
            )}
            {priceInfo.discountPercentage > 0 && (
              <span className="px-2 py-1 bg-red-500 text-white text-xs font-medium rounded">
                -{priceInfo.discountPercentage}%
              </span>
            )}
            {stockInfo.isLowStock && !stockInfo.isOutOfStock && (
              <span className="px-2 py-1 bg-yellow-500 text-white text-xs font-medium rounded">
                Últimas unidades
              </span>
            )}
            {stockInfo.isOutOfStock && (
              <span className="px-2 py-1 bg-gray-500 text-white text-xs font-medium rounded">
                Agotado
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            {/* Wishlist button */}
            <button
              onClick={handleWishlistToggle}
              className="p-2 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors"
              title={isWishlisted ? 'Quitar de favoritos' : 'Agregar a favoritos'}
            >
              {isWishlisted ? (
                <HeartSolidIcon className="w-4 h-4 text-red-500" />
              ) : (
                <HeartIcon className="w-4 h-4 text-gray-600" />
              )}
            </button>

            {/* Quick view button */}
            {showQuickView && (
              <button
                onClick={handleQuickView}
                className="p-2 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors"
                title="Vista rápida"
              >
                <EyeIcon className="w-4 h-4 text-gray-600" />
              </button>
            )}
          </div>

          {/* Add to cart overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              onClick={handleAddToCart}
              disabled={stockInfo.isOutOfStock || isLoading}
              className={`
                w-full py-2 px-4 rounded-md font-medium text-sm transition-colors
                flex items-center justify-center gap-2
                ${stockInfo.isOutOfStock 
                  ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }
              `}
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ShoppingCartIcon className="w-4 h-4" />
              )}
              {stockInfo.isOutOfStock ? 'Agotado' : 'Agregar al carrito'}
            </button>
          </div>
        </div>

        {/* Product info */}
        <div className="p-4">
          {/* Brand */}
          <p className="text-sm text-gray-500 mb-1">{typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}</p>

          {/* Product name */}
          <h3 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>

          {/* Specifications */}
          {product.specifications && (
            <div className="mb-2 text-xs text-gray-500">
              {product.specifications.genero && (
                <span className="mr-3 capitalize">{product.specifications.genero}</span>
              )}
              {product.specifications.forma && (
                <span className="mr-3 capitalize">{product.specifications.forma}</span>
              )}
            </div>
          )}

          {/* Price */}
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-gray-900">
              {formatPrice(priceInfo.current)}
            </span>
            {priceInfo.original && (
              <span className="text-sm text-gray-500 line-through">
                {formatPrice(priceInfo.original)}
              </span>
            )}
          </div>

          {/* Rating placeholder */}
          <div className="flex items-center mt-2">
            <div className="flex text-yellow-400">
              {[...Array(5)].map((_, i) => (
                <svg key={i} className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                </svg>
              ))}
            </div>
            <span className="text-xs text-gray-500 ml-1">(24)</span>
          </div>

          {/* Stock indicator */}
          {product.track_inventory && product.stock_quantity !== null && (
            <div className="mt-2">
              {stockInfo.isOutOfStock ? (
                <span className="text-xs text-red-600">Sin stock</span>
              ) : stockInfo.isLowStock ? (
                <span className="text-xs text-yellow-600">
                  Solo {product.stock_quantity} disponibles
                </span>
              ) : (
                <span className="text-xs text-green-600">En stock</span>
              )}
            </div>
          )}
        </div>
      </Link>
    </div>
  )
})