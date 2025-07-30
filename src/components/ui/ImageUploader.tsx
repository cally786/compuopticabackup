import React, { useState, useRef, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import {
  PhotoIcon,
  XMarkIcon,
  CloudArrowUpIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'

export interface ImageFile {
  file: File
  preview: string
  id: string
  name: string
  size: number
  type: string
  isUploading?: boolean
  uploadProgress?: number
  error?: string
}

export interface ImageUploaderProps {
  maxFiles?: number
  maxSize?: number // in bytes
  acceptedTypes?: string[]
  onFilesChange: (files: ImageFile[]) => void
  disabled?: boolean
  existingImages?: ImageFile[]
  showPreview?: boolean
  className?: string
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  onFilesChange,
  disabled = false,
  existingImages = [],
  showPreview = true,
  className = ''
}) => {
  const [isDragOver, setIsDragOver] = useState(false)
  const [images, setImages] = useState<ImageFile[]>(existingImages)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Update images when existingImages changes
  React.useEffect(() => {
    setImages(existingImages)
  }, [existingImages])

  const handleFilesAdded = useCallback((newFiles: File[]) => {
    const processedFiles: ImageFile[] = []

    newFiles.forEach(file => {
      // Validate file type
      if (!acceptedTypes.includes(file.type)) {
        toast.error(`Tipo de archivo no válido: ${file.name}`)
        return
      }

      // Validate file size
      if (file.size > maxSize) {
        toast.error(`Archivo muy grande: ${file.name}. Máximo ${maxSize / 1024 / 1024}MB`)
        return
      }

      // Check if we haven't exceeded max files
      if (images.length + processedFiles.length >= maxFiles) {
        toast.error(`Máximo ${maxFiles} imágenes permitidas`)
        return
      }

      // Create preview
      const preview = URL.createObjectURL(file)
      const imageFile: ImageFile = {
        file,
        preview,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        size: file.size,
        type: file.type
      }

      processedFiles.push(imageFile)
    })

    if (processedFiles.length > 0) {
      const updatedImages = [...images, ...processedFiles]
      setImages(updatedImages)
      onFilesChange(updatedImages)
    }
  }, [images, maxFiles, maxSize, acceptedTypes, onFilesChange])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    handleFilesAdded(files)
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [handleFilesAdded])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    
    if (disabled) return

    const files = Array.from(e.dataTransfer.files)
    handleFilesAdded(files)
  }, [disabled, handleFilesAdded])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) {
      setIsDragOver(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const removeImage = useCallback((id: string) => {
    const updatedImages = images.filter(img => {
      if (img.id === id) {
        // Cleanup preview URL to prevent memory leaks
        URL.revokeObjectURL(img.preview)
        return false
      }
      return true
    })
    setImages(updatedImages)
    onFilesChange(updatedImages)
  }, [images, onFilesChange])

  const openFileDialog = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Drop Zone */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 transition-colors cursor-pointer
          ${isDragOver 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={openFileDialog}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled}
        />

        <div className="text-center">
          {isDragOver ? (
            <CloudArrowUpIcon className="mx-auto h-12 w-12 text-blue-400" />
          ) : (
            <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
          )}
          
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-900">
              {isDragOver ? 'Soltar imágenes aquí' : 'Agregar imágenes'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Arrastra y suelta o haz clic para seleccionar
            </p>
            <p className="text-xs text-gray-400 mt-1">
              PNG, JPG, WebP hasta {maxSize / 1024 / 1024}MB • Máximo {maxFiles} imágenes
            </p>
          </div>
        </div>

        {/* File count indicator */}
        {images.length > 0 && (
          <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
            {images.length}/{maxFiles}
          </div>
        )}
      </div>

      {/* Preview Grid */}
      {showPreview && images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {images.map((image, index) => (
            <div key={image.id} className="relative group">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                <img
                  src={image.preview}
                  alt={image.name}
                  className="w-full h-full object-cover"
                />
                
                {/* Upload Progress */}
                {image.isUploading && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="text-white text-center">
                      <div className="text-xs font-medium mb-1">Subiendo...</div>
                      <div className="w-16 bg-gray-200 rounded-full h-1">
                        <div 
                          className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                          style={{ width: `${image.uploadProgress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Error State */}
                {image.error && (
                  <div className="absolute inset-0 bg-red-500 bg-opacity-75 flex items-center justify-center">
                    <div className="text-white text-center">
                      <ExclamationTriangleIcon className="h-6 w-6 mx-auto mb-1" />
                      <div className="text-xs">Error</div>
                    </div>
                  </div>
                )}

                {/* Remove Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    removeImage(image.id)
                  }}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                  disabled={disabled || image.isUploading}
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>

                {/* Primary indicator */}
                {index === 0 && images.length > 1 && (
                  <div className="absolute bottom-1 left-1 bg-green-500 text-white text-xs px-2 py-0.5 rounded">
                    Principal
                  </div>
                )}
              </div>

              {/* File Info */}
              <div className="mt-1 text-center">
                <p className="text-xs font-medium text-gray-900 truncate">
                  {image.name}
                </p>
                <p className="text-xs text-gray-500">
                  {(image.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Instructions */}
      {images.length === 0 && (
        <div className="text-center text-sm text-gray-500 space-y-1">
          <p>📸 <strong>Consejos para mejores fotos:</strong></p>
          <ul className="text-xs space-y-0.5">
            <li>• Usa fondo blanco o neutro</li>
            <li>• Buena iluminación natural</li>
            <li>• Múltiples ángulos del producto</li>
            <li>• Primera imagen será la principal</li>
          </ul>
        </div>
      )}
    </div>
  )
}

export default ImageUploader