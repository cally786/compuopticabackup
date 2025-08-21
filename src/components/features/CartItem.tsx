import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  TrashIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'
import { useCartStore } from '../../stores'
import type { CartItem as CartItemType } from '../../stores'

interface CartItemProps {
  item: CartItemType
  compact?: boolean
  showControls?: boolean
  className?: string
}

export const CartItem: React.FC<CartItemProps> = ({
  item,
  compact = false,
  showControls = true,
  className = ''
}) => {
  const [quantity, setQuantity] = useState(item.quantity)
  const [isUpdating, setIsUpdating] = useState(false)
  const [stockWarning, setStockWarning] = useState<string | null>(null)

  const { updateQuantity, removeItem } = useCartStore()

  const product = item.product
  // 🔍 Get first image (with hard delete, all images in DB are active)
  const primaryImage = product.product_images?.[0]

  // Debug log to see what data we're receiving
  console.log('🛒 CartItem product data:', {
    id: product.id,
    name: product.name,
    brand: product.brand,
    brands: product.brands,
    price_cents: product.price_cents,
    sale_price_cents: product.sale_price_cents,
    product_images: product.product_images
  })

  // Sync quantity with store
  useEffect(() => {
    setQuantity(item.quantity)
  }, [item.quantity])

  // Check stock availability
  useEffect(() => {
    if (product.track_inventory && product.stock_quantity !== null) {
      if (product.stock_quantity === 0) {
        setStockWarning('Producto agotado')
      } else if (quantity > product.stock_quantity) {
        setStockWarning(`Solo ${product.stock_quantity} disponibles`)
      } else if (product.stock_quantity <= (product.low_stock_threshold || 5)) {
        setStockWarning(`Últimas ${product.stock_quantity} unidades`)
      } else {
        setStockWarning(null)
      }
    }
  }, [product, quantity])

  const handleQuantityChange = async (newQuantity: number) => {
    if (newQuantity === quantity || newQuantity < 1) return

    setIsUpdating(true)
    const success = await updateQuantity(product.id, newQuantity, item.landingPagePrice)
    
    if (!success) {
      // Revert quantity if update failed
      setQuantity(item.quantity)
    }
    
    setIsUpdating(false)
  }

  const handleRemove = () => {
    console.warn('🗑️ Trying to remove item:', {
      productId: product.id,
      landingPagePrice: item.landingPagePrice,
      fullItem: item
    })
    removeItem(product.id, item.landingPagePrice)
  }

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  // Make sure we have valid prices (default to 0 if not available)
  // Priority: Landing Page Price > Sale Price > Regular Price
  const currentPrice = item.landingPagePrice || product.sale_price_cents || product.price_cents || 0
  const originalPrice = (item.landingPagePrice || product.sale_price_cents) && product.price_cents ? product.price_cents : null
  const itemTotal = currentPrice * quantity

  // Debug info for LP pricing
  console.warn('💰 CartItem FULL DEBUG:', {
    productName: product.name,
    'item.landingPagePrice': item.landingPagePrice,
    'typeof item.landingPagePrice': typeof item.landingPagePrice,
    sale_price_cents: product.sale_price_cents,
    price_cents: product.price_cents,
    currentPrice,
    originalPrice,
    fullItem: item
  })

  const isOutOfStock = product.track_inventory && (product.stock_quantity || 0) <= 0

  return (
    <div className={`
      flex gap-4 p-4 bg-white border border-gray-200 rounded-lg
      ${isOutOfStock ? 'opacity-60' : ''}
      ${className}
    `}>
      {/* Product image */}
      <div className={`flex-shrink-0 ${compact ? 'w-16 h-16' : 'w-20 h-20'}`}>
        <Link to={`/producto/${product.slug}`}>
          <img
            src={primaryImage?.thumbnail_url || primaryImage?.url || '/placeholder-product.jpg'}
            alt={product.name}
            className="w-full h-full object-cover rounded-md"
          />
        </Link>
      </div>

      {/* Product info */}
      <div className="flex-1 min-w-0">
        <div className="space-y-1">
          {/* Brand */}
          <p className={`text-gray-500 ${compact ? 'text-xs' : 'text-sm'}`}>
            {typeof product.brands === 'string' 
              ? product.brands 
              : product.brands?.name || (typeof product.brand === 'string' ? product.brand : product.brand?.name) || 'Sin marca'}
          </p>

          {/* Product name */}
          <Link 
            to={`/producto/${product.slug}`}
            className={`font-medium text-gray-900 hover:text-blue-600 transition-colors line-clamp-2 ${
              compact ? 'text-sm' : 'text-base'
            }`}
          >
            {product.name || product.display_name || 'Producto sin nombre'}
          </Link>

          {/* Specifications */}
          {product.specifications && !compact && (
            <div className="text-xs text-gray-500 space-x-3">
              {product.specifications.genero && (
                <span className="capitalize">{product.specifications.genero}</span>
              )}
              {product.specifications.color_marco && (
                <span className="capitalize">{product.specifications.color_marco}</span>
              )}
            </div>
          )}

          {/* Stock info */}
          {stockWarning && (
            <div className={`flex items-center gap-1 ${
              isOutOfStock ? 'text-red-600' : 'text-yellow-600'
            } ${compact ? 'text-xs' : 'text-sm'}`}>
              {isOutOfStock ? (
                <ExclamationTriangleIcon className="w-3 h-3" />
              ) : (
                <CheckCircleIcon className="w-3 h-3" />
              )}
              {stockWarning}
            </div>
          )}
          {product.track_inventory && product.stock_quantity !== null && (
            <div className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600`}>
              Stock: {product.stock_quantity}
            </div>
          )}

          {/* Price */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`font-semibold text-gray-900 ${compact ? 'text-sm' : 'text-base'}`}>
              {formatPrice(currentPrice)}
            </span>
            {originalPrice && (
              <span className={`text-gray-500 line-through ${compact ? 'text-xs' : 'text-sm'}`}>
                {formatPrice(originalPrice)}
              </span>
            )}
            {item.landingPagePrice && (
              <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                Precio especial
              </span>
            )}
          </div>

          {/* Quantity controls */}
          {showControls && (
            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center">
                {/* Quantity selector */}
                <div className="flex border border-gray-300 rounded">
                  <button
                    onClick={() => handleQuantityChange(quantity - 1)}
                    disabled={quantity <= 1 || isUpdating || isOutOfStock}
                    className="px-2 py-1 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={product.stock_quantity || undefined}
                    value={quantity}
                    onChange={(e) => {
                      const newQuantity = parseInt(e.target.value) || 1
                      setQuantity(newQuantity)
                    }}
                    onBlur={() => handleQuantityChange(quantity)}
                    disabled={isUpdating || isOutOfStock}
                    className="w-12 px-2 py-1 text-center text-sm border-l border-r border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50"
                  />
                  <button
                    onClick={() => handleQuantityChange(quantity + 1)}
                    disabled={
                      isUpdating || 
                      isOutOfStock ||
                      (product.stock_quantity ? quantity >= product.stock_quantity : false)
                    }
                    className="px-2 py-1 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    +
                  </button>
                </div>

                {/* Loading indicator */}
                {isUpdating && (
                  <div className="ml-2 w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                )}
              </div>

              {/* Remove button */}
              <button
                onClick={handleRemove}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                title="Eliminar del carrito"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Item total (compact view) */}
          {compact && (
            <div className="pt-1">
              <span className="text-sm font-semibold text-gray-900">
                Total: {formatPrice(itemTotal)}
              </span>
              {quantity > 1 && (
                <span className="text-xs text-gray-500 ml-1">
                  ({quantity} × {formatPrice(currentPrice)})
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Item total (full view) */}
      {!compact && (
        <div className="flex-shrink-0 text-right">
          <div className="font-semibold text-gray-900">
            {formatPrice(itemTotal)}
          </div>
          {quantity > 1 && (
            <div className="text-xs text-gray-500">
              {quantity} × {formatPrice(currentPrice)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
