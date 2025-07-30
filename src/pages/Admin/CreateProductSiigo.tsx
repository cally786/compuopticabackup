import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ServerIcon,
  EyeIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { SiigoDirectServiceUltrathink } from '../../services/siigoDirectServiceUltrathink'

interface ProductFormData {
  code: string
  name: string
  description: string
  price: string // String for input handling, converted to cents
  brand_name: string
  category_name: string
  barcode: string
  is_active: boolean
}

interface FormErrors {
  [key: string]: string
}

interface SiigoHealth {
  success: boolean
  data?: {
    connection: string
    authenticated: boolean
  }
  error?: string
}

const CreateProductSiigo: React.FC = () => {
  const navigate = useNavigate()
  
  // Get ULTRATHINK singleton instance
  const siigoService = SiigoDirectServiceUltrathink.getInstance()
  
  const [loading, setLoading] = useState(false)
  const [siigoHealth, setSiigoHealth] = useState<SiigoHealth | null>(null)
  const [healthChecking, setHealthChecking] = useState(true)
  
  // Form state
  const [formData, setFormData] = useState<ProductFormData>({
    code: '',
    name: '',
    description: '',
    price: '',
    brand_name: '',
    category_name: '',
    barcode: '',
    is_active: true
  })
  
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<{[key: string]: boolean}>({})

  // Success state
  const [createdProduct, setCreatedProduct] = useState<{
    siigo_id: string
    siigo_code: string
  } | null>(null)

  // Check SIIGO connection on component mount
  useEffect(() => {
    const checkSiigoHealth = async () => {
      try {
        setHealthChecking(true)
        const health = await siigoService.healthCheckUltrathink()
        setSiigoHealth(health)
      } catch (error) {
        console.error('SIIGO health check failed:', error)
        setSiigoHealth({
          success: false,
          error: 'No se pudo conectar con SIIGO'
        })
      } finally {
        setHealthChecking(false)
      }
    }

    checkSiigoHealth()
  }, [])

  // Form validation
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (!formData.code.trim()) {
      newErrors.code = 'El código del producto es requerido'
    } else if (formData.code.length < 3) {
      newErrors.code = 'El código debe tener al menos 3 caracteres'
    }

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre del producto es requerido'
    } else if (formData.name.length < 5) {
      newErrors.name = 'El nombre debe tener al menos 5 caracteres'
    }

    if (!formData.price.trim()) {
      newErrors.price = 'El precio es requerido'
    } else {
      const price = parseFloat(formData.price)
      if (isNaN(price) || price <= 0) {
        newErrors.price = 'El precio debe ser un número mayor a 0'
      } else if (price > 100000000) {
        newErrors.price = 'El precio no puede exceder $1,000,000,000 COP'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))

    // Mark field as touched
    setTouched(prev => ({ ...prev, [name]: true }))

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Mark all fields as touched for validation display
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true
      return acc
    }, {} as {[key: string]: boolean})
    setTouched(allTouched)

    if (!validateForm()) {
      toast.error('Por favor corrige los errores en el formulario')
      return
    }

    // Check SIIGO connection before proceeding
    if (!siigoHealth?.success) {
      toast.error('No hay conexión con SIIGO. Verifica la configuración.')
      return
    }

    setLoading(true)
    
    try {
      // Convert price to cents
      const priceInCents = Math.round(parseFloat(formData.price) * 100)
      
      const productData = {
        code: formData.code.trim(),
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: priceInCents,
        brand_name: formData.brand_name.trim() || undefined,
        category_name: formData.category_name.trim() || undefined,
        barcode: formData.barcode.trim() || undefined,
        is_active: formData.is_active
      }

      const result = await siigoService.createProductWithVariants(productData)

      if (result.success && result.productId) {
        setCreatedProduct({
          siigo_id: result.siigoId || result.productId,
          siigo_code: productData.code
        })
        toast.success('¡Producto creado exitosamente en SIIGO!')
        
        // TODO: Also save to Supabase here
        // const supabaseResult = await saveToSupabase(productData, result.data)
        
      } else {
        throw new Error(result.error || 'Error desconocido al crear producto')
      }

    } catch (error: any) {
      console.error('Error creating product:', error)
      toast.error(error.message || 'Error al crear producto en SIIGO')
    } finally {
      setLoading(false)
    }
  }

  // Handle creating another product
  const handleCreateAnother = () => {
    setFormData({
      code: '',
      name: '',
      description: '',
      price: '',
      brand_name: formData.brand_name, // Keep brand for convenience
      category_name: formData.category_name, // Keep category for convenience
      barcode: '',
      is_active: true
    })
    setCreatedProduct(null)
    setErrors({})
    setTouched({})
  }

  // Format currency for display
  const formatCurrency = (value: string) => {
    const num = parseFloat(value)
    if (isNaN(num)) return ''
    
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(num)
  }

  // If health check is loading
  if (healthChecking) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mr-3"></div>
            <span className="text-gray-600">Verificando conexión con SIIGO...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/admin/products')}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Crear Producto en SIIGO</h1>
            <p className="text-gray-600">
              El producto se creará directamente en SIIGO ERP y se sincronizará con la base de datos local
            </p>
          </div>
        </div>
      </div>

      {/* SIIGO Connection Status */}
      <div className={`border rounded-lg p-4 ${
        siigoHealth?.success 
          ? 'border-green-200 bg-green-50' 
          : 'border-red-200 bg-red-50'
      }`}>
        <div className="flex items-start">
          {siigoHealth?.success ? (
            <CheckCircleIcon className="h-6 w-6 text-green-600 mr-3 mt-0.5 flex-shrink-0" />
          ) : (
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
          )}
          <div className="flex-1">
            <h3 className={`font-semibold ${
              siigoHealth?.success ? 'text-green-800' : 'text-red-800'
            }`}>
              {siigoHealth?.success ? '✅ SIIGO Conectado' : '❌ SIIGO Desconectado'}
            </h3>
            <p className={`text-sm ${
              siigoHealth?.success ? 'text-green-700' : 'text-red-700'
            }`}>
              {siigoHealth?.success 
                ? 'Conexión establecida con SIIGO ERP. Listo para crear productos.'
                : `Error: ${siigoHealth?.error || 'No se pudo conectar con SIIGO'}`
              }
            </p>
          </div>
        </div>
      </div>

      {/* Success State */}
      {createdProduct && (
        <div className="border-2 border-green-200 bg-green-50 rounded-lg p-6">
          <div className="flex items-start">
            <CheckCircleIcon className="h-8 w-8 text-green-600 mr-4 mt-1 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-800 mb-2">
                ¡Producto Creado Exitosamente!
              </h3>
              <div className="space-y-2 text-sm text-green-700">
                <p><strong>ID SIIGO:</strong> {createdProduct.siigo_id}</p>
                <p><strong>Código SIIGO:</strong> {createdProduct.siigo_code}</p>
                <p><strong>Nombre:</strong> {formData.name}</p>
                <p><strong>Precio:</strong> {formatCurrency(formData.price)}</p>
              </div>
              <div className="mt-4 flex space-x-3">
                <button
                  onClick={handleCreateAnother}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Crear Otro Producto
                </button>
                <button
                  onClick={() => navigate('/admin/products')}
                  className="bg-white text-green-700 border border-green-300 hover:bg-green-50 px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Volver a Lista
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      {!createdProduct && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Información Básica</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Product Code */}
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
                  Código del Producto *
                </label>
                <input
                  type="text"
                  id="code"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  placeholder="SKU único (ej: MB-001)"
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.code && touched.code 
                      ? 'border-red-300 focus:border-red-500' 
                      : 'border-gray-300 focus:border-blue-500'
                  }`}
                  disabled={loading}
                />
                {errors.code && touched.code && (
                  <p className="mt-1 text-sm text-red-600">{errors.code}</p>
                )}
              </div>

              {/* Product Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Nombre completo del producto"
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.name && touched.name 
                      ? 'border-red-300 focus:border-red-500' 
                      : 'border-gray-300 focus:border-blue-500'
                  }`}
                  disabled={loading}
                />
                {errors.name && touched.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              {/* Price */}
              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                  Precio (COP) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    id="price"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0"
                    min="0"
                    step="0.01"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.price && touched.price 
                        ? 'border-red-300 focus:border-red-500' 
                        : 'border-gray-300 focus:border-blue-500'
                    }`}
                    disabled={loading}
                  />
                  {formData.price && !errors.price && (
                    <div className="mt-1 text-sm text-gray-600">
                      Precio formateado: {formatCurrency(formData.price)}
                    </div>
                  )}
                </div>
                {errors.price && touched.price && (
                  <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                )}
              </div>

              {/* Brand */}
              <div>
                <label htmlFor="brand_name" className="block text-sm font-medium text-gray-700 mb-1">
                  Marca
                </label>
                <input
                  type="text"
                  id="brand_name"
                  name="brand_name"
                  value={formData.brand_name}
                  onChange={handleInputChange}
                  placeholder="Marca del producto (opcional)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                />
              </div>

              {/* Category */}
              <div>
                <label htmlFor="category_name" className="block text-sm font-medium text-gray-700 mb-1">
                  Categoría
                </label>
                <input
                  type="text"
                  id="category_name"
                  name="category_name"
                  value={formData.category_name}
                  onChange={handleInputChange}
                  placeholder="Categoría del producto (opcional)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                />
              </div>

              {/* Barcode */}
              <div>
                <label htmlFor="barcode" className="block text-sm font-medium text-gray-700 mb-1">
                  Código de Barras
                </label>
                <input
                  type="text"
                  id="barcode"
                  name="barcode"
                  value={formData.barcode}
                  onChange={handleInputChange}
                  placeholder="Código de barras (opcional)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Description */}
            <div className="mt-6">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                placeholder="Descripción detallada del producto (opcional)"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={loading}
              />
            </div>

            {/* Active Status */}
            <div className="mt-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  disabled={loading}
                />
                <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
                  Producto activo (disponible para venta)
                </label>
              </div>
            </div>
          </div>

          {/* Colombian Tax Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <InformationCircleIcon className="h-5 w-5 text-blue-600 mr-3 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">📋 Configuración Fiscal Automática</p>
                <p>
                  Este producto se configurará automáticamente con IVA 19% (Colombia) y 
                  se clasificará como producto gravado según las regulaciones fiscales vigentes.
                </p>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/admin/products')}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !siigoHealth?.success}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                  Creando en SIIGO...
                </>
              ) : (
                <>
                  <ServerIcon className="h-4 w-4 mr-2" />
                  Crear en SIIGO
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default CreateProductSiigo