import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpIcon,
  ArrowDownIcon,
  EyeIcon,
  PencilIcon,
  PowerIcon,
  PhotoIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  LinkIcon,
  ShoppingBagIcon,
  CubeIcon
} from '@heroicons/react/24/outline'
import type { ProductWithRelations } from '../../services/supabase'

interface AdminProduct extends Omit<ProductWithRelations, 'brand' | 'category'> {
  brand: string
  category: string
  images: Array<{
    url: string
    alt_text: string
  }>
  total_sales?: number
  revenue?: number
  variants?: AdminProduct[]
  isVariant?: boolean
  parentProduct?: AdminProduct
}

interface SortConfig {
  field: keyof AdminProduct | 'revenue' | 'total_sales'
  direction: 'asc' | 'desc'
}

interface ProductTableWithVariantsProps {
  products: AdminProduct[]
  selectedProducts: string[]
  sortConfig: SortConfig
  onSort: (field: SortConfig['field']) => void
  onSelectProduct: (productId: string) => void
  onSelectAll: () => void
  onToggleProduct: (productId: string) => void
  onDeleteProduct: (productId: string) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
}

const ProductTableWithVariants: React.FC<ProductTableWithVariantsProps> = ({
  products,
  selectedProducts,
  sortConfig,
  onSort,
  onSelectProduct,
  onSelectAll,
  onToggleProduct,
  onDeleteProduct,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onPageChange
}) => {
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set())

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(cents / 100)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const getStockStatus = (product: AdminProduct) => {
    if (!product.track_inventory) {
      return { status: 'no-track', label: 'Sin seguimiento', color: 'text-gray-500' }
    }
    
    const stock = product.stock_quantity || 0
    
    if (stock === 0) {
      return { status: 'out', label: 'Agotado', color: 'text-red-600' }
    } else if (stock <= 5) {
      return { status: 'low', label: `${stock} (Bajo)`, color: 'text-orange-600' }
    } else if (stock <= 10) {
      return { status: 'medium', label: `${stock}`, color: 'text-yellow-600' }
    } else {
      return { status: 'good', label: `${stock}`, color: 'text-green-600' }
    }
  }

  const getSortIcon = (field: SortConfig['field']) => {
    if (sortConfig.field !== field) return null
    
    return sortConfig.direction === 'asc' ? (
      <ArrowUpIcon className="h-4 w-4" />
    ) : (
      <ArrowDownIcon className="h-4 w-4" />
    )
  }

  const toggleExpand = (productId: string) => {
    setExpandedProducts(prev => {
      const newSet = new Set(prev)
      if (newSet.has(productId)) {
        newSet.delete(productId)
      } else {
        newSet.add(productId)
      }
      return newSet
    })
  }

  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems)

  const renderProductRow = (product: AdminProduct, isVariant = false) => {
    const stockStatus = getStockStatus(product)
    const hasVariants = product.variants && product.variants.length > 0
    const isExpanded = expandedProducts.has(product.id)

    return (
      <React.Fragment key={product.id}>
        <tr className={`hover:bg-gray-50 ${isVariant ? 'bg-blue-50/30' : ''}`}>
          <td className="px-6 py-4">
            <div className={`flex items-center ${isVariant ? 'ml-8' : ''}`}>
              {hasVariants && !isVariant && (
                <button
                  onClick={() => toggleExpand(product.id)}
                  className="mr-2 p-1 hover:bg-gray-200 rounded"
                >
                  {isExpanded ? (
                    <ChevronDownIcon className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronRightIcon className="h-4 w-4 text-gray-500" />
                  )}
                </button>
              )}
              <input
                type="checkbox"
                checked={selectedProducts.includes(product.id)}
                onChange={() => onSelectProduct(product.id)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </div>
          </td>
          
          {/* Product Info */}
          <td className="px-6 py-4">
            <div className={`flex items-center space-x-3 ${isVariant ? 'ml-8' : ''}`}>
              {isVariant && (
                <div className="text-gray-400">
                  <CubeIcon className="h-4 w-4" />
                </div>
              )}
              <div className="flex-shrink-0 h-12 w-12">
                {product.images.length > 0 ? (
                  <img
                    src={product.images[0].url}
                    alt={product.images[0].alt_text}
                    className="h-12 w-12 object-cover rounded-md border"
                  />
                ) : (
                  <div className="h-12 w-12 bg-gray-200 rounded-md flex items-center justify-center">
                    <PhotoIcon className="h-6 w-6 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {product.commercial_name || product.name}
                  </p>
                  {product.variant_type === 'parent' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                      Padre
                    </span>
                  )}
                  {product.variant_type === 'variant' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      Variante
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  {product.technical_name || product.sku}
                </p>
                <p className="text-sm text-gray-500">{product.category}</p>
                {product.is_new && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    Nuevo
                  </span>
                )}
                {hasVariants && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    {product.variants.length} variante{product.variants.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </div>
          </td>
          
          {/* Color */}
          <td className="px-6 py-4">
            <span className="text-sm text-gray-900">
              {product.variant_attributes?.color || 'N/A'}
            </span>
          </td>
          
          {/* Size */}
          <td className="px-6 py-4">
            <span className="text-sm text-gray-900">
              {product.variant_attributes?.size || 'N/A'}
            </span>
          </td>
          
          {/* Brand */}
          <td className="px-6 py-4 text-sm text-gray-900">
            {typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}
          </td>
          
          {/* Price */}
          <td className="px-6 py-4">
            <div className="text-sm">
              {product.sale_price_cents ? (
                <div>
                  <span className="font-medium text-green-600">
                    {formatCurrency(product.sale_price_cents)}
                  </span>
                  <span className="text-gray-500 line-through ml-2">
                    {formatCurrency(product.price_cents)}
                  </span>
                </div>
              ) : (
                <span className="font-medium text-gray-900">
                  {formatCurrency(product.price_cents)}
                </span>
              )}
            </div>
          </td>
          
          {/* Stock */}
          <td className="px-6 py-4">
            <span className={`text-sm font-medium ${stockStatus.color}`}>
              {stockStatus.label}
            </span>
          </td>
          
          {/* Sales */}
          <td className="px-6 py-4">
            <div className="text-sm">
              <p className="font-medium text-gray-900">{product.total_sales || 0}</p>
              <p className="text-gray-500">{formatCurrency(product.revenue || 0)}</p>
            </div>
          </td>
          
          {/* Status */}
          <td className="px-6 py-4">
            <div className="flex items-center">
              {product.is_active ? (
                <>
                  <CheckCircleIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm text-green-700">Activo</span>
                </>
              ) : (
                <>
                  <XCircleIcon className="h-4 w-4 text-red-500 mr-2" />
                  <span className="text-sm text-red-700">Inactivo</span>
                </>
              )}
            </div>
          </td>
          
          {/* Updated */}
          <td className="px-6 py-4 text-sm text-gray-500">
            {formatDate(product.updated_at)}
          </td>
          
          {/* Actions */}
          <td className="px-6 py-4 text-right text-sm font-medium">
            <div className="flex items-center justify-end space-x-2">
              <Link
                to={`/product/${product.id}`}
                className="text-blue-600 hover:text-blue-700 p-1 rounded"
                title="Ver producto"
              >
                <EyeIcon className="h-4 w-4" />
              </Link>
              <Link
                to={`/admin/products/${product.id}/edit`}
                className="text-green-600 hover:text-green-700 p-1 rounded"
                title="Editar producto"
              >
                <PencilIcon className="h-4 w-4" />
              </Link>
              
              {isVariant && product.variant_parent_id && (
                <Link
                  to={`/admin/products/${product.variant_parent_id}/edit`}
                  className="text-purple-600 hover:text-purple-700 p-1 rounded"
                  title="Ir al padre"
                >
                  <LinkIcon className="h-4 w-4" />
                </Link>
              )}
              
              <button
                onClick={() => onToggleProduct(product.id)}
                className={`p-1 rounded transition-colors ${
                  product.is_active 
                    ? 'text-yellow-600 hover:text-yellow-700' 
                    : 'text-green-600 hover:text-green-700'
                }`}
                title={product.is_active ? 'Desactivar producto' : 'Activar producto'}
              >
                <PowerIcon className="h-4 w-4" />
              </button>
            </div>
          </td>
        </tr>
        
        {/* Render variants if expanded */}
        {hasVariants && isExpanded && product.variants.map(variant => 
          renderProductRow(variant, true)
        )}
      </React.Fragment>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={products.length > 0 && selectedProducts.length === products.length}
                  onChange={onSelectAll}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Producto
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Color
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Talla
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => onSort('brand')}
              >
                <div className="flex items-center space-x-1">
                  <span>Marca</span>
                  {getSortIcon('brand')}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => onSort('price_cents')}
              >
                <div className="flex items-center space-x-1">
                  <span>Precio</span>
                  {getSortIcon('price_cents')}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => onSort('stock_quantity')}
              >
                <div className="flex items-center space-x-1">
                  <span>Stock</span>
                  {getSortIcon('stock_quantity')}
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => onSort('total_sales')}
              >
                <div className="flex items-center space-x-1">
                  <span>Ventas</span>
                  {getSortIcon('total_sales')}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => onSort('updated_at')}
              >
                <div className="flex items-center space-x-1">
                  <span>Actualizado</span>
                  {getSortIcon('updated_at')}
                </div>
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {products.map(product => renderProductRow(product))}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <ShoppingBagIcon className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No se encontraron productos
          </h3>
          <p className="text-gray-600 mb-4">
            Intenta ajustar los filtros o sincroniza productos desde SIIGO
          </p>
          <Link
            to="/admin/products/siigo"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Ir a SIIGO
          </Link>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white px-6 py-3 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Mostrando {startIndex + 1} a {endIndex} de {totalItems} productos
          </div>
          <div className="flex space-x-1">
            <button
              onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => onPageChange(page)}
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  currentPage === page
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {page}
              </button>
            ))}
            
            <button
              onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProductTableWithVariants