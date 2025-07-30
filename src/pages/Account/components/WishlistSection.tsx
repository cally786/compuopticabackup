import React, { memo } from 'react'
import { Link } from 'react-router-dom'
import { HeartIcon, ShoppingBagIcon, TrashIcon } from '@heroicons/react/24/outline'
import type { WishlistItem } from '../types'
import { formatCurrency, formatDate, CSS_CLASSES } from '../utils'
import { useWishlistActions } from '../hooks'

interface WishlistSectionProps {
  wishlist: WishlistItem[]
  setWishlist: React.Dispatch<React.SetStateAction<WishlistItem[]>>
}

export const WishlistSection: React.FC<WishlistSectionProps> = memo(({ wishlist, setWishlist }) => {
  const { handleRemoveFromWishlist, handleAddToCart } = useWishlistActions()

  return (
    <div className={CSS_CLASSES.card}>
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Mis Favoritos</h2>
        <p className="text-gray-600">Productos que te interesan</p>
      </div>
      <div className="p-6">
        {wishlist.length === 0 ? (
          <EmptyWishlist />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist.map((item) => (
              <WishlistItemCard
                key={item.id}
                item={item}
                onRemove={() => handleRemoveFromWishlist(item.id, setWishlist)}
                onAddToCart={() => handleAddToCart(item.productId)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
})

const EmptyWishlist: React.FC = () => (
  <div className="text-center py-12">
    <HeartIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
    <h3 className="text-lg font-semibold text-gray-900 mb-2">
      No tienes productos favoritos
    </h3>
    <p className="text-gray-600 mb-4">
      Explora nuestro catálogo y agrega productos que te gusten
    </p>
    <Link
      to="/catalog"
      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
    >
      <ShoppingBagIcon className="h-5 w-5 mr-2" />
      Ver Catálogo
    </Link>
  </div>
)

interface WishlistItemCardProps {
  item: WishlistItem
  onRemove: () => void
  onAddToCart: () => void
}

const WishlistItemCard: React.FC<WishlistItemCardProps> = ({ item, onRemove, onAddToCart }) => {
  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="relative mb-4">
        <img
          src={item.productImage}
          alt={item.productName}
          className="w-full h-48 object-cover rounded-md"
        />
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-gray-900 bg-opacity-50 rounded-md flex items-center justify-center">
            <span className="text-white font-medium">No Disponible</span>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold text-gray-900 truncate">{item.productName}</h3>
        <p className="text-sm text-gray-600">{item.productBrand}</p>
        <div className="flex items-center space-x-2">
          {item.salePrice ? (
            <>
              <span className="font-semibold text-green-600">
                {formatCurrency(item.salePrice)}
              </span>
              <span className="text-sm text-gray-500 line-through">
                {formatCurrency(item.price)}
              </span>
            </>
          ) : (
            <span className="font-semibold text-gray-900">
              {formatCurrency(item.price)}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500">
          Agregado el {formatDate(item.addedAt)}
        </p>
      </div>
      <div className="flex space-x-2 mt-4">
        {item.isAvailable && (
          <button
            onClick={onAddToCart}
            className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
          >
            Agregar al Carrito
          </button>
        )}
        <button
          onClick={onRemove}
          className="px-3 py-2 text-red-600 hover:text-red-700 border border-red-300 rounded-md hover:bg-red-50 transition-colors"
          title="Remover de favoritos"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}