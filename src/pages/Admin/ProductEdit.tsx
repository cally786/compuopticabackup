import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import {
  ArrowLeftIcon,
  PhotoIcon,
  XMarkIcon,
  PlusIcon,
  CloudArrowUpIcon,
  LinkIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import { productService } from '../../services/ProductService'
import { productVariantService } from '../../services/ProductVariantService'
import { imageUploadService } from '../../services/ImageUploadService'
import type { ProductWithRelations } from '../../services/supabase'
import type { ProductRow, VariantType } from '../../types/database-products'
import { generateVariantDescription } from '../../utils/productDisplay'
import {
  EYEWEAR_COLORS,
  EYEWEAR_SIZES,
  EYEWEAR_MATERIALS,
  EYEWEAR_STYLES,
  getColorByValue
} from '../../constants/eyewearVariants'
import type { MaterialComposition } from '../../types/database-products-materials'
import { createMaterialComposition, getMaterialDisplayText } from '../../types/database-products-materials'
import { validateEyewearConstants, validateEyewearData } from '../../utils/arrayValidation'
import MaterialSelector from '../../components/Admin/MaterialSelector'
import CreateVariantModal from '../../components/Admin/CreateVariantModal'
import ProductSelectorModal from '../../components/Admin/ProductSelectorModal'

interface ProductForm {
  technical_name: string
  commercial_name: string
  description: string
  short_description: string
  price_cents: number
  sale_price_cents: number | null
  brand: string
  category: string
  is_active: boolean
  is_featured: boolean
  is_new: boolean
  track_inventory: boolean
  stock_quantity: number | null
  variant_type: VariantType
  variant_attributes: Record<string, any>
  variant_parent_id: string | null
}

const ProductEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [product, setProduct] = useState<ProductWithRelations | null>(null)
  const [formData, setFormData] = useState<ProductForm>({
    technical_name: '',
    commercial_name: '',
    description: '',
    short_description: '',
    price_cents: 0,
    sale_price_cents: null,
    brand: '',
    category: '',
    is_active: true,
    is_featured: false,
    is_new: false,
    track_inventory: true,
    stock_quantity: 0,
    variant_type: 'standalone',
    variant_attributes: {},
    variant_parent_id: null
  })
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  
  // Variant-related states
  const [variants, setVariants] = useState<ProductRow[]>([])
  const [parentProduct, setParentProduct] = useState<ProductRow | null>(null)
  const [showCreateVariantModal, setShowCreateVariantModal] = useState(false)
  const [showProductSelectorModal, setShowProductSelectorModal] = useState(false)
  const [selectorMode, setSelectorMode] = useState<'select-parent' | 'select-for-association'>('select-parent')
  const [modificationRestrictions, setModificationRestrictions] = useState<{
    canModify: boolean
    reason?: string
    restrictions?: string[]
  }>({ canModify: true })

  // Load product data
  useEffect(() => {
    const loadProduct = async () => {
      if (!id) return

      setLoading(true)
      try {
        const result = await productService.getProductById(id)
        
        if (result.error || !result.data) {
          toast.error('Error al cargar el producto')
          navigate('/admin/products')
          return
        }

        const productData = result.data
        setProduct(productData)
        
        // Populate form data with migration logic
        const attributes = productData.variant_attributes || {}
        
        // Migration: Convert legacy material string to MaterialComposition
        let materialComposition = attributes.material_composition
        if (!materialComposition && attributes.material) {
          materialComposition = createMaterialComposition(attributes.material)
        }
        
        setFormData({
          technical_name: productData.technical_name || productData.name,
          commercial_name: productData.commercial_name || productData.name,
          description: productData.description || '',
          short_description: productData.short_description || '',
          price_cents: productData.price_cents,
          sale_price_cents: productData.sale_price_cents,
          brand: productData.brand?.name || '',
          category: productData.category?.name || '',
          is_active: productData.is_active,
          is_featured: productData.is_featured || false,
          is_new: productData.is_new || false,
          track_inventory: productData.track_inventory,
          stock_quantity: productData.stock_quantity,
          variant_type: productData.variant_type || 'standalone',
          variant_attributes: {
            ...attributes,
            material_composition: materialComposition
          },
          variant_parent_id: productData.variant_parent_id || null
        })

        // Load variant-related data
        await loadVariantData(productData)
        
        // Check modification restrictions
        await checkModificationRestrictions(productData.id)
      } catch (error) {
        toast.error('Error al cargar el producto')
        navigate('/admin/products')
      } finally {
        setLoading(false)
      }
    }

    loadProduct()
  }, [id, navigate])

  // ✅ Monitor variant_attributes changes for debugging (disabled in production)
  // useEffect(() => {
  //   if (process.env.NODE_ENV === 'development') {
  //     console.log(`🎯 formData.variant_attributes changed:`, formData.variant_attributes)
  //   }
  // }, [formData.variant_attributes])

  // ✅ Validate arrays on component mount (run once)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Validating eyewear constants...')
      validateEyewearConstants()
      validateEyewearData()
    }
  }, [])

  // ✅ Memoize material composition to prevent infinite re-renders
  const memoizedMaterialComposition = useMemo(() => 
    formData.variant_attributes.material_composition || null, 
    [formData.variant_attributes.material_composition]
  )

  // ✅ Memoize onChange handler to prevent MaterialSelector re-renders
  const handleMaterialCompositionChange = useCallback((composition: MaterialComposition) => {
    setFormData(prev => ({
      ...prev,
      variant_attributes: {
        ...prev.variant_attributes,
        material_composition: composition,
        material: composition.primary_material // Legacy compatibility
      }
    }))
  }, [])  // No dependencies - always stable

  // Load variant-related data (variants if parent, parent if variant)
  const loadVariantData = async (productData: ProductWithRelations) => {
    try {
      if (productData.variant_type === 'parent') {
        // Load variants for this parent product
        const variantsResult = await productVariantService.getVariantsByParent(productData.id)
        if (!variantsResult.error) {
          setVariants(variantsResult.data || [])
        }
      } else if (productData.variant_type === 'variant' && productData.variant_parent_id) {
        // Load parent product data
        const parentResult = await productService.getProductById(productData.variant_parent_id)
        if (!parentResult.error && parentResult.data) {
          setParentProduct(parentResult.data)
        }
      }
    } catch (error) {
      console.error('Error loading variant data:', error)
    }
  }

  // Check what modifications are allowed for this product
  const checkModificationRestrictions = async (productId: string) => {
    try {
      const result = await productVariantService.canModifyProduct(productId)
      if (!result.error && result.data) {
        setModificationRestrictions(result.data)
      }
    } catch (error) {
      console.error('Error checking modification restrictions:', error)
    }
  }

  // Handle variant creation
  const handleVariantCreated = (newVariant: ProductRow) => {
    setVariants(prev => [...prev, newVariant])
    toast.success('Variante creada exitosamente')
  }

  // Handle product selection for parent/association
  const handleProductSelected = async (selectedProduct: ProductRow, isParent: boolean) => {
    if (!product) return

    try {
      if (selectorMode === 'select-parent') {
        // Associate current product as variant of selected product
        const result = await productVariantService.associateAsVariant({
          variant_product_id: product.id,
          parent_product_id: selectedProduct.id
        })

        if (result.error) {
          toast.error(`Error al asociar como variante: ${result.error}`)
          return
        }

        toast.success('Producto asociado como variante exitosamente')
        navigate('/admin/products')
      } else if (selectorMode === 'select-for-association') {
        // Handle association based on isParent flag
        const variantId = isParent ? product.id : selectedProduct.id
        const parentId = isParent ? selectedProduct.id : product.id

        const result = await productVariantService.associateAsVariant({
          variant_product_id: variantId,
          parent_product_id: parentId
        })

        if (result.error) {
          toast.error(`Error al asociar productos: ${result.error}`)
          return
        }

        toast.success('Productos asociados exitosamente')
        
        // Reload product data to reflect changes
        if (id) {
          const updatedResult = await productService.getProductById(id)
          if (!updatedResult.error && updatedResult.data) {
            setProduct(updatedResult.data)
            await loadVariantData(updatedResult.data)
            await checkModificationRestrictions(updatedResult.data.id)
          }
        }
      }
    } catch (error) {
      toast.error('Error al procesar la asociación')
    }
  }

  const handleInputChange = (field: keyof ProductForm, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  // ✅ Fixed: Handler específico para variant_attributes que evita stale closures
  const handleVariantAttributeChange = (attribute: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      variant_attributes: {
        ...prev.variant_attributes,
        [attribute]: value
      }
    }))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setImageFiles(prev => [...prev, ...files])
  }

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!id || !product) return

    setSaving(true)
    try {
      const updateData = {
        technical_name: formData.technical_name,
        commercial_name: formData.commercial_name,
        name: formData.commercial_name, // Para compatibilidad
        description: formData.description,
        short_description: formData.short_description,
        price_cents: formData.price_cents,
        sale_price_cents: formData.sale_price_cents || null,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        is_new: formData.is_new,
        track_inventory: formData.track_inventory,
        stock_quantity: formData.track_inventory ? formData.stock_quantity : null,
        variant_type: formData.variant_type,
        variant_attributes: formData.variant_attributes,
        variant_parent_id: formData.variant_parent_id
      }

      const result = await productService.updateProduct(id, updateData)
      
      if (result.error) {
        toast.error('Error al actualizar el producto')
        return
      }

      // Process image uploads if there are new images
      if (imageFiles.length > 0) {
        setUploading(true)
        try {
          const uploadResult = await imageUploadService.uploadProductImages(
            id,
            imageFiles,
            {
              colorGroup: formData.variant_attributes.color || undefined,
              familyId: product.variant_parent_id || product.id,
              sharingStrategy: product.variant_type === 'variant' ? 'color' : 'none',
              isCatalogImage: true
            }
          )

          if (uploadResult.error) {
            toast.error(`Error al subir imágenes: ${uploadResult.error.message}`)
          } else {
            toast.success(`Producto actualizado con ${imageFiles.length} imágenes nuevas`)
          }
        } catch (error) {
          toast.error('Error al procesar las imágenes')
          console.error('Image upload error:', error)
        } finally {
          setUploading(false)
        }
      } else {
        toast.success('Producto actualizado correctamente')
      }

      navigate('/admin/products')
    } catch (error) {
      toast.error('Error al actualizar el producto')
    } finally {
      setSaving(false)
    }
  }

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(cents / 100)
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

  if (!product) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Producto no encontrado
        </h3>
        <Link
          to="/admin/products"
          className="text-blue-600 hover:text-blue-700"
        >
          Volver a productos
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to="/admin/products"
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Editar Producto</h1>
            <p className="text-gray-600">{product.commercial_name || product.name}</p>
            <p className="text-xs text-gray-500 font-mono">{product.technical_name || product.name}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Información Básica
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Técnico (Interno) *
                  </label>
                  <input
                    type="text"
                    value={formData.technical_name}
                    onChange={(e) => handleInputChange('technical_name', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                    placeholder="Ej: VOG-VO5211S-BLK-52"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Nombre técnico para inventario interno</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Comercial (Clientes) *
                  </label>
                  <input
                    type="text"
                    value={formData.commercial_name}
                    onChange={(e) => handleInputChange('commercial_name', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: Vogue VO5211S Elegance Black"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Nombre que verán los clientes en la tienda</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción Corta
                  </label>
                  <input
                    type="text"
                    value={formData.short_description}
                    onChange={(e) => handleInputChange('short_description', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Resumen breve del producto"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción Completa
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={4}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Descripción detallada del producto"
                  />
                </div>
              </div>
            </div>

            {/* Product Attributes */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Atributos del Producto
              </h3>
              
              {/* Info sobre herencia según tipo */}
              {formData.variant_type === 'variant' && parentProduct && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-sm text-blue-800">
                    🧬 <strong>Herencia:</strong> Como variante, estos atributos pueden heredarse del producto padre o ser únicos de esta variante.
                  </p>
                </div>
              )}
              {formData.variant_type === 'parent' && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-sm text-green-800">
                    👑 <strong>Producto Padre:</strong> Estos serán los atributos base que pueden heredar las variantes.
                  </p>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                {/* Color */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Color *
                  </label>
                  <select
                    value={formData.variant_attributes.color || ''}
                    onChange={(e) => {
                      if (process.env.NODE_ENV === 'development') {
                        console.log(`🎨 Color select changed:`, e.target.value)
                      }
                      e.preventDefault = undefined // ✅ Ensure event isn't prevented
                      handleVariantAttributeChange('color', e.target.value)
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Seleccionar color...</option>
                    {EYEWEAR_COLORS.map((color, index) => (
                      <option 
                        key={`color-${color.value}-${index}`} 
                        value={color.value}
                        data-testid={`color-option-${color.value}`}
                      >
                        {color.label}
                      </option>
                    ))}
                  </select>
                  {formData.variant_attributes.color && (
                    <div className="flex items-center mt-2 space-x-2">
                      <div className={`w-4 h-4 rounded-full ${getColorByValue(formData.variant_attributes.color)?.cssClass} ring-1 ring-gray-300`} />
                      <span className="text-xs text-gray-600">
                        {getColorByValue(formData.variant_attributes.color)?.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Talla */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Talla
                  </label>
                  <select
                    value={formData.variant_attributes.size || ''}
                    onChange={(e) => {
                      if (process.env.NODE_ENV === 'development') {
                        console.log(`📏 Size select changed:`, e.target.value)
                      }
                      e.preventDefault = undefined // ✅ Ensure event isn't prevented
                      handleVariantAttributeChange('size', e.target.value)
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Seleccionar talla...</option>
                    {EYEWEAR_SIZES.map((size, index) => (
                      <option 
                        key={`size-${size.value}-${index}`} 
                        value={size.value} 
                        title={size.description}
                        data-testid={`size-option-${size.value}`}
                      >
                        {size.label}
                      </option>
                    ))}
                  </select>
                  {formData.variant_attributes.size && (
                    <p className="text-xs text-gray-500 mt-1">
                      {EYEWEAR_SIZES.find(s => s.value === formData.variant_attributes.size)?.description}
                    </p>
                  )}
                </div>

                {/* Material Composition */}
                <div className="col-span-2">
                  <MaterialSelector
                    value={memoizedMaterialComposition}
                    onChange={handleMaterialCompositionChange}
                    required={false}
                  />
                </div>

                {/* Estilo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estilo
                  </label>
                  <select
                    value={formData.variant_attributes.style || ''}
                    onChange={(e) => handleVariantAttributeChange('style', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Seleccionar estilo...</option>
                    {EYEWEAR_STYLES.map(style => (
                      <option key={style.value} value={style.value} title={style.description}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                  {formData.variant_attributes.style && (
                    <p className="text-xs text-gray-500 mt-1">
                      {EYEWEAR_STYLES.find(s => s.value === formData.variant_attributes.style)?.description}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Preview del nombre final */}
              {(formData.variant_attributes.color || formData.variant_attributes.size || formData.variant_attributes.material_composition) && (
                <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
                  <h4 className="text-sm font-medium text-gray-900 mb-1">Vista Previa:</h4>
                  <p className="text-sm text-gray-600">
                    <strong>En carrito se mostrará:</strong> "{formData.commercial_name}
                    {formData.variant_attributes.color && ` ${getColorByValue(formData.variant_attributes.color)?.label || formData.variant_attributes.color}`}"
                  </p>
                  <div className="text-xs text-gray-500 mt-1 space-y-1">
                    <p>{generateVariantDescription({ variant_attributes: formData.variant_attributes } as ProductRow)}</p>
                    {formData.variant_attributes.material_composition && (
                      <p>
                        <strong>Material:</strong> {getMaterialDisplayText(formData.variant_attributes.material_composition)}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Precios
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio Regular *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.price_cents / 100}
                      onChange={(e) => handleInputChange('price_cents', Math.round(parseFloat(e.target.value) * 100))}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio de Oferta
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.sale_price_cents ? formData.sale_price_cents / 100 : ''}
                      onChange={(e) => {
                        const value = e.target.value
                        handleInputChange('sale_price_cents', value ? Math.round(parseFloat(value) * 100) : null)
                      }}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      placeholder="Opcional"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SKU and Variants */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                SKU y Variantes
              </h3>
              
              {/* Restriction Warning */}
              {!modificationRestrictions.canModify && modificationRestrictions.reason && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <div className="flex">
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400 mr-2" />
                    <div>
                      <p className="text-sm text-yellow-800">
                        <strong>Modificaciones Restringidas:</strong> {modificationRestrictions.reason}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de Producto
                  </label>
                  <select
                    value={formData.variant_type}
                    onChange={(e) => handleInputChange('variant_type', e.target.value)}
                    disabled={modificationRestrictions.restrictions?.includes('variant_type')}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  >
                    <option value="standalone">Producto Independiente</option>
                    <option value="parent">Producto con Variantes</option>
                    <option value="variant">Variante de Producto</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.variant_type === 'standalone' && 'Este producto funciona de forma independiente'}
                    {formData.variant_type === 'parent' && 'Este producto puede tener múltiples variantes (color, talla, etc.)'}
                    {formData.variant_type === 'variant' && 'Este producto es una variante de otro producto'}
                  </p>
                </div>

                {/* Parent Product Actions */}
                {formData.variant_type === 'parent' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                      <div>
                        <h4 className="text-sm font-medium text-green-900">Producto con Variantes</h4>
                        <p className="text-xs text-green-700">
                          {variants.length > 0 
                            ? `Este producto tiene ${variants.length} variante${variants.length === 1 ? '' : 's'}`
                            : 'Este producto puede tener variantes pero aún no tiene ninguna'
                          }
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          type="button"
                          onClick={() => setShowCreateVariantModal(true)}
                          className="inline-flex items-center px-3 py-1 text-xs font-medium text-white bg-green-600 hover:bg-green-700 rounded-md transition-colors"
                        >
                          <PlusIcon className="h-4 w-4 mr-1" />
                          Crear Variante
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectorMode('select-for-association')
                            setShowProductSelectorModal(true)
                          }}
                          className="inline-flex items-center px-3 py-1 text-xs font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-md transition-colors"
                        >
                          <LinkIcon className="h-4 w-4 mr-1" />
                          Asociar Existente
                        </button>
                      </div>
                    </div>

                    {/* Variants List */}
                    {variants.length > 0 && (
                      <div className="border rounded-md">
                        <div className="px-3 py-2 bg-gray-50 border-b">
                          <h5 className="text-sm font-medium text-gray-900">Variantes de este producto</h5>
                        </div>
                        <div className="divide-y divide-gray-200">
                          {variants.map((variant, index) => (
                            <div key={variant.id} className="p-3 hover:bg-gray-50">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h6 className="text-sm font-medium text-gray-900">
                                    {variant.commercial_name || variant.name}
                                  </h6>
                                  <p className="text-xs text-gray-500 font-mono">
                                    {variant.technical_name || variant.name}
                                  </p>
                                  <div className="flex items-center space-x-3 mt-1">
                                    <span className="text-xs text-gray-500">SKU: {variant.sku}</span>
                                    {variant.variant_attributes && Object.keys(variant.variant_attributes).length > 0 && (
                                      <div className="flex space-x-2">
                                        {Object.entries(variant.variant_attributes).map(([key, value]) => (
                                          value && (
                                            <span key={key} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                              {key}: {value}
                                            </span>
                                          )
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-medium text-gray-900">
                                    ${(variant.price_cents / 100).toLocaleString('es-CO')}
                                  </p>
                                  {variant.stock_quantity !== null && (
                                    <p className="text-xs text-gray-500">Stock: {variant.stock_quantity}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Variant Product Info */}
                {formData.variant_type === 'variant' && (
                  <div className="space-y-4">
                    {/* Parent Product Info */}
                    {parentProduct ? (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                        <h4 className="text-sm font-medium text-blue-900 mb-2">Producto Padre</h4>
                        <div className="text-sm text-blue-800">
                          <p className="font-medium">{parentProduct.commercial_name || parentProduct.name}</p>
                          <p className="text-xs font-mono text-blue-600">
                            {parentProduct.technical_name || parentProduct.name}
                          </p>
                        </div>
                      </div>
                    ) : !formData.variant_parent_id ? (
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-yellow-900">Sin Producto Padre</h4>
                            <p className="text-xs text-yellow-700">
                              Este producto está marcado como variante pero no tiene un producto padre asignado
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectorMode('select-parent')
                              setShowProductSelectorModal(true)
                            }}
                            className="inline-flex items-center px-3 py-1 text-xs font-medium text-yellow-700 bg-yellow-100 hover:bg-yellow-200 rounded-md transition-colors"
                          >
                            <LinkIcon className="h-4 w-4 mr-1" />
                            Seleccionar Padre
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {/* ✅ Atributos de este Producto (Solo lectura) */}
                    {Object.keys(formData.variant_attributes).length > 0 && (
                      <div className="bg-blue-50 p-3 rounded-md">
                        <h4 className="text-sm font-medium text-blue-900 mb-2">🔍 Atributos de Esta Variante</h4>
                        <div className="grid grid-cols-2 gap-3">
                          {formData.variant_attributes.color && (
                            <div>
                              <label className="block text-xs font-medium text-blue-700 mb-1">Color</label>
                              <div className="text-sm text-blue-800 font-medium bg-white px-2 py-1 rounded border">
                                {formData.variant_attributes.color}
                              </div>
                            </div>
                          )}
                          {formData.variant_attributes.size && (
                            <div>
                              <label className="block text-xs font-medium text-blue-700 mb-1">Talla</label>
                              <div className="text-sm text-blue-800 font-medium bg-white px-2 py-1 rounded border">
                                {formData.variant_attributes.size}
                              </div>
                            </div>
                          )}
                          {formData.variant_attributes.material && (
                            <div>
                              <label className="block text-xs font-medium text-blue-700 mb-1">Material</label>
                              <div className="text-sm text-blue-800 font-medium bg-white px-2 py-1 rounded border">
                                {formData.variant_attributes.material}
                              </div>
                            </div>
                          )}
                          {formData.variant_attributes.style && (
                            <div>
                              <label className="block text-xs font-medium text-blue-700 mb-1">Estilo</label>
                              <div className="text-sm text-blue-800 font-medium bg-white px-2 py-1 rounded border">
                                {formData.variant_attributes.style}
                              </div>
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-blue-600 mt-2">
                          ✅ Estos son los atributos de esta variante. Para modificarlos, usa el botón "Crear Variante" desde el producto padre.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Standalone Product Info */}
                {formData.variant_type === 'standalone' && (
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900">Producto Independiente</h4>
                        <p className="text-xs text-gray-600">
                          Este producto funciona de forma independiente y no tiene variantes
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectorMode('select-for-association')
                          setShowProductSelectorModal(true)
                        }}
                        className="inline-flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                      >
                        <LinkIcon className="h-4 w-4 mr-1" />
                        Asociar con Producto
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Inventory */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Inventario
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="track_inventory"
                    checked={formData.track_inventory}
                    onChange={(e) => handleInputChange('track_inventory', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="track_inventory" className="ml-2 text-sm text-gray-700">
                    Realizar seguimiento de inventario
                  </label>
                </div>

                {formData.track_inventory && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cantidad en Stock
                    </label>
                    <input
                      type="number"
                      value={formData.stock_quantity || ''}
                      onChange={(e) => handleInputChange('stock_quantity', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      placeholder="0"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Product Status */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Estado del Producto
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => handleInputChange('is_active', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
                    Producto activo
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_featured"
                    checked={formData.is_featured}
                    onChange={(e) => handleInputChange('is_featured', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_featured" className="ml-2 text-sm text-gray-700">
                    Producto destacado
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_new"
                    checked={formData.is_new}
                    onChange={(e) => handleInputChange('is_new', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_new" className="ml-2 text-sm text-gray-700">
                    Producto nuevo
                  </label>
                </div>
              </div>
            </div>

            {/* Product Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Información del Producto
              </h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Marca:</span>
                  <span className="ml-2 text-gray-600">{formData.brand}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Categoría:</span>
                  <span className="ml-2 text-gray-600">{formData.category}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">ID:</span>
                  <span className="ml-2 text-gray-600 font-mono text-xs">{product.id}</span>
                </div>
              </div>
            </div>

            {/* Product Images */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Imágenes del Producto
              </h3>
              
              
              {/* Upload New Images */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <div className="text-center">
                  <CloudArrowUpIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <label className="cursor-pointer">
                    <span className="text-sm font-medium text-blue-600 hover:text-blue-500">
                      Subir nuevas imágenes
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-gray-500 mt-1">
                    PNG, JPG, WEBP hasta 10MB cada una
                  </p>
                </div>
              </div>

              {/* Existing Images */}
              {product?.product_images && product.product_images.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Imágenes existentes ({product.product_images.length})
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {product.product_images
                      .filter(img => img.is_active)
                      .sort((a, b) => a.display_order - b.display_order)
                      .map((image, index) => (
                      <div key={image.id} className="relative group">
                        <img
                          src={image.url}
                          alt={image.alt_text || `Imagen ${index + 1}`}
                          className="w-full h-24 object-cover rounded-md border"
                        />
                        {image.is_primary && (
                          <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1 rounded">
                            Principal
                          </div>
                        )}
                        <div className="absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 rounded">
                          #{image.display_order}
                        </div>
                        {image.color_group && (
                          <div className="absolute top-1 right-1 bg-blue-500 text-white text-xs px-1 rounded">
                            {image.color_group}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    💡 Las imágenes existentes se mantienen. Las nuevas imágenes se agregarán.
                  </p>
                </div>
              )}
              
              {/* Preview New Images */}
              {imageFiles.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-700">Nuevas imágenes ({imageFiles.length})</h4>
                    {uploading && (
                      <div className="flex items-center text-blue-600">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-xs">Subiendo...</span>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {imageFiles.map((file, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Nueva imagen ${index + 1}`}
                          className={`w-full h-24 object-cover rounded-md border ${uploading ? 'opacity-50' : ''}`}
                        />
                        {!uploading && (
                          <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-md flex items-center justify-center">
                            <button 
                              onClick={() => removeImage(index)}
                              className="text-white hover:text-red-300"
                            >
                              <XMarkIcon className="h-5 w-5" />
                            </button>
                          </div>
                        )}
                        <div className="absolute bottom-1 left-1 bg-black bg-opacity-75 text-white text-xs px-1 rounded">
                          {(file.size / 1024 / 1024).toFixed(1)}MB
                        </div>
                        {uploading && (
                          <div className="absolute inset-0 bg-blue-500 bg-opacity-20 rounded-md flex items-center justify-center">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    💡 Las imágenes se subirán automáticamente al guardar el producto.
                  </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex flex-col space-y-3">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Guardando...' : uploading ? 'Subiendo imágenes...' : 'Guardar Cambios'}
                </button>
                
                <Link
                  to="/admin/products"
                  className="w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-md font-medium transition-colors"
                >
                  Cancelar
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Modals */}
      {product && (
        <>
          <CreateVariantModal
            isOpen={showCreateVariantModal}
            onClose={() => setShowCreateVariantModal(false)}
            parentProduct={product}
            onVariantCreated={handleVariantCreated}
          />

          <ProductSelectorModal
            isOpen={showProductSelectorModal}
            onClose={() => setShowProductSelectorModal(false)}
            currentProductId={product.id}
            onProductSelected={handleProductSelected}
            mode={selectorMode}
            title={
              selectorMode === 'select-parent'
                ? 'Seleccionar Producto Padre'
                : 'Asociar con Producto Existente'
            }
          />
        </>
      )}
    </div>
  )
}

export default ProductEdit