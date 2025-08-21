import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { 
  AdjustmentsHorizontalIcon,
  FunnelIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { SearchBar } from '../../components/features/SearchBar'
import { FilterSidebar } from '../../components/features/FilterSidebar'
import { SortingControls } from '../../components/features/SortingControls'
import { ProductGrid } from '../../components/features/ProductGrid'
import { Pagination, MobilePagination } from '../../components/features/Pagination'
import { useProductStore } from '../../stores'

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  
  const {
    products,
    totalProducts,
    isLoading,
    hasActiveFilters,
    getActiveFiltersCount,
    clearFilters,
    setSearchQuery,
    searchQuery
  } = useProductStore()

  // Handle URL search params
  useEffect(() => {
    const query = searchParams.get('q')
    const category = searchParams.get('categoria')
    const brand = searchParams.get('marca')
    
    if (query && query !== searchQuery) {
      setSearchQuery(query)
    }
    
    // Handle category and brand filters from URL
    // This would be expanded to handle all filter types
    if (category || brand) {
      // Set filters based on URL params
      // Implementation would depend on how we want to handle URL state
    }
  }, [searchParams, searchQuery, setSearchQuery])

  // Update URL when search changes
  useEffect(() => {
    const currentQuery = searchParams.get('q')
    if (searchQuery && searchQuery !== currentQuery) {
      setSearchParams(prev => {
        const newParams = new URLSearchParams(prev)
        newParams.set('q', searchQuery)
        return newParams
      })
    } else if (!searchQuery && currentQuery) {
      setSearchParams(prev => {
        const newParams = new URLSearchParams(prev)
        newParams.delete('q')
        return newParams
      })
    }
  }, [searchQuery, searchParams, setSearchParams])

  const handleSearch = (query: string) => {
    // Search is handled by the store automatically
    // This could be used for additional analytics or tracking
  }

  const handleViewChange = (view: 'grid' | 'list') => {
    setViewMode(view)
    // Save preference to localStorage
    localStorage.setItem('compuoptica-catalog-view', view)
  }

  // Load view preference on mount
  useEffect(() => {
    const savedView = localStorage.getItem('compuoptica-catalog-view') as 'grid' | 'list'
    if (savedView) {
      setViewMode(savedView)
    }
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            {/* Page title */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Catálogo de productos
              </h1>
              <p className="text-gray-600">
                Encuentra las monturas perfectas para ti
              </p>
            </div>

            {/* Search bar */}
            <div className="mb-6">
              <SearchBar
                size="lg"
                onSearch={handleSearch}
                className="max-w-2xl"
              />
            </div>

            {/* Active filters summary */}
            {hasActiveFilters() && (
              <div className="mb-4 flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FunnelIcon className="w-4 h-4" />
                  <span>{getActiveFiltersCount()} filtro{getActiveFiltersCount() !== 1 ? 's' : ''} activo{getActiveFiltersCount() !== 1 ? 's' : ''}</span>
                </div>
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <XMarkIcon className="w-4 h-4" />
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="lg:grid lg:grid-cols-4 lg:gap-8">
          {/* Sidebar - Desktop */}
          <div className="hidden lg:block">
            <div className="sticky top-8">
              <FilterSidebar
                isOpen={true}
                onClose={() => {}}
              />
            </div>
          </div>

          {/* Main content area */}
          <div className="lg:col-span-3">
            {/* Mobile filter button and sorting */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setIsFilterOpen(true)}
                className="lg:hidden flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:border-gray-400 transition-colors bg-white"
              >
                <AdjustmentsHorizontalIcon className="w-5 h-5 text-gray-400" />
                <span className="text-sm font-medium text-gray-700">
                  Filtros
                  {getActiveFiltersCount() > 0 && (
                    <span className="ml-1 bg-blue-600 text-white text-xs rounded-full px-1.5 py-0.5">
                      {getActiveFiltersCount()}
                    </span>
                  )}
                </span>
              </button>

              <SortingControls
                showViewToggle={true}
                currentView={viewMode}
                onViewChange={handleViewChange}
              />
            </div>

            {/* Products grid */}
            <ProductGrid
              gridCols={viewMode === 'grid' ? 3 : 1}
              enableInfiniteScroll={false} // Disable for pagination
              className="mb-8"
            />

            {/* Pagination - Desktop */}
            <div className="hidden sm:block">
              <Pagination />
            </div>

            {/* Pagination - Mobile */}
            <div className="sm:hidden">
              <MobilePagination />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile filter sidebar */}
      <FilterSidebar
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
      />

      {/* Loading overlay */}
      {isLoading && products.length === 0 && (
        <div className="fixed inset-0 bg-white bg-opacity-75 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Cargando productos...</p>
          </div>
        </div>
      )}
    </div>
  )
}