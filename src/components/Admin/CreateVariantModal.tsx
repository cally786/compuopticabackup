import React, { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import {
  XMarkIcon,
  DocumentDuplicateIcon,
  PhotoIcon
} from '@heroicons/react/24/outline'
import { productVariantService } from '../../services/ProductVariantService'
import type { ProductRow, CreateVariantData, VariantAttributes } from '../../types/database-products'
import {
  EYEWEAR_COLORS,
  EYEWEAR_SIZES,
  EYEWEAR_STYLES,
  getColorByValue
} from '../../constants/eyewearVariants'
import type { MaterialComposition } from '../../types/database-products-materials'
import { createMaterialComposition, getMaterialDisplayText } from '../../types/database-products-materials'
import MaterialSelector from './MaterialSelector'
import ImageUploader from '../ui/ImageUploader'
import type { ImageFile } from '../ui/ImageUploader'
import { imageUploadService } from '../../services/ImageUploadService'

interface CreateVariantModalProps {
  isOpen: boolean
  onClose: () => void
  parentProduct: ProductRow
  onVariantCreated: (variant: ProductRow) => void
}

const CreateVariantModal: React.FC<CreateVariantModalProps> = ({
  isOpen,
  onClose,
  parentProduct,
  onVariantCreated
}) => {
  const [loading, setLoading] = useState(false)
  const [existingVariants, setExistingVariants] = useState<ProductRow[]>([])
  const [loadingVariants, setLoadingVariants] = useState(false)
  const [selectedVariantToCopy, setSelectedVariantToCopy] = useState<string>('')
  const [copyImages, setCopyImages] = useState(false)
  const [copyFromParent, setCopyFromParent] = useState(false)
  const [uploadedImages, setUploadedImages] = useState<ImageFile[]>([])
  const [showImageUpload, setShowImageUpload] = useState(false)
  // 🔄 Initialize form data with inheritance from parent product
  const [formData, setFormData] = useState(() => {
    const parentAttrs = (parentProduct.variant_attributes as VariantAttributes & { material_composition?: MaterialComposition }) || {}
    
    return {
      technical_name: '',
      // ✅ El nombre comercial se hereda automáticamente y NO se puede editar
      commercial_name: parentProduct.commercial_name || parentProduct.name,
      // ✅ Descripción y características se heredan automáticamente
      description: parentProduct.description || '',
      short_description: parentProduct.short_description || '',
      price_cents: parentProduct.price_cents,
      sale_price_cents: parentProduct.sale_price_cents,
      sku: '',
      stock_quantity: 0,
      variant_attributes: {
        // 🧬 INHERIT from parent: Keep parent's values as defaults but allow user to override
        color: parentAttrs.color || '',
        size: parentAttrs.size || '',
        material: parentAttrs.material || '',
        material_composition: (() => {
          if (parentAttrs.material_composition) {
            return parentAttrs.material_composition
          } else if (parentAttrs.material) {
            return createMaterialComposition(parentAttrs.material)
          }
          return null
        })(),
        style: parentAttrs.style || ''
      }
    }
  })

  // 🔄 Cargar variantes existentes cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      loadExistingVariants()
      
      // 🔄 Auto-enable parent image inheritance if parent has images
      if ((parentProduct as any).product_images && (parentProduct as any).product_images.length > 0) {
        setCopyFromParent(true)
      }
    }
  }, [isOpen, parentProduct.id])

  const loadExistingVariants = async () => {
    setLoadingVariants(true)
    try {
      const result = await productVariantService.getVariantsByParent(parentProduct.id)
      if (result.error) {
        console.error('Error loading variants:', result.error)
        toast.error('Error al cargar variantes existentes')
      } else {
        setExistingVariants(result.data || [])
      }
    } catch (error) {
      console.error('Error loading variants:', error)
      toast.error('Error al cargar variantes existentes')
    } finally {
      setLoadingVariants(false)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleAttributeChange = (attribute: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      variant_attributes: {
        ...prev.variant_attributes,
        [attribute]: value
      }
    }))
  }

  // 📋 Copiar atributos de una variante existente
  const copyVariantAttributes = async (variantId: string) => {
    const sourceVariant = existingVariants.find(v => v.id === variantId)
    if (!sourceVariant) return

    const sourceAttrs = sourceVariant.variant_attributes as VariantAttributes & { material_composition?: MaterialComposition }
    
    // Copiar todos los atributos excepto los que el usuario quiera mantener únicos
    setFormData(prev => ({
      ...prev,
      // Mantener precio y stock de la configuración actual
      variant_attributes: {
        ...prev.variant_attributes,
        // Copiar atributos visuales y técnicos
        color: sourceAttrs?.color || '',
        size: sourceAttrs?.size || '',
        material: sourceAttrs?.material || '',
        material_composition: sourceAttrs?.material_composition || null,
        style: sourceAttrs?.style || '',
        // Copiar cualquier otro atributo personalizado
        ...Object.fromEntries(
          Object.entries(sourceAttrs || {}).filter(([key]) => 
            !['color', 'size', 'material', 'material_composition', 'style'].includes(key)
          )
        )
      }
    }))

    // Generar nombres técnicos basados en los nuevos atributos
    setTimeout(() => {
      setFormData(prev => ({
        ...prev,
        technical_name: generateTechnicalName(),
        sku: generateSKU()
      }))
    }, 100)

    toast.success(`Atributos copiados de la variante: ${sourceVariant.commercial_name}`)
    
    // Resetear selector para una mejor UX
    setSelectedVariantToCopy('')
  }

  // 🧬 Heredar todos los atributos del producto padre
  const inheritFromParent = () => {
    const parentAttrs = (parentProduct.variant_attributes as VariantAttributes & { material_composition?: MaterialComposition }) || {}
    
    setFormData(prev => ({
      ...prev,
      variant_attributes: {
        // 🧬 INHERIT ALL attributes from parent
        color: parentAttrs.color || '',
        size: parentAttrs.size || '',
        material: parentAttrs.material || '',
        material_composition: (() => {
          if (parentAttrs.material_composition) {
            return parentAttrs.material_composition
          } else if (parentAttrs.material) {
            return createMaterialComposition(parentAttrs.material)
          }
          return null
        })(),
        style: parentAttrs.style || '',
        // Copy any other custom attributes
        ...Object.fromEntries(
          Object.entries(parentAttrs).filter(([key]) => 
            !['color', 'size', 'material', 'material_composition', 'style'].includes(key)
          )
        )
      }
    }))

    toast.success(`✅ Todos los atributos heredados del producto padre`)
  }

  // 🖼️ Gestionar copia de imágenes - IMPLEMENTADO
  const handleCopyImages = async (variantId: string) => {
    if (!copyImages) return
    
    const sourceVariant = existingVariants.find(v => v.id === variantId)
    if (sourceVariant) {
      toast.success(`✅ Las imágenes de "${sourceVariant.commercial_name}" se compartirán con esta variante cuando se cree`)
    }
  }

  const generateTechnicalName = () => {
    const baseName = parentProduct.technical_name || parentProduct.name
    const color = formData.variant_attributes.color || 'VAR'
    const size = formData.variant_attributes.size?.replace(/[^a-zA-Z0-9]/g, '') || ''
    return `${baseName}-${color.toUpperCase()}${size ? `-${size.toUpperCase()}` : ''}`
  }

  const generateSKU = () => {
    const baseSKU = parentProduct.sku
    const color = formData.variant_attributes.color || 'VAR'
    const size = formData.variant_attributes.size?.replace(/[^a-zA-Z0-9]/g, '') || ''
    return `${baseSKU}-${color.toUpperCase()}${size ? `-${size.toUpperCase()}` : ''}`
  }

  // ✅ Generar nombre comercial dinámico para mostrar en carrito
  const getDisplayName = () => {
    const baseName = formData.commercial_name
    const color = formData.variant_attributes.color
    const colorLabel = getColorByValue(color)?.label || color
    return color ? `${baseName} ${colorLabel}` : baseName
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.technical_name) {
      setFormData(prev => ({ ...prev, technical_name: generateTechnicalName() }))
    }
    
    if (!formData.sku) {
      setFormData(prev => ({ ...prev, sku: generateSKU() }))
    }

    setLoading(true)
    try {
      // Filter out empty attributes (handling both strings and objects)
      const cleanAttributes: VariantAttributes & { material_composition?: MaterialComposition } = {}
      Object.entries(formData.variant_attributes).forEach(([key, value]) => {
        if (key === 'material_composition' && value) {
          cleanAttributes[key] = value as MaterialComposition // Keep MaterialComposition objects as-is
        } else if (value && typeof value === 'string' && value.trim()) {
          cleanAttributes[key] = value.trim()
        }
      })

      const variantData: CreateVariantData = {
        technical_name: formData.technical_name || generateTechnicalName(),
        commercial_name: formData.commercial_name,
        description: formData.description || null,
        short_description: formData.short_description || null,
        price_cents: formData.price_cents,
        sale_price_cents: formData.sale_price_cents || null,
        sku: formData.sku || generateSKU(),
        parent_product_id: parentProduct.id,
        variant_attributes: cleanAttributes,
        stock_quantity: formData.stock_quantity || 0
      }

      // Step 1: Create the variant
      const result = await productVariantService.createVariant(variantData)
      
      if (result.error || !result.data) {
        toast.error(`Error al crear variante: ${result.error}`)
        return
      }

      const createdVariant = result.data
      toast.success('Variante creada exitosamente')

      // Step 2: Handle images
      let imageUploadPromise: Promise<any> = Promise.resolve()

      if (copyFromParent) {
        // Copy images from parent product
        imageUploadPromise = imageUploadService.copyProductImages(
          parentProduct.id,
          createdVariant.id
        ).then(copyResult => {
          if (copyResult.error) {
            toast.error(`Error copiando imágenes del padre: ${copyResult.error.message}`)
          } else {
            toast.success(`${copyResult.data?.length || 0} imágenes copiadas del producto padre`)
          }
        })
      } else if (copyImages && selectedVariantToCopy) {
        // Copy images from existing variant
        imageUploadPromise = imageUploadService.copyProductImages(
          selectedVariantToCopy,
          createdVariant.id
        ).then(copyResult => {
          if (copyResult.error) {
            toast.error(`Error copiando imágenes: ${copyResult.error.message}`)
          } else {
            toast.success(`${copyResult.data?.length || 0} imágenes copiadas`)
          }
        })
      } else if (uploadedImages.length > 0) {
        // Upload new images with smart metadata
        const files = uploadedImages.map(img => img.file)
        const altTexts = uploadedImages.map((img, index) => 
          `${createdVariant.commercial_name} - Imagen ${index + 1}`
        )

        // Extract color for grouping
        const variantColor = (createdVariant.variant_attributes as any)?.color as string
        const colorLabel = variantColor ? getColorByValue(variantColor)?.label || variantColor : undefined

        imageUploadPromise = imageUploadService.uploadProductImages(
          createdVariant.id,
          files,
          { 
            altTexts,
            colorGroup: colorLabel || variantColor, // Group by color
            sharingStrategy: 'by_color', // Enable color-based sharing
            // 🔐 CONSTRAINT: Variants cannot be catalog images (unique constraint per family_id)
            isCatalogImage: false
          }
        ).then(uploadResult => {
          if (uploadResult.error) {
            toast.error(`Error subiendo imágenes: ${uploadResult.error.message}`)
          } else {
            toast.success(`${uploadResult.data?.length || 0} imágenes subidas exitosamente`)
          }
        })
      }

      // Wait for image processing and then close
      await imageUploadPromise

      onVariantCreated(createdVariant)
      handleClose()
    } catch (error) {
      console.error('Error creating variant:', error)
      toast.error('Error al crear la variante')
    } finally {
      setLoading(false)
    }
  }

  // 🔄 Reset modal when closed
  const handleClose = () => {
    // Cleanup image previews to prevent memory leaks
    uploadedImages.forEach(img => {
      if (img.preview) {
        URL.revokeObjectURL(img.preview)
      }
    })
    
    setUploadedImages([])
    setShowImageUpload(false)
    setSelectedVariantToCopy('')
    setCopyImages(false)
    setCopyFromParent(false)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            Crear Nueva Variante
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Parent Product Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-2">Producto Padre</h3>
            <p className="text-sm text-gray-600">{parentProduct.commercial_name || parentProduct.name}</p>
            <p className="text-xs text-gray-500 font-mono">{parentProduct.technical_name || parentProduct.name}</p>
          </div>

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-medium text-gray-900">Información de la Variante</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre Técnico
                </label>
                <input
                  type="text"
                  value={formData.technical_name}
                  onChange={(e) => handleInputChange('technical_name', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                  placeholder="Se generará automáticamente"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SKU
                </label>
                <input
                  type="text"
                  value={formData.sku}
                  onChange={(e) => handleInputChange('sku', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                  placeholder="Se generará automáticamente"
                />
              </div>
            </div>

            {/* ✅ Nombre comercial heredado (no editable) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre Comercial (Heredado)
              </label>
              <div className="w-full border border-gray-200 bg-gray-50 rounded-md px-3 py-2 text-gray-600">
                {formData.commercial_name}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                ✅ Se hereda automáticamente del producto padre. En el carrito se mostrará: "{getDisplayName()}"
              </p>
            </div>
          </div>

          {/* ✨ Copy from Existing Variant */}
          {existingVariants.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <DocumentDuplicateIcon className="h-5 w-5 text-blue-500" />
                Copiar desde Variante Existente
              </h3>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-blue-900 mb-2">
                        Seleccionar variante para copiar atributos
                      </label>
                      <select
                        value={selectedVariantToCopy}
                        onChange={(e) => setSelectedVariantToCopy(e.target.value)}
                        className="w-full border border-blue-300 rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={loadingVariants}
                      >
                        <option value="">
                          {loadingVariants ? 'Cargando variantes...' : 'Seleccionar variante...'}
                        </option>
                        {existingVariants.map(variant => {
                          const attrs = variant.variant_attributes as VariantAttributes
                          const colorLabel = attrs?.color ? getColorByValue(attrs.color)?.label || attrs.color : ''
                          const displayName = `${variant.commercial_name} ${colorLabel}`.trim()
                          
                          return (
                            <option key={variant.id} value={variant.id}>
                              {displayName} {attrs?.size ? `(${attrs.size})` : ''}
                            </option>
                          )
                        })}
                      </select>
                    </div>

                    <div className="flex items-end">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="copy-images"
                            checked={copyImages}
                            onChange={(e) => setCopyImages(e.target.checked)}
                            className="rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                          />
                          <label htmlFor="copy-images" className="text-sm text-blue-900 flex items-center gap-1">
                            <PhotoIcon className="h-4 w-4" />
                            Compartir imágenes también
                          </label>
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedVariantToCopy) {
                              copyVariantAttributes(selectedVariantToCopy)
                              handleCopyImages(selectedVariantToCopy)
                            }
                          }}
                          disabled={!selectedVariantToCopy || loadingVariants}
                          className="w-full px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          📋 Copiar Atributos
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Preview de la variante seleccionada */}
                  {selectedVariantToCopy && (
                    <div className="mt-3 p-3 bg-white border border-blue-200 rounded-md">
                      {(() => {
                        const variant = existingVariants.find(v => v.id === selectedVariantToCopy)
                        if (!variant) return null
                        
                        const attrs = variant.variant_attributes as VariantAttributes & { material_composition?: MaterialComposition }
                        
                        return (
                          <div>
                            <h4 className="text-sm font-medium text-blue-900 mb-2">Vista previa de atributos a copiar:</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm text-blue-800">
                              {attrs?.color && (
                                <div className="flex items-center gap-2">
                                  <div className={`w-3 h-3 rounded-full ${getColorByValue(attrs.color)?.cssClass} ring-1 ring-gray-300`} />
                                  <span><strong>Color:</strong> {getColorByValue(attrs.color)?.label || attrs.color}</span>
                                </div>
                              )}
                              {attrs?.size && <span><strong>Talla:</strong> {attrs.size}</span>}
                              {attrs?.material_composition && (
                                <span><strong>Material:</strong> {getMaterialDisplayText(attrs.material_composition)}</span>
                              )}
                              {attrs?.style && <span><strong>Estilo:</strong> {attrs.style}</span>}
                            </div>
                            {copyImages && (
                              <p className="text-xs text-blue-600 mt-2">
                                ✅ Las imágenes de esta variante también se compartirán
                              </p>
                            )}
                          </div>
                        )
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ✨ Image Upload Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <PhotoIcon className="h-5 w-5 text-green-500" />
                Imágenes de la Variante
              </h3>
              <button
                type="button"
                onClick={() => setShowImageUpload(!showImageUpload)}
                className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
              >
                {showImageUpload ? 'Ocultar' : 'Agregar imágenes'} {showImageUpload ? '▲' : '▼'}
              </button>
            </div>

            {/* Image options */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="text-sm text-gray-700 space-y-3">
                <p className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                  <strong>Heredar del padre:</strong> Usa las imágenes del producto padre (automático y recomendado)
                </p>
                <p className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  <strong>Compartir imágenes:</strong> Usa las imágenes de otra variante (para mismo modelo/color)
                </p>
                <p className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <strong>Subir nuevas:</strong> Fotos específicas para esta variante (diferentes ángulos/colores)
                </p>
                
                {/* Option checkboxes */}
                <div className="pt-2 border-t border-gray-300 space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="copy-from-parent"
                      checked={copyFromParent}
                      onChange={(e) => {
                        setCopyFromParent(e.target.checked)
                        if (e.target.checked) {
                          setCopyImages(false) // Uncheck other option
                        }
                      }}
                      className="rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                    />
                    <label htmlFor="copy-from-parent" className="text-sm text-purple-900 font-medium flex items-center gap-1">
                      <PhotoIcon className="h-4 w-4" />
                      Heredar imágenes del producto padre
                    </label>
                  </div>
                  
                  {existingVariants.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="copy-images"
                        checked={copyImages}
                        onChange={(e) => {
                          setCopyImages(e.target.checked)
                          if (e.target.checked) {
                            setCopyFromParent(false) // Uncheck other option
                          }
                        }}
                        className="rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="copy-images" className="text-sm text-blue-900 flex items-center gap-1">
                        <PhotoIcon className="h-4 w-4" />
                        Compartir imágenes de otra variante
                      </label>
                    </div>
                  )}
                </div>
                
                {copyFromParent && (
                  <p className="text-purple-700 font-medium text-xs bg-purple-100 p-2 rounded">
                    ✅ Se copiarán las imágenes del producto padre "{parentProduct.commercial_name || parentProduct.name}"
                  </p>
                )}
                
                {uploadedImages.length > 0 && (
                  <p className="text-green-700 font-medium">
                    ✅ {uploadedImages.length} imagen{uploadedImages.length > 1 ? 'es' : ''} preparada{uploadedImages.length > 1 ? 's' : ''} para subir
                  </p>
                )}
              </div>
            </div>

            {/* Image Uploader */}
            {showImageUpload && (
              <div className="border border-gray-200 rounded-lg p-4">
                <ImageUploader
                  maxFiles={8}
                  onFilesChange={setUploadedImages}
                  disabled={loading}
                  existingImages={uploadedImages}
                  className="w-full"
                />
                
                {uploadedImages.length > 0 && (
                  <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-800">
                      <strong>Vista previa:</strong> Estas imágenes se subirán después de crear la variante
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      La primera imagen será la principal para esta variante
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Variant Attributes */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-gray-900">Atributos de la Variante</h3>
              <button
                type="button"
                onClick={inheritFromParent}
                className="text-sm px-3 py-1 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md transition-colors font-medium"
              >
                🧬 Heredar del Padre
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* ✅ Color Select con opciones predefinidas */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Color *
                  </label>
                  <select
                    value={formData.variant_attributes.color}
                    onChange={(e) => handleAttributeChange('color', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Seleccionar color...</option>
                    {EYEWEAR_COLORS.map(color => (
                      <option key={color.value} value={color.value}>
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

                {/* ✅ Talla Select con opciones estándar */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Talla
                  </label>
                  <select
                    value={formData.variant_attributes.size}
                    onChange={(e) => handleAttributeChange('size', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Seleccionar talla...</option>
                    {EYEWEAR_SIZES.map(size => (
                      <option key={size.value} value={size.value} title={size.description}>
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
              </div>

              {/* ✅ Material Selector (múltiples materiales) - Full width */}
              <div>
                <MaterialSelector
                  value={formData.variant_attributes.material_composition || null}
                  onChange={(composition) => {
                    handleAttributeChange('material_composition', composition)
                    // Legacy compatibility
                    handleAttributeChange('material', composition.primary_material)
                  }}
                  required={false}
                />
              </div>

              {/* ✅ Estilo Select */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estilo
                  </label>
                  <select
                    value={formData.variant_attributes.style}
                    onChange={(e) => handleAttributeChange('style', e.target.value)}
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
                <div className="flex items-end">
                  {/* Vista previa del nombre final */}
                  {formData.variant_attributes.color && (
                    <div className="w-full p-3 bg-green-50 border border-green-200 rounded-md">
                      <h4 className="text-sm font-medium text-green-900 mb-1">Preview:</h4>
                      <p className="text-sm text-green-800">
                        <strong>En carrito:</strong> "{getDisplayName()}"
                      </p>
                      {formData.variant_attributes.material_composition && (
                        <p className="text-xs text-green-600 mt-1">
                          <strong>Material:</strong> {getMaterialDisplayText(formData.variant_attributes.material_composition)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ✅ Información sobre herencia de características */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">🧬 Características Heredadas</h4>
            <div className="text-sm text-blue-800 space-y-1">
              <p><strong>Descripción:</strong> {formData.description || 'Sin descripción'}</p>
              <p><strong>Descripción Corta:</strong> {formData.short_description || 'Sin descripción corta'}</p>
              <p className="text-xs text-blue-600 mt-2">
                ✅ Estas características se heredan automáticamente del producto padre y se aplicarán a todas las variantes.
              </p>
            </div>
          </div>

          {/* Pricing and Inventory */}
          <div className="space-y-4">
            <h3 className="font-medium text-gray-900">Precio e Inventario</h3>
            
            <div className="grid grid-cols-3 gap-4">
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stock Inicial
                </label>
                <input
                  type="number"
                  value={formData.stock_quantity || ''}
                  onChange={(e) => handleInputChange('stock_quantity', e.target.value ? parseInt(e.target.value) : 0)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="0"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creando...' : 'Crear Variante'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateVariantModal