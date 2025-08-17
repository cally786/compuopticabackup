import React, { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { 
  PhotoIcon, 
  PlusIcon, 
  XMarkIcon,
  LinkIcon,
  EyeIcon,
  ArrowDownOnSquareIcon
} from '@heroicons/react/24/outline'
import { productVariantService } from '../../services/ProductVariantService'

interface SharedImage {
  id: string
  url: string
  alt_text: string
  display_order: number
  image_type: string
  product_id: string
  product_name: string
  is_parent: boolean
}

interface SharedImageSelectorProps {
  productId: string
  currentImages?: Array<{ id: string, url: string }> // Current product's images
  onImageAdded?: (imageId: string) => void
  onImageRemoved?: (imageId: string) => void // New callback for image removal
  className?: string
}

export const SharedImageSelector: React.FC<SharedImageSelectorProps> = ({
  productId,
  currentImages = [],
  onImageAdded,
  onImageRemoved,
  className = ''
}) => {
  const [sharedImages, setSharedImages] = useState<SharedImage[]>([])
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [addingImageId, setAddingImageId] = useState<string | null>(null)
  const [removingImageId, setRemovingImageId] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<SharedImage | null>(null)
  const [copyingAllFromProductId, setCopyingAllFromProductId] = useState<string | null>(null)

  // Load shared images when expanded
  useEffect(() => {
    if (expanded && sharedImages.length === 0) {
      loadSharedImages()
    }
  }, [expanded, productId])

  const loadSharedImages = async () => {
    setLoading(true)
    try {
      const result = await productVariantService.getSharedImagesForProduct(productId)
      
      if (result.error) {
        toast.error(`Error al cargar imágenes: ${result.error}`)
        return
      }
      
      setSharedImages(result.data || [])
      console.log(`📸 Loaded ${result.data?.length || 0} shared images:`, result.data)
      
      // Debug: Show each image URL
      result.data?.forEach((img, index) => {
        console.log(`📸 Image ${index + 1}:`, {
          id: img.id,
          url: img.url,
          product: img.product_name,
          type: img.image_type
        })
      })
    } catch (error) {
      console.error('Error loading shared images:', error)
      toast.error('Error al cargar imágenes compartidas')
    } finally {
      setLoading(false)
    }
  }

  const handleAddImage = async (imageId: string) => {
    setAddingImageId(imageId)
    try {
      const result = await productVariantService.copyImageToProduct(imageId, productId)
      
      if (result.error) {
        toast.error(`Error al agregar imagen: ${result.error}`)
        return
      }
      
      toast.success('Imagen agregada correctamente')
      onImageAdded?.(result.data.id)
      
      // Note: We no longer remove the image from the available list
      // because users should be able to see and manage associated images
    } catch (error) {
      console.error('Error adding shared image:', error)
      toast.error('Error al agregar la imagen')
    } finally {
      setAddingImageId(null)
    }
  }

  const handleRemoveImage = async (imageUrl: string) => {
    // Find the current product's image record that matches this URL
    const associatedImage = currentImages.find(img => img.url === imageUrl)
    if (!associatedImage) {
      toast.error('No se pudo encontrar la imagen asociada')
      return
    }

    setRemovingImageId(associatedImage.id)
    try {
      const result = await productVariantService.removeImageFromProduct(associatedImage.id, productId)
      
      if (result.error) {
        toast.error(`Error al desasociar imagen: ${result.error}`)
        return
      }
      
      toast.success('Imagen desasociada correctamente')
      onImageRemoved?.(associatedImage.id)
    } catch (error) {
      console.error('Error removing shared image:', error)
      toast.error('Error al desasociar la imagen')
    } finally {
      setRemovingImageId(null)
    }
  }

  const handleCopyAllImages = async (sourceProductId: string) => {
    if (!confirm('¿Quieres usar TODAS las imágenes de esta variante? Se copiarán automáticamente.')) {
      return
    }

    setCopyingAllFromProductId(sourceProductId)
    try {
      const result = await productVariantService.copyAllImagesFromProduct(sourceProductId, productId)
      
      if (result.error) {
        toast.error(`Error al copiar imágenes: ${result.error}`)
        return
      }
      
      if (result.data && result.data.copiedCount > 0) {
        toast.success(`✅ ${result.data.copiedCount} imágenes copiadas automáticamente`)
        
        // Notify parent component about all new images
        result.data.images.forEach((image: any) => {
          onImageAdded?.(image.id)
        })
      } else {
        toast.info('No se encontraron imágenes para copiar')
      }
    } catch (error) {
      console.error('Error copying all images:', error)
      toast.error('Error al copiar las imágenes')
    } finally {
      setCopyingAllFromProductId(null)
    }
  }

  // Helper function to check if image is already associated
  const isImageAssociated = (imageUrl: string): boolean => {
    return currentImages.some(currentImg => currentImg.url === imageUrl)
  }

  // Group images by source product
  const groupedImages = sharedImages.reduce((acc, img) => {
    const key = img.product_id
    if (!acc[key]) {
      acc[key] = {
        product_name: img.product_name,
        is_parent: img.is_parent,
        images: []
      }
    }
    acc[key].images.push(img)
    return acc
  }, {} as Record<string, { product_name: string, is_parent: boolean, images: SharedImage[] }>)

  return (
    <div className={`bg-white rounded-lg border ${className}`}>
      {/* Header */}
      <div className="p-4 border-b">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center">
            <LinkIcon className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">
              Usar Imágenes Existentes
            </h3>
          </div>
          <div className="flex items-center">
            {sharedImages.length > 0 && (
              <span className="text-sm text-gray-500 mr-2">
                {sharedImages.length} disponible{sharedImages.length === 1 ? '' : 's'}
              </span>
            )}
            <PhotoIcon className={`h-5 w-5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </div>
        </button>
        <p className="text-xs text-gray-600 mt-1">
          Reutiliza imágenes del producto padre o de otras variantes sin volver a subirlas
        </p>
      </div>

      {/* Content */}
      {expanded && (
        <div className="p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Cargando imágenes...</span>
            </div>
          ) : sharedImages.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <PhotoIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No hay imágenes disponibles para reutilizar</p>
              <p className="text-xs mt-1">
                Las imágenes aparecerán aquí desde el producto padre y otras variantes
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedImages).map(([productId, group]) => (
                <div key={productId} className="space-y-3">
                  {/* Product Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`px-2 py-1 rounded-full text-xs font-medium mr-2 ${
                        group.is_parent ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {group.is_parent ? '👑 Padre' : '🔸 Variante'}
                      </div>
                      <h4 className="font-medium text-gray-900 text-sm">
                        {group.product_name}
                      </h4>
                      <span className="ml-2 text-xs text-gray-500">
                        ({group.images.length} imagen{group.images.length === 1 ? '' : 'es'})
                      </span>
                    </div>
                    
                    {/* "Use All Images" Button */}
                    {group.images.length > 0 && (
                      <button
                        onClick={() => handleCopyAllImages(productId)}
                        disabled={copyingAllFromProductId === productId}
                        className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 hover:border-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        title="Usar todas las imágenes de esta variante"
                      >
                        {copyingAllFromProductId === productId ? (
                          <>
                            <div className="w-3 h-3 border border-blue-600 border-t-transparent rounded-full animate-spin mr-1" />
                            Copiando...
                          </>
                        ) : (
                          <>
                            <ArrowDownOnSquareIcon className="h-3 w-3 mr-1" />
                            Usar todas las imgs
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Images Grid - With visual feedback for associated images */}
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {group.images.map((image, index) => {
                      const isAssociated = isImageAssociated(image.url)
                      return (
                        <div key={image.id} className="relative">
                          {/* Image container with conditional styling */}
                          <div className={`aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 ${
                            isAssociated 
                              ? 'border-green-400 ring-2 ring-green-200' 
                              : 'border-gray-200'
                          }`}>
                            <img
                              src={image.url}
                              alt={image.alt_text || `Imagen ${index + 1}`}
                              className={`w-full h-full object-cover ${
                                isAssociated ? 'opacity-60' : ''
                              }`}
                              onError={(e) => {
                                console.error('❌ Image failed to load:', {
                                  url: image.url,
                                  id: image.id,
                                  product: image.product_name
                                })
                                // Replace with placeholder
                                e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2Y5ZmFmYiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM2Yjc2ODAiPkltYWdlbjwvdGV4dD48L3N2Zz4='
                              }}
                              onLoad={() => {
                                console.log('✅ Image loaded:', image.url)
                              }}
                            />
                            
                            {/* Associated badge */}
                            {isAssociated && (
                              <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full font-medium shadow-md">
                                ✓ Asociada
                              </div>
                            )}
                          </div>
                          
                          {/* Overlay with buttons */}
                          <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 transition-opacity flex items-center justify-center space-x-2 opacity-0 hover:opacity-100">
                            {isAssociated ? (
                              /* Already associated - show remove button */
                              <button
                                onClick={() => handleRemoveImage(image.url)}
                                disabled={removingImageId === currentImages.find(img => img.url === image.url)?.id}
                                className="bg-red-600 text-white p-2 rounded-full hover:bg-red-700 shadow-lg transition-colors"
                                title="Desasociar esta imagen"
                              >
                                {removingImageId === currentImages.find(img => img.url === image.url)?.id ? (
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <XMarkIcon className="h-4 w-4" />
                                )}
                              </button>
                            ) : (
                              /* Not associated - show add button */
                              <button
                                onClick={() => handleAddImage(image.id)}
                                disabled={addingImageId === image.id}
                                className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 shadow-lg transition-colors"
                                title="Usar esta imagen"
                              >
                                {addingImageId === image.id ? (
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <PlusIcon className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>
                          
                          {/* Image Info */}
                          <div className="mt-1 text-xs text-gray-600 text-center">
                            {image.image_type === 'main' && '⭐ '} #{image.display_order}
                            {isAssociated && (
                              <div className="text-green-600 font-medium">✓ En uso</div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="max-w-4xl max-h-full bg-white rounded-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <div>
                <h3 className="font-medium text-gray-900">{previewImage.alt_text}</h3>
                <p className="text-sm text-gray-600">
                  de {previewImage.product_name} • Orden: {previewImage.display_order}
                </p>
              </div>
              <button
                onClick={() => setPreviewImage(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <img
                src={previewImage.url}
                alt={previewImage.alt_text}
                className="max-w-full max-h-96 mx-auto object-contain"
              />
            </div>
            <div className="p-4 bg-gray-50 flex justify-end">
              <button
                onClick={() => handleAddImage(previewImage.id)}
                disabled={addingImageId === previewImage.id}
                className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-md transition-colors"
              >
                {addingImageId === previewImage.id ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Agregando...
                  </>
                ) : (
                  <>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Usar esta imagen
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SharedImageSelector