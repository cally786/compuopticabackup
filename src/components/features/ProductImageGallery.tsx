import React, { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, MagnifyingGlassPlusIcon } from '@heroicons/react/24/outline'
import type { Tables } from '../../services'

type ProductImage = Tables<'product_images'>

interface ProductImageGalleryProps {
  images: ProductImage[]
  productName: string
  className?: string
}

export const ProductImageGallery: React.FC<ProductImageGalleryProps> = ({
  images,
  productName,
  className = ''
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [isZoomOpen, setIsZoomOpen] = useState(false)

  // Sort images (no need to filter by is_active - hard delete removes them)
  const sortedImages = images
    .sort((a, b) => a.display_order - b.display_order)

  if (sortedImages.length === 0) {
    return (
      <div className={`aspect-square bg-gray-100 rounded-lg flex items-center justify-center ${className}`}>
        <div className="text-center text-gray-400">
          <div className="w-16 h-16 mx-auto mb-4">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p>Sin imágenes disponibles</p>
        </div>
      </div>
    )
  }

  const currentImage = sortedImages[selectedImageIndex]

  const goToPrevious = () => {
    setSelectedImageIndex(prev => prev === 0 ? sortedImages.length - 1 : prev - 1)
  }

  const goToNext = () => {
    setSelectedImageIndex(prev => prev === sortedImages.length - 1 ? 0 : prev + 1)
  }

  const handleImageClick = () => {
    setIsZoomOpen(true)
  }

  return (
    <div className={className}>
      {/* Main image */}
      <div className="relative aspect-square mb-4 bg-gray-100 rounded-lg overflow-hidden group">
        <img
          src={currentImage.url}
          alt={currentImage.alt_text || productName}
          className="w-full h-full object-cover object-center cursor-zoom-in transition-transform duration-300 group-hover:scale-105"
          onClick={handleImageClick}
        />

        {/* Navigation arrows */}
        {sortedImages.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
              aria-label="Imagen anterior"
            >
              <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
            </button>
            
            <button
              onClick={goToNext}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
              aria-label="Imagen siguiente"
            >
              <ChevronRightIcon className="w-5 h-5 text-gray-600" />
            </button>
          </>
        )}

        {/* Zoom button */}
        <button
          onClick={handleImageClick}
          className="absolute top-4 right-4 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
          aria-label="Ver imagen ampliada"
        >
          <MagnifyingGlassPlusIcon className="w-5 h-5 text-gray-600" />
        </button>

        {/* Image indicator */}
        {sortedImages.length > 1 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
            {sortedImages.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full transition-colors ${
                  index === selectedImageIndex ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {sortedImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {sortedImages.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setSelectedImageIndex(index)}
              className={`
                flex-shrink-0 w-16 h-16 rounded-md overflow-hidden border-2 transition-all
                ${index === selectedImageIndex 
                  ? 'border-blue-600 ring-1 ring-blue-600' 
                  : 'border-gray-200 hover:border-gray-300'
                }
              `}
            >
              <img
                src={image.thumbnail_url || image.url}
                alt={image.alt_text || `${productName} - Vista ${index + 1}`}
                className="w-full h-full object-cover object-center"
              />
            </button>
          ))}
        </div>
      )}

      {/* Zoom modal */}
      {isZoomOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-full">
            <button
              onClick={() => setIsZoomOpen(false)}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 text-2xl font-light"
              aria-label="Cerrar zoom"
            >
              ×
            </button>
            
            <img
              src={currentImage.url}
              alt={currentImage.alt_text || productName}
              className="max-w-full max-h-full object-contain"
            />

            {/* Navigation in zoom */}
            {sortedImages.length > 1 && (
              <>
                <button
                  onClick={goToPrevious}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 p-3 bg-white/20 hover:bg-white/30 rounded-full text-white"
                  aria-label="Imagen anterior"
                >
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
                
                <button
                  onClick={goToNext}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 p-3 bg-white/20 hover:bg-white/30 rounded-full text-white"
                  aria-label="Imagen siguiente"
                >
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Image counter */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white/20 text-white px-3 py-1 rounded-full text-sm">
              {selectedImageIndex + 1} / {sortedImages.length}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}