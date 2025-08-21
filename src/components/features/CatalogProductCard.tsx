import React, { memo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  EyeIcon,
  HeartIcon,
  ShoppingCartIcon
} from '@heroicons/react/24/outline'
import { preloadProduct } from '../../hooks/useProductCache'
import { wishlistService } from '../../services/WishlistService'
import { useUserStore } from '../../stores/userStore'
import { toast } from 'react-hot-toast'
import LazyImage from '../ui/LazyImage'

interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  price_cents: number;
  sale_price_cents: number | null;
  brand_name: string;
  category_name: string;
  images: Array<{
    url: string;
    alt_text: string;
    image_type: string;
    display_order: number;
  }> | null;
  track_inventory: boolean;
  stock_quantity: number | null;
  is_new: boolean;
  is_active: boolean;
  specifications?: any;
  description?: string;
}

interface CatalogProductCardProps {
  product: CatalogProduct
  onAddToCart: (product: CatalogProduct) => void
  formatPrice: (priceCents: number) => string
  cartLoading: boolean
}

export const CatalogProductCard: React.FC<CatalogProductCardProps> = memo(({
  product,
  onAddToCart,
  formatPrice,
  cartLoading
}) => {
  const navigate = useNavigate()
  const { isAuthenticated } = useUserStore()
  const [wishlistLoading, setWishlistLoading] = useState(false)

  const handleProductClick = () => {
    navigate(`/producto/${product.slug}`)
  }

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onAddToCart(product)
  }

  const handleViewDetailsClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigate(`/producto/${product.slug}`)
  }

  const handleAddToWishlistClick = async (e: React.MouseEvent) => {
    e.stopPropagation()
    console.log('🔥 Wishlist button clicked for product:', product.id, product.name)
    
    if (!isAuthenticated()) {
      console.log('❌ User not authenticated')
      toast.error('Debes iniciar sesión para agregar productos a favoritos')
      navigate('/auth/login')
      return
    }

    console.log('✅ User authenticated, adding to wishlist...')
    setWishlistLoading(true)
    try {
      const result = await wishlistService.toggleWishlist(product.id)
      console.log('🔄 Wishlist service result:', result)
      
      if (result.success && result.data) {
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
      console.error('💥 Error toggling wishlist:', error)
      toast.error('Error al actualizar favoritos')
    } finally {
      setWishlistLoading(false)
      console.log('🏁 Wishlist operation finished')
    }
  }

  return (
    <div 
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden"
      onMouseEnter={() => preloadProduct(product.id)}
    >
      {/* Product Image */}
      <div className="relative cursor-pointer" onClick={handleProductClick}>
        <LazyImage
          src={product.images?.[0]?.url || '/api/placeholder/400/400'}
          alt={product.images?.[0]?.alt_text || product.name}
          className="w-full h-full"
          responsive="catalogGrid"
          aspectRatio="square"
        />
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {product.is_new && (
            <span className="bg-blue-600 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Nuevo
            </span>
          )}
          {product.sale_price_cents && (
            <span className="bg-red-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Oferta
            </span>
          )}
          {product.stock_quantity && product.stock_quantity <= 5 && (
            <span className="bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Últimas
            </span>
          )}
        </div>

        {/* Hover Actions */}
        <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center opacity-0 hover:opacity-100">
          <div className="flex gap-2">
            <button 
              onClick={handleViewDetailsClick}
              className="bg-white p-2 rounded-full hover:bg-blue-600 hover:text-white transition-colors"
              title="Ver detalles"
            >
              <EyeIcon className="h-5 w-5" />
            </button>
            <button 
              onClick={handleAddToWishlistClick}
              disabled={wishlistLoading}
              className="bg-white p-2 rounded-full hover:bg-red-500 hover:text-white disabled:opacity-50 transition-colors" 
              title="Agregar a favoritos"
            >
              {wishlistLoading ? (
                <div className="w-5 h-5 border-2 border-gray-300 border-t-red-500 rounded-full animate-spin"></div>
              ) : (
                <HeartIcon className="h-5 w-5" />
              )}
            </button>
            <button 
              onClick={handleAddToCartClick}
              disabled={cartLoading}
              className="bg-white p-2 rounded-full hover:bg-green-600 hover:text-white disabled:opacity-50 transition-colors"
              title="Agregar al carrito"
            >
              <ShoppingCartIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <div className="text-sm text-gray-500 mb-1">{product.brand_name}</div>
        <h3 
          className="font-semibold text-gray-900 mb-2 line-clamp-2 cursor-pointer hover:text-blue-600" 
          onClick={handleProductClick}
        >
          {product.name}
        </h3>
        
        {/* Category and Stock */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
            {product.category_name}
          </span>
          {product.stock_quantity && product.stock_quantity > 0 && (
            <span className="text-xs text-green-600">
              {product.stock_quantity} disponibles
            </span>
          )}
        </div>

        {/* Price */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg font-bold text-gray-900">
            {formatPrice(product.sale_price_cents || product.price_cents)}
          </span>
          {product.sale_price_cents && (
            <span className="text-sm text-gray-500 line-through">
              {formatPrice(product.price_cents)}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button 
            onClick={handleAddToCartClick}
            disabled={cartLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 px-4 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
          >
            {cartLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Agregando...
              </>
            ) : (
              <>
                <ShoppingCartIcon className="h-4 w-4" />
                Agregar al Carrito
              </>
            )}
          </button>
          <button 
            onClick={handleViewDetailsClick}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-md font-medium transition-colors"
          >
            Ver Detalles
          </button>
        </div>
      </div>
    </div>
  )
})

CatalogProductCard.displayName = 'CatalogProductCard'