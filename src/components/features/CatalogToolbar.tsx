import React, { memo } from 'react'
import { FunnelIcon } from '@heroicons/react/24/outline'

interface CatalogToolbarProps {
  productsCount: number
  sortBy: string
  onSortChange: (value: string) => void
  onFiltersToggle: () => void
  showMobileFilterButton?: boolean
  className?: string
}

export const CatalogToolbar: React.FC<CatalogToolbarProps> = memo(({
  productsCount,
  sortBy,
  onSortChange,
  onFiltersToggle,
  showMobileFilterButton = true,
  className = ''
}) => {
  return (
    <div className={`bg-white rounded-lg shadow-sm p-4 mb-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 mb-4 sm:mb-0">
          {showMobileFilterButton && (
            <button
              onClick={onFiltersToggle}
              className="lg:hidden flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <FunnelIcon className="h-5 w-5" />
              Filtros
            </button>
          )}
          <span className="text-sm text-gray-600">
            {productsCount} productos encontrados
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">
            Ordenar por:
          </label>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="name">Nombre A-Z</option>
            <option value="price-low">Precio: Menor a Mayor</option>
            <option value="price-high">Precio: Mayor a Menor</option>
            <option value="rating">Mejor Calificación</option>
            <option value="newest">Más Nuevos</option>
          </select>
        </div>
      </div>
    </div>
  )
})

CatalogToolbar.displayName = 'CatalogToolbar'