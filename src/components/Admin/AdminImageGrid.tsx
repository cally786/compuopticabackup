import React, { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { TrashIcon, EyeIcon } from '@heroicons/react/24/outline'
import { imageUploadService } from '../../services/ImageUploadService'
import type { Tables } from '../../services'

type ProductImage = Tables<'product_images'>

interface AdminImageGridProps {
  images: ProductImage[]
  onImageDeleted?: (imageId: string) => void
  onImageDisassociated?: (imageId: string) => void // New callback for shared images
  sharedImageUrls?: string[] // URLs of images that are shared/associated
  sharedImageSources?: Record<string, string> // Map of image URL to source product name
  className?: string
  showProductInfo?: boolean
}

export const AdminImageGrid: React.FC<AdminImageGridProps> = ({
  images,
  onImageDeleted,
  onImageDisassociated,
  sharedImageUrls = [],
  sharedImageSources = {},
  className = '',
  showProductInfo = false
}) => {
  const [localImages, setLocalImages] = useState<ProductImage[]>(images)
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<ProductImage | null>(null)

  // Update local images when prop changes
  useEffect(() => {
    setLocalImages(images)
  }, [images])

  // Sort images (no need to filter by is_active anymore - hard delete removes them completely)
  const sortedImages = localImages
    .sort((a, b) => a.display_order - b.display_order)

  const handleDeleteImage = async (imageId: string) => {
    const image = localImages.find(img => img.id === imageId)
    if (!image) return

    const isSharedImage = sharedImageUrls.includes(image.url)
    const sourceProductName = sharedImageSources[image.url]
    
    if (isSharedImage) {
      // Handle shared image disassociation with specific product name
      const confirmMessage = sourceProductName 
        ? `⚠️ ¿Estás seguro de que quieres DESASOCIAR esta imagen con ${sourceProductName}? La imagen seguirá existiendo en el producto original.`
        : '⚠️ ¿Estás seguro de que quieres DESASOCIAR esta imagen? La imagen seguirá existiendo en el producto original.'
      
      if (!confirm(confirmMessage)) {
        return
      }
    } else {
      // Handle original image deletion
      if (!confirm('⚠️ ¿Estás seguro de que quieres ELIMINAR esta imagen permanentemente? Esta acción NO se puede deshacer.')) {
        return
      }
    }

    // 🚀 OPTIMISTIC UPDATE: Remove image immediately
    setLocalImages(prev => prev.filter(img => img.id !== imageId))

    setDeletingImageId(imageId)
    try {
      if (isSharedImage) {
        // Use disassociation callback for shared images
        onImageDisassociated?.(imageId)
        const toastMessage = sourceProductName 
          ? `🔗 Imagen desasociada de ${sourceProductName}` 
          : '🔗 Imagen desasociada correctamente'
        toast.success(toastMessage)
      } else {
        // Use deletion service for original images
        const result = await imageUploadService.deleteImage(imageId)
        
        if (result.error) {
          // 🔄 ROLLBACK: Restore image on error
          setLocalImages(images) // Reset to original images
          toast.error(`Error al eliminar imagen: ${result.error.message}`)
          return
        }

        toast.success('🗑️ Imagen eliminada permanentemente')
        
        // ✅ SUCCESS: Notify parent component
        onImageDeleted?.(imageId)
      }
    } catch (error) {
      console.error('Error processing image:', error)
      
      // 🔄 ROLLBACK: Restore image on error
      setLocalImages(images) // Reset to original images
      toast.error(isSharedImage ? 'Error inesperado al desasociar la imagen' : 'Error inesperado al eliminar la imagen')
    } finally {
      setDeletingImageId(null)
    }
  }

  if (sortedImages.length === 0) {
    return (
      <div className={`text-center py-8 text-gray-500 ${className}`}>
        <div className="text-4xl mb-2">📷</div>
        <p className="text-sm">No hay imágenes disponibles</p>
      </div>
    )
  }

  return (
    <>
      <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 ${className}`}>
        {sortedImages.map((image, index) => {
          const isSharedImage = sharedImageUrls.includes(image.url)
          return (
            <div key={image.id} className="relative group">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border">
                <img
                  src={image.thumbnail_url || image.url}
                  alt={image.alt_text || `Imagen ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                
                {/* Badges */}
                <div className="absolute top-2 left-2 flex flex-col space-y-1">
                  {image.is_primary && (
                    <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded">
                      Principal
                    </span>
                  )}
                  {isSharedImage && (
                    <span className="bg-orange-500 text-white text-xs px-2 py-0.5 rounded">
                      🔗 Compartida
                    </span>
                  )}
                  {image.color_group && (
                    <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded">
                      {image.color_group}
                    </span>
                  )}
                </div>

              {/* Display Order */}
              <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-0.5 rounded">
                #{image.display_order}
              </div>

              {/* Action Buttons - appear on hover */}
              <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                <div className="flex space-x-2">
                  {/* Preview Button */}
                  <button
                    onClick={() => setPreviewImage(image)}
                    className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
                    title="Ver imagen completa"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  
                  {/* Delete/Disassociate Button */}
                  <button
                    onClick={() => handleDeleteImage(image.id)}
                    disabled={deletingImageId === image.id}
                    className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title={isSharedImage ? 
                      (sharedImageSources[image.url] ? `Desasociar de ${sharedImageSources[image.url]}` : "Desasociar imagen") : 
                      "Eliminar imagen"
                    }
                  >
                    {deletingImageId === image.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <TrashIcon className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Image Info */}
            <div className="mt-2 text-xs text-gray-600">
              <p className="truncate" title={image.alt_text || 'Sin descripción'}>
                {image.alt_text || 'Sin descripción'}
              </p>
              <div className="flex justify-between text-gray-400 mt-1">
                <span>{image.image_type}</span>
                {image.file_size_bytes && (
                  <span>{(image.file_size_bytes / 1024).toFixed(1)} KB</span>
                )}
              </div>
            </div>
          </div>
          )
        })}
      </div>

      {/* Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-75 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-full">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 text-xl"
              aria-label="Cerrar preview"
            >
              ✕
            </button>
            
            <img
              src={previewImage.url}
              alt={previewImage.alt_text || 'Preview'}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
            
            {/* Image Info Overlay */}
            <div className="absolute bottom-4 left-4 bg-black bg-opacity-75 text-white p-3 rounded-lg text-sm">
              <p><strong>Tipo:</strong> {previewImage.image_type}</p>
              <p><strong>Orden:</strong> #{previewImage.display_order}</p>
              {previewImage.color_group && (
                <p><strong>Grupo:</strong> {previewImage.color_group}</p>
              )}
              {previewImage.file_size_bytes && (
                <p><strong>Tamaño:</strong> {(previewImage.file_size_bytes / 1024).toFixed(1)} KB</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default AdminImageGrid