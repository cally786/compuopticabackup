import React, { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import {
  XMarkIcon,
  MagnifyingGlassIcon,
  CheckIcon
} from '@heroicons/react/24/outline'
import { productVariantService } from '../../services/ProductVariantService'
import type { ProductRow } from '../../types/database-products'

interface ProductWithRelations extends ProductRow {
  brand?: { name: string } | null
  category?: { name: string } | null
}

interface ProductSelectorModalProps {
  isOpen: boolean
  onClose: () => void
  currentProductId?: string
  onProductSelected: (product: ProductRow, isParent: boolean) => void
  mode: 'select-parent' | 'select-for-association'
  title: string
}

const ProductSelectorModal: React.FC<ProductSelectorModalProps> = ({
  isOpen,
  onClose,
  currentProductId,
  onProductSelected,
  mode,
  title
}) => {
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [products, setProducts] = useState<ProductWithRelations[]>([])
  const [selectedProduct, setSelectedProduct] = useState<ProductWithRelations | null>(null)
  const [associationMode, setAssociationMode] = useState<'as-parent' | 'as-variant'>('as-parent')

  // Load products when modal opens
  useEffect(() => {
    if (isOpen) {
      loadProducts()
    }
  }, [isOpen, searchTerm])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const excludeIds = currentProductId ? [currentProductId] : []
      const result = await productVariantService.getPotentialParentProducts(excludeIds, 50)
      
      if (result.error) {
        toast.error('Error al cargar productos')
        return
      }

      let filteredProducts = result.data || []
      
      // Filter by search term
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        filteredProducts = filteredProducts.filter(product => 
          product.commercial_name?.toLowerCase().includes(term) ||
          product.technical_name?.toLowerCase().includes(term) ||
          product.name.toLowerCase().includes(term) ||
          product.sku.toLowerCase().includes(term)
        )
      }

      setProducts(filteredProducts)
    } catch (error) {
      toast.error('Error al cargar productos')
    } finally {
      setLoading(false)
    }
  }

  const handleProductSelect = (product: ProductRow) => {
    setSelectedProduct(product)
  }

  const handleConfirmSelection = () => {
    if (!selectedProduct) return

    if (mode === 'select-for-association') {
      // For association mode, we need to determine who becomes parent
      const isParent = associationMode === 'as-parent'
      onProductSelected(selectedProduct, isParent)
    } else {
      // For parent selection mode
      onProductSelected(selectedProduct, true)
    }
    
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          {/* Search */}
          <div className="relative mb-6">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, SKU..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Association Mode Selection (only for association mode) */}
          {mode === 'select-for-association' && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-medium text-yellow-800 mb-3">
                ¿Cómo quieres asociar los productos?
              </h3>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="as-parent"
                    checked={associationMode === 'as-parent'}
                    onChange={(e) => setAssociationMode(e.target.value as 'as-parent' | 'as-variant')}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    El producto seleccionado será el <strong>producto padre</strong>, el actual será la variante
                  </span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="as-variant"
                    checked={associationMode === 'as-variant'}
                    onChange={(e) => setAssociationMode(e.target.value as 'as-parent' | 'as-variant')}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    El producto actual será el <strong>producto padre</strong>, el seleccionado será la variante
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Products List */}
          <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">Cargando productos...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                {searchTerm ? 'No se encontraron productos con ese criterio de búsqueda' : 'No hay productos disponibles'}
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedProduct?.id === product.id ? 'bg-blue-50 border-blue-200' : ''
                    }`}
                    onClick={() => handleProductSelect(product)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {selectedProduct?.id === product.id && (
                              <CheckIcon className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-gray-900 truncate">
                              {product.commercial_name || product.name}
                            </h4>
                            <p className="text-xs text-gray-500 font-mono">
                              {product.technical_name || product.name}
                            </p>
                            <div className="flex items-center space-x-4 mt-1">
                              <span className="text-xs text-gray-500">
                                SKU: {product.sku}
                              </span>
                              <span className="text-xs text-gray-500">
                                Tipo: {product.variant_type === 'parent' ? 'Con Variantes' : 'Independiente'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-500">
                          {product.brand && (
                            <div className="mb-1">{product.brand.name}</div>
                          )}
                          {product.category && (
                            <div className="text-xs">{product.category.name}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-md transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmSelection}
            disabled={!selectedProduct}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Seleccionar Producto
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductSelectorModal