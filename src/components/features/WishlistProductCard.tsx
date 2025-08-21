import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  TrashIcon,
  ShoppingBagIcon,
  EyeIcon,
  TagIcon,
  BuildingStorefrontIcon
} from '@heroicons/react/24/outline'
import { useWishlist } from '../../hooks/useWishlist'
import { useCartStore } from '../../stores/cartStore'
import { type WishlistProductDetails } from '../../services'
import { Button } from '../ui/Button'
import LazyImage from '../ui/LazyImage'
import { toast } from 'react-hot-toast'

interface WishlistProductCardProps {
  item: WishlistProductDetails
  onRemove?: (productId: string) => void
  compact?: boolean
}

const WishlistProductCard: React.FC<WishlistProductCardProps> = ({
  item,
  onRemove,
  compact = false
}) => {
  const { removeFromWishlist, updateItemNotes } = useWishlist({ showToasts: false })
  const { addToCart } = useCartStore()
  const [isRemoving, setIsRemoving] = useState(false)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [notes, setNotes] = useState(item.notes || '')

  // Format price
  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(cents / 100)
  }

  // Get current price (sale price if available, otherwise base price)
  const currentPrice = item.sale_price_cents || item.base_price_cents
  const isOnSale = item.sale_price_cents && item.sale_price_cents < item.base_price_cents

  // Get main product image
  const mainImage = Array.isArray(item.product_images) && item.product_images.length > 0
    ? item.product_images[0]
    : null

  // Handle remove from wishlist
  const handleRemove = async () => {
    setIsRemoving(true)
    try {
      const success = await removeFromWishlist(item.product_id)
      if (success) {
        toast.success('Producto eliminado de favoritos')
        onRemove?.(item.product_id)
      }
    } finally {
      setIsRemoving(false)
    }
  }

  // Handle add to cart
  const handleAddToCart = async () => {
    setIsAddingToCart(true)
    try {
      addToCart({
        id: item.product_id,
        name: item.product_name,
        price: currentPrice,
        image: mainImage?.url || '',
        slug: item.product_slug
      }, 1)
      toast.success('Producto agregado al carrito')
    } finally {
      setIsAddingToCart(false)
    }
  }

  // Handle notes update
  const handleNotesUpdate = async () => {
    const success = await updateItemNotes(item.product_id, notes)
    if (success) {
      toast.success('Notas actualizadas')
      setIsEditingNotes(false)
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (compact) {
    // Compact version for mobile or small spaces
    return (
      <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
        {/* Image */}
        <Link to={`/producto/${item.product_slug}`} className="flex-shrink-0">
          <LazyImage
            src={mainImage?.url || '/placeholder-product.jpg'}
            alt={item.product_name}
            className="w-16 h-16 object-cover rounded-md"
          />
        </Link>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <Link to={`/producto/${item.product_slug}`}>
            <h3 className="text-sm font-medium text-gray-900 truncate hover:text-blue-600">
              {item.product_name}
            </h3>
          </Link>
          <p className="text-sm text-gray-500 mt-1">
            {formatPrice(currentPrice)}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleAddToCart}
            disabled={isAddingToCart || item.stock_quantity <= 0}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors disabled:opacity-50"
            title="Agregar al carrito"
          >
            <ShoppingBagIcon className="h-4 w-4" />
          </button>
          <button
            onClick={handleRemove}
            disabled={isRemoving}
            className="p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50"
            title="Eliminar de favoritos"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-all duration-200 overflow-hidden group">
      {/* Image Container */}
      <div className="relative aspect-square overflow-hidden">
        <Link to={`/producto/${item.product_slug}`}>
          <LazyImage
            src={mainImage?.url || '/placeholder-product.jpg'}
            alt={item.product_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {/* Sale badge */}
        {isOnSale && (
          <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
            OFERTA
          </div>
        )}

        {/* Stock status */}
        {item.stock_quantity <= 0 && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="bg-white text-gray-900 px-3 py-1 rounded-full text-sm font-medium">
              Agotado
            </span>
          </div>
        )}

        {/* Quick actions overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200">
          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <Link
              to={`/producto/${item.product_slug}`}
              className="flex items-center justify-center w-8 h-8 bg-white/90 hover:bg-white rounded-full text-gray-700 hover:text-blue-600 transition-colors"
              title="Ver producto"
            >
              <EyeIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Brand and Category */}
        <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
          {item.brand_name && (
            <span className="flex items-center">
              <BuildingStorefrontIcon className="h-3 w-3 mr-1" />
              {item.brand_name}
            </span>
          )}
          {item.category_name && (
            <span className="flex items-center">
              <TagIcon className="h-3 w-3 mr-1" />
              {item.category_name}
            </span>
          )}
        </div>

        {/* Product Name */}
        <Link to={`/producto/${item.product_slug}`}>
          <h3 className="text-sm font-medium text-gray-900 hover:text-blue-600 transition-colors line-clamp-2 mb-2">
            {item.product_name}
          </h3>
        </Link>

        {/* Price */}
        <div className="flex items-center space-x-2 mb-3">
          <span className="text-lg font-bold text-gray-900">
            {formatPrice(currentPrice)}
          </span>
          {isOnSale && (
            <span className="text-sm text-gray-500 line-through">
              {formatPrice(item.base_price_cents)}
            </span>
          )}
        </div>

        {/* Notes */}
        <div className="mb-3">
          {isEditingNotes ? (
            <div className="space-y-2">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Agregar notas..."
                className="w-full p-2 text-xs border border-gray-300 rounded-md resize-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                rows={2}
              />
              <div className="flex space-x-2">
                <button
                  onClick={handleNotesUpdate}
                  className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 transition-colors"
                >
                  Guardar
                </button>
                <button
                  onClick={() => {
                    setIsEditingNotes(false)
                    setNotes(item.notes || '')
                  }}
                  className="text-xs bg-gray-300 text-gray-700 px-2 py-1 rounded hover:bg-gray-400 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingNotes(true)}
              className="w-full text-left text-xs text-gray-600 p-2 border border-dashed border-gray-300 rounded-md hover:border-gray-400 transition-colors"
            >
              {item.notes || 'Agregar notas...'}
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex space-x-2">
          <Button
            onClick={handleAddToCart}
            disabled={isAddingToCart || item.stock_quantity <= 0}
            variant="primary"
            size="sm"
            className="flex-1"
          >
            {isAddingToCart ? (
              <div className="flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Agregando...
              </div>
            ) : (
              <>
                <ShoppingBagIcon className="h-4 w-4 mr-1" />
                {item.stock_quantity <= 0 ? 'Agotado' : 'Al carrito'}
              </>
            )}
          </Button>
          
          <Button
            onClick={handleRemove}
            disabled={isRemoving}
            variant="secondary"
            size="sm"
            className="px-3"
          >
            {isRemoving ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <TrashIcon className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Added date */}
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Agregado el {formatDate(item.added_at)}
          </p>
        </div>
      </div>
    </div>
  )
}

export default WishlistProductCard