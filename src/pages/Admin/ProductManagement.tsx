import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ExclamationTriangleIcon,
  ServerIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { useProductManagement } from '../../hooks/useProductManagement'
import ProductFilters from '../../components/Admin/ProductFilters'
import ProductTable from '../../components/Admin/ProductTable'

const ProductManagement: React.FC = () => {
  const {
    products,
    allProducts,
    loading,
    error,
    selectedProducts,
    bulkActionLoading,
    filters,
    sortConfig,
    currentPage,
    itemsPerPage,
    brands,
    categories,
    setFilters,
    setCurrentPage,
    handleSort,
    handleSelectProduct,
    handleSelectAll,
    handleToggleProduct,
    handleBulkAction,
    loadProducts
  } = useProductManagement()

  const [showFilters, setShowFilters] = useState(false)

  // Calculate pagination data
  const totalItems = allProducts?.length || 0
  const totalPages = Math.ceil(totalItems / itemsPerPage)

  // Handle delete product
  const handleDeleteProduct = (productId: string) => {
    handleBulkAction('delete')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-10 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-3" />
            <div>
              <h3 className="font-semibold text-red-800 mb-2">Error al cargar productos</h3>
              <p className="text-red-700 mb-3">{error}</p>
              <button
                onClick={loadProducts}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Reintentar
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Productos</h1>
          <p className="text-gray-600">
            {totalItems} productos
          </p>
        </div>
        <Link
          to="/admin/products/siigo"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <ServerIcon className="h-5 w-5" />
          Crear en SIIGO
        </Link>
      </div>

      {/* SIIGO Integration Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start">
          <InformationCircleIcon className="h-6 w-6 text-blue-600 mr-3 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold text-blue-800 mb-2">
              🇨🇴 Integración SIIGO Activa
            </h3>
            <p className="text-blue-700 mb-3">
              Los productos ahora se gestionan desde <strong>SIIGO ERP</strong> como sistema maestro. 
              Esta lista muestra productos sincronizados desde SIIGO.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/admin/products/siigo"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
              >
                <ServerIcon className="h-4 w-4 mr-2" />
                Crear Producto en SIIGO
              </Link>
              <Link
                to="/admin/siigo"
                className="inline-flex items-center px-4 py-2 bg-white text-blue-700 text-sm border border-blue-300 rounded-md hover:bg-blue-50 transition-colors"
              >
                <InformationCircleIcon className="h-4 w-4 mr-2" />
                Ver Monitoreo SIIGO
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <ProductFilters
        filters={filters}
        onFiltersChange={setFilters}
        brands={brands}
        categories={categories}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
      />

      {/* Bulk Actions */}
      {selectedProducts.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-blue-900">
                {selectedProducts.length} producto(s) seleccionado(s)
              </span>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleBulkAction('activate')}
                  disabled={bulkActionLoading}
                  className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkActionLoading ? 'Procesando...' : 'Activar'}
                </button>
                <button
                  onClick={() => handleBulkAction('deactivate')}
                  disabled={bulkActionLoading}
                  className="px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkActionLoading ? 'Procesando...' : 'Desactivar'}
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  disabled={bulkActionLoading}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkActionLoading ? 'Procesando...' : 'Eliminar'}
                </button>
              </div>
            </div>
            <button
              onClick={() => setSelectedProducts([])}
              className="text-blue-700 hover:text-blue-800 text-sm"
            >
              Cancelar selección
            </button>
          </div>
        </div>
      )}

      {/* Products Table */}
      <ProductTable
        products={products}
        selectedProducts={selectedProducts}
        sortConfig={sortConfig}
        onSort={handleSort}
        onSelectProduct={handleSelectProduct}
        onSelectAll={handleSelectAll}
        onToggleProduct={handleToggleProduct}
        onDeleteProduct={handleDeleteProduct}
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  )
}

export default ProductManagement