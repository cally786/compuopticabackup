import React, { useEffect, useRef, useCallback } from 'react'
import { ProductCard } from './ProductCard'
import { useProductStore } from '../../stores'
import type { ProductWithRelations } from '../../services'

interface ProductGridProps {
  className?: string
  enableInfiniteScroll?: boolean
  showQuickView?: boolean
  gridCols?: 2 | 3 | 4 | 5
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  className = '',
  enableInfiniteScroll = true,
  showQuickView = true,
  gridCols = 4
}) => {
  const {
    products,
    isLoading,
    hasMore,
    error,
    loadProducts,
    loadMore,
    clearError
  } = useProductStore()

  const observer = useRef<IntersectionObserver | null>(null)
  
  // Cleanup observer on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (observer.current) {
        observer.current.disconnect()
        observer.current = null
      }
    }
  }, [])
  
  const lastProductElementRef = useCallback((node: HTMLDivElement) => {
    if (isLoading) return
    
    // Disconnect previous observer
    if (observer.current) {
      observer.current.disconnect()
    }
    
    // Only create new observer if we have a node and infinite scroll is enabled
    if (node && enableInfiniteScroll) {
      observer.current = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && hasMore) {
            loadMore()
          }
        },
        {
          rootMargin: '100px', // Load more when element is 100px from viewport
          threshold: 0.1
        }
      )
      
      observer.current.observe(node)
    }
  }, [isLoading, hasMore, enableInfiniteScroll, loadMore])

  useEffect(() => {
    // Load products on mount if none exist
    if (products.length === 0 && !isLoading) {
      loadProducts(true)
    }
    
    // Cleanup function to disconnect observer when products change
    return () => {
      if (observer.current) {
        observer.current.disconnect()
      }
    }
  }, [])

  const getGridClasses = () => {
    const baseClasses = 'grid gap-4 sm:gap-6'
    
    switch (gridCols) {
      case 2:
        return `${baseClasses} grid-cols-1 sm:grid-cols-2`
      case 3:
        return `${baseClasses} grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
      case 4:
        return `${baseClasses} grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`
      case 5:
        return `${baseClasses} grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`
      default:
        return `${baseClasses} grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`
    }
  }

  // Error state
  if (error && products.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="max-w-md mx-auto">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Error al cargar productos
          </h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={() => {
              clearError()
              loadProducts(true)
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Intentar de nuevo
          </button>
        </div>
      </div>
    )
  }

  // Empty state
  if (!isLoading && products.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="max-w-md mx-auto">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No se encontraron productos
          </h3>
          <p className="text-gray-500">
            Intenta ajustar los filtros de búsqueda o revisa más tarde.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      {/* Error banner (when there are products but error occurred during load more) */}
      {error && products.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="text-red-400 mr-3">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={clearError}
              className="text-red-400 hover:text-red-600"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Products grid */}
      <div className={getGridClasses()}>
        {products.map((product, index) => (
          <div
            key={product.id}
            ref={index === products.length - 1 ? lastProductElementRef : null}
          >
            <ProductCard 
              product={product}
              showQuickView={showQuickView}
            />
          </div>
        ))}

        {/* Loading skeleton */}
        {isLoading && (
          <>
            {Array.from({ length: gridCols * 2 }, (_, index) => (
              <ProductCardSkeleton key={`skeleton-${index}`} />
            ))}
          </>
        )}
      </div>

      {/* Load more button (fallback if infinite scroll disabled) */}
      {!enableInfiniteScroll && hasMore && !isLoading && (
        <div className="text-center mt-8">
          <button
            onClick={loadMore}
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors font-medium"
          >
            Ver más productos
          </button>
        </div>
      )}

      {/* End message */}
      {!hasMore && products.length > 0 && (
        <div className="text-center mt-8 py-4">
          <p className="text-gray-500">Has visto todos los productos disponibles</p>
        </div>
      )}
    </div>
  )
}

// Loading skeleton component
const ProductCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm animate-pulse">
      {/* Image skeleton */}
      <div className="aspect-square bg-gray-200 rounded-t-lg" />
      
      {/* Content skeleton */}
      <div className="p-4">
        {/* Brand */}
        <div className="h-3 bg-gray-200 rounded w-1/3 mb-2" />
        
        {/* Product name */}
        <div className="h-4 bg-gray-200 rounded w-full mb-1" />
        <div className="h-4 bg-gray-200 rounded w-2/3 mb-3" />
        
        {/* Specifications */}
        <div className="h-3 bg-gray-200 rounded w-1/2 mb-3" />
        
        {/* Price */}
        <div className="h-5 bg-gray-200 rounded w-1/4 mb-2" />
        
        {/* Rating */}
        <div className="flex items-center gap-1 mb-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="w-3 h-3 bg-gray-200 rounded" />
          ))}
          <div className="h-3 bg-gray-200 rounded w-8 ml-1" />
        </div>
        
        {/* Stock */}
        <div className="h-3 bg-gray-200 rounded w-1/3" />
      </div>
    </div>
  )
}