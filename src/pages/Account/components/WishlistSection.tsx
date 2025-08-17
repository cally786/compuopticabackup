import React, { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  HeartIcon, 
  ShoppingBagIcon, 
  MagnifyingGlassIcon,
  Squares2X2Icon,
  ListBulletIcon
} from '@heroicons/react/24/outline'
import { useWishlist } from '../../../hooks/useWishlist'
import WishlistProductCard from '../../../components/features/WishlistProductCard'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'

interface WishlistSectionProps {
  // Props are now managed internally by the hook
}

export const WishlistSection: React.FC<WishlistSectionProps> = memo(() => {
  const { wishlist, wishlistCount, isLoading, error, clearWishlist, refreshWishlist } = useWishlist()
  
  // Local state for UI
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [isClearing, setIsClearing] = useState(false)

  // Filter wishlist based on search term
  const filteredWishlist = wishlist.filter(item =>
    item.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.brand_name && item.brand_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.category_name && item.category_name.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  // Handle clear wishlist
  const handleClearWishlist = async () => {
    if (window.confirm('¿Estás seguro de que quieres eliminar todos los productos de tu lista de favoritos?')) {
      setIsClearing(true)
      await clearWishlist()
      setIsClearing(false)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Mis Favoritos</h2>
            <p className="text-gray-600">
              {wishlistCount > 0 
                ? `${wishlistCount} producto${wishlistCount !== 1 ? 's' : ''} guardado${wishlistCount !== 1 ? 's' : ''}`
                : 'Productos que te interesan'
              }
            </p>
          </div>
          
          {wishlistCount > 0 && (
            <div className="flex items-center space-x-2">
              <Button
                onClick={refreshWishlist}
                variant="secondary"
                size="sm"
                disabled={isLoading}
              >
                Actualizar
              </Button>
              <Button
                onClick={handleClearWishlist}
                variant="secondary"
                size="sm"
                disabled={isClearing}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                {isClearing ? 'Limpiando...' : 'Limpiar todo'}
              </Button>
            </div>
          )}
        </div>

        {/* Search and filters */}
        {wishlistCount > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                type="text"
                placeholder="Buscar en favoritos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* View toggle */}
            <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title="Vista en cuadrícula"
              >
                <Squares2X2Icon className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title="Vista en lista"
              >
                <ListBulletIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">
              <p className="font-medium">Error al cargar favoritos</p>
              <p className="text-sm">{error}</p>
            </div>
            <Button onClick={refreshWishlist} variant="primary">
              Reintentar
            </Button>
          </div>
        ) : filteredWishlist.length === 0 ? (
          searchTerm ? (
            /* No search results */
            <div className="text-center py-12">
              <MagnifyingGlassIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No se encontraron productos
              </h3>
              <p className="text-gray-600 mb-4">
                No hay productos en tus favoritos que coincidan con "{searchTerm}"
              </p>
              <Button
                onClick={() => setSearchTerm('')}
                variant="secondary"
              >
                Limpiar búsqueda
              </Button>
            </div>
          ) : (
            /* Empty wishlist */
            <EmptyWishlist />
          )
        ) : (
          /* Wishlist items */
          <div className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              : 'space-y-4'
          }>
            {filteredWishlist.map((item) => (
              <WishlistProductCard
                key={item.wishlist_id}
                item={item}
                compact={viewMode === 'list'}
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
      Explora nuestro catálogo y agrega productos que te gusten usando el botón de corazón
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