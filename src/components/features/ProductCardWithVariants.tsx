import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { HeartIcon, ShoppingCartIcon, EyeIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { useCartStore } from '../../stores'
import { formatPrice, calculateDiscountPercentage } from '../../utils/formatters'
import { productCatalogService } from '../../services/ProductCatalogService'
import type { ProductWithRelations } from '../../services'

interface ProductCardWithVariantsProps {
  product: ProductWithRelations
  showQuickView?: boolean
  className?: string
}

export const ProductCardWithVariants = React.memo<ProductCardWithVariantsProps>(({ 
  product, 
  showQuickView = true,
  className = ''
}) => {
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [selectedVariant, setSelectedVariant] = useState<ProductWithRelations | null>(null)
  const [variants, setVariants] = useState<ProductWithRelations[]>([])
  const [loadingVariants, setLoadingVariants] = useState(false)

  const { addItem, isLoading } = useCartStore()

  // Load variants if this is a parent product
  useEffect(() => {
    if (product.variant_type === 'parent') {
      loadVariants()
    }
  }, [product.id, product.variant_type])

  const loadVariants = async () => {
    setLoadingVariants(true)
    try {
      const result = await productCatalogService.getProductWithVariants(product.id)
      if (!result.error && result.data) {
        setVariants(result.data.variants)
        // Select first variant by default if available
        if (result.data.variants.length > 0) {
          setSelectedVariant(result.data.variants[0])
        }
      }
    } catch (error) {
      console.error('Error loading variants:', error)
    } finally {
      setLoadingVariants(false)
    }
  }

  // Use selected variant or original product for display
  const displayProduct = selectedVariant || product

  // Memoize expensive calculations
  const { primaryImage, hoverImage, priceInfo, stockInfo } = useMemo(() => {
    const images = displayProduct.product_images || []
    
    const primaryImg = images.find(img => img.image_type === 'primary') || images[0]
    const hoverImg = images.find(img => img.image_type === 'hover') || images[1]

    const currentPrice = displayProduct.sale_price_cents || displayProduct.price_cents
    const originalPrice = displayProduct.sale_price_cents ? displayProduct.price_cents : null
    const discountPercentage = originalPrice 
      ? calculateDiscountPercentage(originalPrice, currentPrice)
      : 0

    const isOutOfStock = displayProduct.track_inventory && (displayProduct.stock_quantity || 0) <= 0
    const isLowStock = displayProduct.track_inventory && 
      displayProduct.stock_quantity !== null && 
      displayProduct.stock_quantity <= (displayProduct.low_stock_threshold || 5)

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
        isLowStock,
        quantity: displayProduct.stock_quantity
      }
    }
  }, [displayProduct])

  // Extract variant attributes for display
  const variantOptions = useMemo(() => {
    if (!variants.length) return null

    const colors = new Set<string>()
    const sizes = new Set<string>()

    variants.forEach(variant => {
      if (variant.variant_attributes?.color) {
        colors.add(variant.variant_attributes.color)
      }
      if (variant.variant_attributes?.size) {
        sizes.add(variant.variant_attributes.size)
      }
    })

    return {
      colors: Array.from(colors),
      sizes: Array.from(sizes)
    }
  }, [variants])

  const handleAddToCart = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (stockInfo.isOutOfStock) return
    
    await addItem(displayProduct, 1)
  }, [stockInfo.isOutOfStock, addItem, displayProduct])

  const handleWishlistToggle = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    setIsWishlisted(!isWishlisted)
  }, [isWishlisted])

  const handleQuickView = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    console.log('Quick view:', displayProduct.slug)
  }, [displayProduct.slug])

  const handleVariantSelect = (color?: string, size?: string) => {
    const variant = variants.find(v => {
      const matchColor = !color || v.variant_attributes?.color === color
      const matchSize = !size || v.variant_attributes?.size === size
      return matchColor && matchSize
    })
    
    if (variant) {
      setSelectedVariant(variant)
    }
  }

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
            alt={primaryImage?.alt_text || displayProduct.name}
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
              alt={hoverImage.alt_text || `${displayProduct.name} - Vista alternativa`}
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
            {variants.length > 0 && (
              <span className="px-2 py-1 bg-purple-500 text-white text-xs font-medium rounded">
                {variants.length + 1} variantes
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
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

          {/* Product name - Use parent name for consistency */}
          <h3 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
            {product.commercial_name || product.name}
          </h3>

          {/* Variant selectors */}
          {variantOptions && (
            <div className="mb-3 space-y-2" onClick={(e) => e.preventDefault()}>
              {/* Color selector */}
              {variantOptions.colors.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">Color:</span>
                  <div className="flex gap-1">
                    {variantOptions.colors.map(color => (
                      <button
                        key={color}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleVariantSelect(color, selectedVariant?.variant_attributes?.size)
                        }}
                        className={`
                          px-2 py-1 text-xs rounded border transition-colors
                          ${selectedVariant?.variant_attributes?.color === color
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-300 hover:border-gray-400'
                          }
                        `}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size selector */}
              {variantOptions.sizes.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">Talla:</span>
                  <div className="flex gap-1">
                    {variantOptions.sizes.map(size => (
                      <button
                        key={size}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleVariantSelect(selectedVariant?.variant_attributes?.color, size)
                        }}
                        className={`
                          px-2 py-1 text-xs rounded border transition-colors
                          ${selectedVariant?.variant_attributes?.size === size
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-300 hover:border-gray-400'
                          }
                        `}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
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

          {/* Selected variant info */}
          {selectedVariant && (
            <div className="mt-2 text-xs text-gray-500">
              SKU: {selectedVariant.sku}
            </div>
          )}

          {/* Stock indicator */}
          {displayProduct.track_inventory && stockInfo.quantity !== null && (
            <div className="mt-2">
              {stockInfo.isOutOfStock ? (
                <span className="text-xs text-red-600">Sin stock</span>
              ) : stockInfo.isLowStock ? (
                <span className="text-xs text-yellow-600">
                  Solo {stockInfo.quantity} disponibles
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

ProductCardWithVariants.displayName = 'ProductCardWithVariants'