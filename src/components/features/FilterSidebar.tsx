import React, { useState, useEffect } from 'react'
import { 
  FunnelIcon, 
  XMarkIcon, 
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline'
import { useProductStore } from '../../stores'
import type { ProductSearchFilters } from '../../services'

interface FilterSidebarProps {
  isOpen: boolean
  onClose: () => void
  className?: string
}

interface FilterSectionProps {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

const FilterSection: React.FC<FilterSectionProps> = ({ 
  title, 
  children, 
  defaultOpen = true 
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="border-b border-gray-200 pb-4 mb-4 last:border-b-0 last:pb-0 last:mb-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full text-left"
      >
        <h3 className="text-sm font-medium text-gray-900">{title}</h3>
        {isOpen ? (
          <ChevronUpIcon className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronDownIcon className="w-4 h-4 text-gray-400" />
        )}
      </button>
      
      {isOpen && (
        <div className="mt-3">
          {children}
        </div>
      )}
    </div>
  )
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({ 
  isOpen, 
  onClose, 
  className = '' 
}) => {
  const {
    filters,
    brands,
    categories,
    setFilters,
    clearFilters,
    hasActiveFilters,
    getActiveFiltersCount,
    loadBrands,
    loadCategories,
    isLoadingFilters
  } = useProductStore()

  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000000])
  const [tempFilters, setTempFilters] = useState<ProductSearchFilters>(filters)

  useEffect(() => {
    // Load brands and categories on mount
    if (brands.length === 0) loadBrands()
    if (categories.length === 0) loadCategories()
  }, [])

  useEffect(() => {
    // Sync temp filters with actual filters
    setTempFilters(filters)
    if (filters.priceRange) {
      setPriceRange(filters.priceRange)
    }
  }, [filters])

  const handleFilterChange = (key: keyof ProductSearchFilters, value: any) => {
    const newFilters = { ...tempFilters, [key]: value }
    setTempFilters(newFilters)
    setFilters(newFilters) // Apply immediately for better UX
  }

  const handlePriceRangeChange = (min: number, max: number) => {
    setPriceRange([min, max])
    handleFilterChange('priceRange', [min, max])
  }

  const handleBrandToggle = (brandId: string) => {
    const currentBrands = tempFilters.brandIds || []
    const newBrands = currentBrands.includes(brandId)
      ? currentBrands.filter(id => id !== brandId)
      : [...currentBrands, brandId]
    
    handleFilterChange('brandIds', newBrands)
  }

  const handleCategoryToggle = (categoryId: string) => {
    const currentCategories = tempFilters.categoryIds || []
    const newCategories = currentCategories.includes(categoryId)
      ? currentCategories.filter(id => id !== categoryId)
      : [...currentCategories, categoryId]
    
    handleFilterChange('categoryIds', newCategories)
  }

  const handleShapeToggle = (shape: string) => {
    const currentShapes = tempFilters.shapes || []
    const newShapes = currentShapes.includes(shape)
      ? currentShapes.filter(s => s !== shape)
      : [...currentShapes, shape]
    
    handleFilterChange('shapes', newShapes)
  }

  const handleClearFilters = () => {
    clearFilters()
    setPriceRange([0, 1000000])
  }

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  const frameShapes = [
    'rectangular', 'redonda', 'cuadrada', 'ovalada', 'cat-eye', 'aviador', 'deportiva'
  ]

  const genderOptions = [
    { value: 'hombre', label: 'Hombre' },
    { value: 'mujer', label: 'Mujer' },
    { value: 'unisex', label: 'Unisex' }
  ]

  const frameTypes = [
    { value: 'completo', label: 'Marco completo' },
    { value: 'semi-sin-marco', label: 'Semi sin marco' },
    { value: 'sin-marco', label: 'Sin marco' }
  ]

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-50 lg:z-auto
        w-80 lg:w-full bg-white lg:bg-transparent
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        overflow-y-auto lg:overflow-visible
        ${className}
      `}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 lg:hidden">
          <h2 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <FunnelIcon className="w-5 h-5" />
            Filtros
            {getActiveFiltersCount() > 0 && (
              <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-1">
                {getActiveFiltersCount()}
              </span>
            )}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Desktop header */}
        <div className="hidden lg:flex items-center justify-between mb-6">
          <h2 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <FunnelIcon className="w-5 h-5" />
            Filtros
            {getActiveFiltersCount() > 0 && (
              <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-1">
                {getActiveFiltersCount()}
              </span>
            )}
          </h2>
          {hasActiveFilters() && (
            <button
              onClick={handleClearFilters}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Limpiar todo
            </button>
          )}
        </div>

        {/* Filters content */}
        <div className="p-4 lg:p-0 space-y-6">
          {/* Price Range */}
          <FilterSection title="Precio">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span>{formatPrice(priceRange[0] * 100)}</span>
                <span>{formatPrice(priceRange[1] * 100)}</span>
              </div>
              
              <div className="relative">
                <input
                  type="range"
                  min={0}
                  max={1000000}
                  step={10000}
                  value={priceRange[0]}
                  onChange={(e) => handlePriceRangeChange(parseInt(e.target.value), priceRange[1])}
                  className="absolute w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <input
                  type="range"
                  min={0}
                  max={1000000}
                  step={10000}
                  value={priceRange[1]}
                  onChange={(e) => handlePriceRangeChange(priceRange[0], parseInt(e.target.value))}
                  className="absolute w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Mínimo"
                  value={priceRange[0]}
                  onChange={(e) => handlePriceRangeChange(parseInt(e.target.value) || 0, priceRange[1])}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
                <input
                  type="number"
                  placeholder="Máximo"
                  value={priceRange[1]}
                  onChange={(e) => handlePriceRangeChange(priceRange[0], parseInt(e.target.value) || 1000000)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
            </div>
          </FilterSection>

          {/* Brands */}
          <FilterSection title="Marcas">
            {isLoadingFilters ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {brands.map((brand) => (
                  <label key={brand.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempFilters.brandIds?.includes(brand.id) || false}
                      onChange={() => handleBrandToggle(brand.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{brand.name}</span>
                  </label>
                ))}
              </div>
            )}
          </FilterSection>

          {/* Categories */}
          <FilterSection title="Categorías">
            {isLoadingFilters ? (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {categories.map((category) => (
                  <label key={category.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempFilters.categoryIds?.includes(category.id) || false}
                      onChange={() => handleCategoryToggle(category.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{category.name}</span>
                  </label>
                ))}
              </div>
            )}
          </FilterSection>

          {/* Gender */}
          <FilterSection title="Género">
            <div className="space-y-2">
              {genderOptions.map((option) => (
                <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value={option.value}
                    checked={tempFilters.gender === option.value}
                    onChange={() => handleFilterChange('gender', option.value)}
                    className="border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="gender"
                  checked={!tempFilters.gender}
                  onChange={() => handleFilterChange('gender', undefined)}
                  className="border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Todos</span>
              </label>
            </div>
          </FilterSection>

          {/* Frame Type */}
          <FilterSection title="Tipo de marco">
            <div className="space-y-2">
              {frameTypes.map((type) => (
                <label key={type.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="frameType"
                    value={type.value}
                    checked={tempFilters.frameType === type.value}
                    onChange={() => handleFilterChange('frameType', type.value)}
                    className="border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{type.label}</span>
                </label>
              ))}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="frameType"
                  checked={!tempFilters.frameType}
                  onChange={() => handleFilterChange('frameType', undefined)}
                  className="border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Todos</span>
              </label>
            </div>
          </FilterSection>

          {/* Frame Shapes */}
          <FilterSection title="Forma del marco">
            <div className="space-y-2">
              {frameShapes.map((shape) => (
                <label key={shape} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tempFilters.shapes?.includes(shape) || false}
                    onChange={() => handleShapeToggle(shape)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 capitalize">{shape}</span>
                </label>
              ))}
            </div>
          </FilterSection>

          {/* Availability */}
          <FilterSection title="Disponibilidad">
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempFilters.inStock || false}
                  onChange={(e) => handleFilterChange('inStock', e.target.checked ? true : undefined)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Solo en stock</span>
              </label>
              
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempFilters.featured || false}
                  onChange={(e) => handleFilterChange('featured', e.target.checked ? true : undefined)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Solo destacados</span>
              </label>
            </div>
          </FilterSection>
        </div>

        {/* Mobile footer */}
        <div className="p-4 border-t border-gray-200 lg:hidden">
          {hasActiveFilters() && (
            <button
              onClick={handleClearFilters}
              className="w-full mb-3 py-2 text-center text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Limpiar todos los filtros
            </button>
          )}
          <button
            onClick={onClose}
            className="w-full bg-blue-600 text-white py-3 rounded-md font-medium hover:bg-blue-700 transition-colors"
          >
            Ver resultados
          </button>
        </div>
      </div>
    </>
  )
}