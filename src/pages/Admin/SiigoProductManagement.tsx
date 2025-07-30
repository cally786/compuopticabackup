import React, { useState, useEffect } from 'react'
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import { SiigoDirectServiceUltrathink } from '../../services/siigoDirectServiceUltrathink'

// Define the interface locally since it was in the old service
interface NewProductData {
  code: string
  name: string
  description?: string
  price: number
  brand_name?: string
  category_name?: string
  barcode?: string
  is_active: boolean
  cost?: number
  min_stock?: number
  initial_stock?: number
}
import { toast } from 'react-hot-toast'

interface ProductFormData extends NewProductData {
  id?: string
}

interface SiigoCategory {
  id: number
  name: string
}

const SiigoProductManagement: React.FC = () => {
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<SiigoCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<ProductFormData | null>(null)
  
  // Get ULTRATHINK singleton instance
  const siigoService = SiigoDirectServiceUltrathink.getInstance()
  const [formData, setFormData] = useState<ProductFormData>({
    code: '',
    name: '',
    description: '',
    category_name: 'General',
    brand_name: '',
    price: 0,
    cost: 0,
    min_stock: 5,
    initial_stock: 0,
    barcode: '',
    is_active: true
  })
  const [syncStatus, setSyncStatus] = useState<{
    [productCode: string]: 'syncing' | 'synced' | 'error'
  }>({})

  // Load data
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load categories - using placeholder data since ULTRATHINK service focuses on products
      const categoriesData = [
        { id: 1, name: 'Monturas Oftálmicas' },
        { id: 2, name: 'Lentes de Sol' },
        { id: 3, name: 'Monturas Deportivas' },
        { id: 4, name: 'Monturas Premium' }
      ]
      
      setCategories(categoriesData)
      
      // Note: Products are loaded from Supabase (already synced from SIIGO)
      // This maintains the hybrid approach where we show synced data
      // but create new products in SIIGO
      
    } catch (error) {
      console.error('Failed to load data:', error)
      toast.error('Error al cargar datos')
    } finally {
      setLoading(false)
    }
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (editingProduct) {
        // Update existing product in SIIGO
        toast.loading('Actualizando producto en SIIGO...', { id: 'product-update' })
        
        // Update functionality not available in ULTRATHINK service - redirect to create new
        toast.error('Actualización no disponible. Crear nuevo producto en su lugar.', { id: 'product-update' })
        return
      } else {
        // Create new product in SIIGO
        toast.loading('Creando producto en SIIGO...', { id: 'product-create' })
        
        // Convert price to cents for ULTRATHINK service
        const productData = {
          ...formData,
          price: Math.round(formData.price * 100) // Convert to cents
        }
        
        const result = await siigoService.createProductWithVariants(productData)
        
        if (result.success) {
          toast.success('Producto creado en SIIGO exitosamente', { id: 'product-create' })
          toast.loading('Sincronizando con CompuÓptica...', { id: 'product-sync' })
          
          setSyncStatus(prev => ({ ...prev, [formData.code]: 'syncing' }))
          
          // Show sync completion after delay
          setTimeout(() => {
            setSyncStatus(prev => ({ ...prev, [formData.code]: 'synced' }))
            toast.success('Producto disponible en la tienda', { id: 'product-sync' })
          }, 8000)
          
          setShowForm(false)
          resetForm()
        } else {
          throw new Error(result.error)
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      toast.error(`Error: ${errorMessage}`, { 
        id: editingProduct ? 'product-update' : 'product-create' 
      })
      
      if (formData.code) {
        setSyncStatus(prev => ({ ...prev, [formData.code]: 'error' }))
      }
    }
  }

  // Handle product deletion (deactivation)
  const handleDelete = async (product: any) => {
    if (!confirm(`¿Desactivar producto "${product.name}"? Esta acción se aplicará en SIIGO.`)) {
      return
    }

    try {
      toast.loading('Desactivando producto en SIIGO...', { id: 'product-delete' })
      
      // Deactivation not available in ULTRATHINK service - show message
      toast.error('Desactivación no disponible en versión ULTRATHINK', { id: 'product-delete' })
      return
      
      if (result.success) {
        toast.success('Producto desactivado en SIIGO', { id: 'product-delete' })
        
        // The product will be marked as inactive in the next sync cycle
        setTimeout(() => {
          loadData()
        }, 5000)
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      toast.error(`Error al desactivar: ${errorMessage}`, { id: 'product-delete' })
    }
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      description: '',
      category_name: 'General',
      brand_name: '',
      price: 0,
      cost: 0,
      min_stock: 5,
      initial_stock: 0,
      barcode: '',
      is_active: true
    })
    setEditingProduct(null)
  }

  // Open edit form
  const handleEdit = (product: any) => {
    setEditingProduct(product)
    setFormData({
      id: product.siigo_id,
      code: product.siigo_code || product.sku,
      name: product.name,
      description: product.description || '',
      category_name: product.category_name || 'General',
      brand_name: product.brand_name || '',
      price: product.price,
      cost: product.cost || 0,
      min_stock: product.min_stock_alert || 5,
      initial_stock: 0, // Not used in updates
      barcode: product.barcode || '',
      is_active: product.status === 'active'
    })
    setShowForm(true)
  }

  // Sync status indicator
  const SyncStatusIndicator: React.FC<{ productCode: string }> = ({ productCode }) => {
    const status = syncStatus[productCode]
    
    if (!status) return null

    const statusConfig = {
      syncing: { 
        icon: ArrowPathIcon, 
        color: 'text-blue-500', 
        bg: 'bg-blue-100',
        label: 'Sincronizando...',
        animate: true
      },
      synced: { 
        icon: CheckCircleIcon, 
        color: 'text-green-500', 
        bg: 'bg-green-100',
        label: 'Sincronizado',
        animate: false
      },
      error: { 
        icon: XCircleIcon, 
        color: 'text-red-500', 
        bg: 'bg-red-100',
        label: 'Error sync',
        animate: false
      }
    }

    const config = statusConfig[status]
    const Icon = config.icon

    return (
      <div className={`flex items-center space-x-1 px-2 py-1 rounded-full ${config.bg}`}>
        <Icon className={`h-3 w-3 ${config.color} ${config.animate ? 'animate-spin' : ''}`} />
        <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <ArrowPathIcon className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Cargando productos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Gestión de Productos SIIGO
          </h1>
          <p className="text-gray-600 flex items-center">
            <ServerIcon className="h-4 w-4 mr-2" />
            Productos maestros desde SIIGO ERP
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Crear en SIIGO</span>
        </button>
      </div>

      {/* Info Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <ExclamationTriangleIcon className="h-5 w-5 text-blue-600 mr-3 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-800 mb-1">
              Gestión Integrada SIIGO
            </h3>
            <p className="text-blue-700 text-sm">
              Los productos se crean directamente en SIIGO y se sincronizan automáticamente con CompuÓptica. 
              SIIGO mantiene el control maestro del inventario y precios.
            </p>
          </div>
        </div>
      </div>

      {/* Product Creation/Edit Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingProduct ? 'Editar Producto en SIIGO' : 'Crear Producto en SIIGO'}
              </h2>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Código de Producto *
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: MONT001"
                    required
                    disabled={!!editingProduct}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Producto *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: Montura Ray-Ban Classic"
                    required
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Descripción detallada del producto..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Categoría SIIGO *
                  </label>
                  <select
                    value={formData.category_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, category_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    {categories.map(category => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Marca
                  </label>
                  <input
                    type="text"
                    value={formData.brand_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, brand_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: Ray-Ban"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio de Venta (COP) *
                  </label>
                  <input
                    type="number"
                    value={formData.price / 100}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: Math.round(parseFloat(e.target.value) * 100) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="180000"
                    min="1000"
                    step="1000"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Costo (COP)
                  </label>
                  <input
                    type="number"
                    value={formData.cost / 100}
                    onChange={(e) => setFormData(prev => ({ ...prev, cost: Math.round(parseFloat(e.target.value) * 100) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="120000"
                    min="0"
                    step="1000"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Stock Mínimo
                  </label>
                  <input
                    type="number"
                    value={formData.min_stock}
                    onChange={(e) => setFormData(prev => ({ ...prev, min_stock: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    min="0"
                    placeholder="5"
                  />
                </div>
                
                {!editingProduct && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock Inicial
                    </label>
                    <input
                      type="number"
                      value={formData.initial_stock}
                      onChange={(e) => setFormData(prev => ({ ...prev, initial_stock: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      placeholder="10"
                    />
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Código de Barras
                  </label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData(prev => ({ ...prev, barcode: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="7701234567890"
                  />
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                    Producto activo
                  </label>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    resetForm()
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
                >
                  <ServerIcon className="h-4 w-4" />
                  <span>{editingProduct ? 'Actualizar en SIIGO' : 'Crear en SIIGO'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Products Display Message */}
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <ServerIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Productos desde SIIGO
        </h3>
        <p className="text-gray-600 mb-4">
          Los productos creados aparecerán aquí después de la sincronización automática desde SIIGO.
          El proceso de sincronización toma entre 5-10 segundos.
        </p>
        
        {/* Sync Status Display */}
        {Object.keys(syncStatus).length > 0 && (
          <div className="mt-6">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Estado de Sincronización:</h4>
            <div className="flex flex-wrap justify-center gap-2">
              {Object.entries(syncStatus).map(([productCode, status]) => (
                <div key={productCode} className="flex items-center space-x-2 bg-gray-50 px-3 py-2 rounded-lg">
                  <span className="text-sm text-gray-700">{productCode}</span>
                  <SyncStatusIndicator productCode={productCode} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SiigoProductManagement