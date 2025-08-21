import React from 'react'
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline'
import type { InventoryFilters as IFilters, InventoryItem } from '../../types/inventory'

interface InventoryFiltersProps {
  filters: IFilters
  onFiltersChange: (filters: IFilters) => void
  brands: string[]
  categories: string[]
  suppliers: string[]
  showFilters: boolean
  onToggleFilters: () => void
}

const InventoryFilters: React.FC<InventoryFiltersProps> = ({
  filters,
  onFiltersChange,
  brands,
  categories,
  suppliers,
  showFilters,
  onToggleFilters
}) => {
  const handleFilterChange = <K extends keyof IFilters>(
    field: K,
    value: IFilters[K]
  ) => {
    onFiltersChange({ ...filters, [field]: value })
  }

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      brand: 'all',
      category: 'all',
      status: 'all',
      supplier: 'all',
      stockLevel: 'all'
    })
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search */}
        <div className="flex-1">
          <div className="relative">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por producto, marca, categoría, proveedor..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Filter Toggle for mobile */}
        <button
          onClick={onToggleFilters}
          className="lg:hidden flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
        >
          <FunnelIcon className="h-5 w-5" />
          Filtros
        </button>
      </div>

      {/* Filter Row */}
      <div className={`mt-4 grid grid-cols-1 lg:grid-cols-5 gap-4 ${showFilters ? 'block' : 'hidden lg:grid'}`}>
        {/* Brand Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Marca</label>
          <select
            value={filters.brand}
            onChange={(e) => handleFilterChange('brand', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {brands.map(brand => (
              <option key={brand} value={brand}>
                {brand === 'all' ? 'Todas las marcas' : brand}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
          <select
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category === 'all' ? 'Todas las categorías' : category}
              </option>
            ))}
          </select>
        </div>

        {/* Supplier Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Proveedor</label>
          <select
            value={filters.supplier}
            onChange={(e) => handleFilterChange('supplier', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {suppliers.map(supplier => (
              <option key={supplier} value={supplier}>
                {supplier === 'all' ? 'Todos los proveedores' : supplier}
              </option>
            ))}
          </select>
        </div>

        {/* Stock Level Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nivel de Stock</label>
          <select
            value={filters.stockLevel}
            onChange={(e) => handleFilterChange('stockLevel', e.target.value as IFilters['stockLevel'])}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Todos los niveles</option>
            <option value="good">Stock normal</option>
            <option value="low">Stock bajo</option>
            <option value="out">Agotado</option>
            <option value="overstock">Exceso de stock</option>
          </select>
        </div>

        {/* Clear Filters */}
        <div className="flex items-end">
          <button
            onClick={clearFilters}
            className="w-full px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Limpiar Filtros
          </button>
        </div>
      </div>
    </div>
  )
}

export default React.memo(InventoryFilters)