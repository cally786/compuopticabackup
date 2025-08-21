import React, { memo } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'

interface FilterPanelProps {
  searchTerm: string
  selectedCategory: string
  selectedBrand: string
  priceRange: [number, number]
  categories: Array<{name: string, slug: string}>
  brands: Array<{name: string, slug: string}>
  onSearchChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onBrandChange: (value: string) => void
  onPriceRangeChange: (range: [number, number]) => void
  formatPrice: (priceCents: number) => string
  className?: string
}

export const FilterPanel: React.FC<FilterPanelProps> = memo(({
  searchTerm,
  selectedCategory,
  selectedBrand,
  priceRange,
  categories,
  brands,
  onSearchChange,
  onCategoryChange,
  onBrandChange,
  onPriceRangeChange,
  formatPrice,
  className = ''
}) => {
  return (
    <div className={`bg-white rounded-lg shadow-sm p-6 sticky top-8 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Filtros</h3>
      
      {/* Search */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Buscar
        </label>
        <div className="relative">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Buscar monturas..."
          />
        </div>
      </div>

      {/* Category */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Categoría
        </label>
        <select
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {categories.map(category => (
            <option key={category.slug} value={category.slug}>
              {category.slug === 'all' ? 'Todas las categorías' : category.name}
            </option>
          ))}
        </select>
      </div>

      {/* Brand */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Marca
        </label>
        <select
          value={selectedBrand}
          onChange={(e) => onBrandChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {brands.map(brand => (
            <option key={brand.slug} value={brand.slug}>
              {brand.slug === 'all' ? 'Todas las marcas' : brand.name}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Rango de precio
        </label>
        <div className="space-y-2">
          <input
            type="range"
            min="0"
            max="2000000"
            step="50000"
            value={priceRange[1]}
            onChange={(e) => onPriceRangeChange([priceRange[0], parseInt(e.target.value)])}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-600">
            <span>{formatPrice(priceRange[0])}</span>
            <span>{formatPrice(priceRange[1])}</span>
          </div>
        </div>
      </div>
    </div>
  )
})

FilterPanel.displayName = 'FilterPanel'