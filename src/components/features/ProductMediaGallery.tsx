import React, { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, MagnifyingGlassPlusIcon, PlayIcon, PauseIcon } from '@heroicons/react/24/outline'
import type { Tables } from '../../services'

type ProductImage = Tables<'product_images'>
type ProductVideo = Tables<'product_videos'>

interface MediaItem {
  id: string
  url: string
  alt_text: string | null
  display_order: number
  type: 'image' | 'video'
  thumbnail_url?: string | null
  poster_url?: string | null
  duration_seconds?: number | null
  title?: string | null
  caption?: string | null
}

interface ProductMediaGalleryProps {
  images: ProductImage[]
  videos?: ProductVideo[]
  productName: string
  className?: string
}

export const ProductMediaGallery: React.FC<ProductMediaGalleryProps> = ({
  images,
  videos = [],
  productName,
  className = ''
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isZoomOpen, setIsZoomOpen] = useState(false)
  const [isVideoPlaying, setIsVideoPlaying] = useState(false)
  const [videoRef, setVideoRef] = useState<HTMLVideoElement | null>(null)

  // Combine and sort all media items
  const allMedia: MediaItem[] = [
    ...images.map(img => ({
      id: img.id,
      url: img.url,
      alt_text: img.alt_text,
      display_order: img.display_order,
      type: 'image' as const,
      thumbnail_url: img.thumbnail_url,
      title: img.title,
      caption: img.caption
    })),
    ...videos.map(vid => ({
      id: vid.id,
      url: vid.url,
      alt_text: vid.alt_text,
      display_order: vid.display_order,
      type: 'video' as const,
      thumbnail_url: vid.thumbnail_url,
      poster_url: vid.poster_url,
      duration_seconds: vid.duration_seconds,
      title: vid.title,
      caption: vid.caption
    }))
  ].sort((a, b) => a.display_order - b.display_order)

  if (allMedia.length === 0) {
    return (
      <div className={`aspect-square bg-gray-100 rounded-lg flex items-center justify-center ${className}`}>
        <div className="text-center text-gray-400">
          <div className="w-16 h-16 mx-auto mb-4">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p>Sin contenido disponible</p>
        </div>
      </div>
    )
  }

  const currentMedia = allMedia[selectedIndex]

  const goToPrevious = () => {
    setSelectedIndex(prev => prev === 0 ? allMedia.length - 1 : prev - 1)
    setIsVideoPlaying(false)
  }

  const goToNext = () => {
    setSelectedIndex(prev => prev === allMedia.length - 1 ? 0 : prev + 1)
    setIsVideoPlaying(false)
  }

  const handleMediaClick = () => {
    if (currentMedia.type === 'image') {
      setIsZoomOpen(true)
    } else {
      toggleVideoPlayback()
    }
  }

  const toggleVideoPlayback = () => {
    if (videoRef) {
      if (isVideoPlaying) {
        videoRef.pause()
      } else {
        videoRef.play()
      }
      setIsVideoPlaying(!isVideoPlaying)
    }
  }

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  return (
    <div className={className}>
      {/* Main media display */}
      <div className="relative aspect-square mb-4 bg-gray-100 rounded-lg overflow-hidden group">
        {currentMedia.type === 'image' ? (
          <img
            src={currentMedia.url}
            alt={currentMedia.alt_text || productName}
            className="w-full h-full object-cover object-center cursor-zoom-in transition-transform duration-300 group-hover:scale-105"
            onClick={handleMediaClick}
          />
        ) : (
          <div className="relative w-full h-full">
            <video
              ref={setVideoRef}
              src={currentMedia.url}
              poster={currentMedia.poster_url || currentMedia.thumbnail_url || undefined}
              className="w-full h-full object-cover object-center cursor-pointer"
              onClick={handleMediaClick}
              onPlay={() => setIsVideoPlaying(true)}
              onPause={() => setIsVideoPlaying(false)}
              onEnded={() => setIsVideoPlaying(false)}
              onLoadedMetadata={() => {
                // Apply trim settings when video loads
                if (videoRef && currentMedia.trim_start_seconds) {
                  videoRef.currentTime = currentMedia.trim_start_seconds
                }
              }}
              onTimeUpdate={() => {
                // Auto-pause at trim end time
                if (videoRef && currentMedia.trim_end_seconds && videoRef.currentTime >= currentMedia.trim_end_seconds) {
                  videoRef.pause()
                  if (currentMedia.trim_start_seconds) {
                    videoRef.currentTime = currentMedia.trim_start_seconds
                  }
                }
              }}
              controls={false}
              muted
              loop={false}
            />
            
            {/* Video overlay controls */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <button
                onClick={handleMediaClick}
                className="bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full p-4 transition-all pointer-events-auto"
                aria-label={isVideoPlaying ? 'Pausar video' : 'Reproducir video'}
              >
                {isVideoPlaying ? (
                  <PauseIcon className="w-8 h-8 text-white" />
                ) : (
                  <PlayIcon className="w-8 h-8 text-white" />
                )}
              </button>
            </div>

            {/* Duration indicator */}
            {currentMedia.duration_seconds && (
              <div className="absolute bottom-4 right-4 bg-black bg-opacity-75 text-white text-sm px-2 py-1 rounded">
                {(() => {
                  // Show trimmed duration if trim settings exist
                  if (currentMedia.trim_start_seconds !== null && currentMedia.trim_end_seconds !== null) {
                    const trimmedDuration = currentMedia.trim_end_seconds - currentMedia.trim_start_seconds
                    return formatDuration(trimmedDuration)
                  }
                  return formatDuration(currentMedia.duration_seconds)
                })()}
              </div>
            )}
          </div>
        )}

        {/* Navigation arrows */}
        {allMedia.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
              aria-label="Contenido anterior"
            >
              <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
            </button>
            
            <button
              onClick={goToNext}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
              aria-label="Contenido siguiente"
            >
              <ChevronRightIcon className="w-5 h-5 text-gray-600" />
            </button>
          </>
        )}

        {/* Zoom button for images */}
        {currentMedia.type === 'image' && (
          <button
            onClick={handleMediaClick}
            className="absolute top-4 right-4 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all opacity-0 group-hover:opacity-100"
            aria-label="Ver imagen ampliada"
          >
            <MagnifyingGlassPlusIcon className="w-5 h-5 text-gray-600" />
          </button>
        )}

        {/* Media indicator dots */}
        {allMedia.length > 1 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
            {allMedia.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full transition-colors ${
                  index === selectedIndex ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        )}

        {/* Media type indicator */}
        <div className="absolute top-4 left-4 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
          {currentMedia.type === 'video' ? '🎥' : '📸'} {selectedIndex + 1}/{allMedia.length}
        </div>
      </div>

      {/* Thumbnail strip */}
      {allMedia.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {allMedia.map((media, index) => (
            <button
              key={media.id}
              onClick={() => {
                setSelectedIndex(index)
                setIsVideoPlaying(false)
              }}
              className={`
                flex-shrink-0 w-16 h-16 rounded-md overflow-hidden border-2 transition-all relative
                ${index === selectedIndex 
                  ? 'border-blue-600 ring-1 ring-blue-600' 
                  : 'border-gray-200 hover:border-gray-300'
                }
              `}
            >
              {media.type === 'video' ? (
                <div className="relative w-full h-full">
                  <img
                    src={media.thumbnail_url || media.poster_url || ''}
                    alt={media.alt_text || `${productName} - Video ${index + 1}`}
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <PlayIcon className="w-4 h-4 text-white drop-shadow-lg" />
                  </div>
                </div>
              ) : (
                <img
                  src={media.thumbnail_url || media.url}
                  alt={media.alt_text || `${productName} - Vista ${index + 1}`}
                  className="w-full h-full object-cover object-center"
                />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Image zoom modal */}
      {isZoomOpen && currentMedia.type === 'image' && (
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
              src={currentMedia.url}
              alt={currentMedia.alt_text || productName}
              className="max-w-full max-h-full object-contain"
            />

            {/* Navigation in zoom */}
            {allMedia.length > 1 && (
              <>
                <button
                  onClick={goToPrevious}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 p-3 bg-white/20 hover:bg-white/30 rounded-full text-white"
                  aria-label="Contenido anterior"
                >
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
                
                <button
                  onClick={goToNext}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 p-3 bg-white/20 hover:bg-white/30 rounded-full text-white"
                  aria-label="Contenido siguiente"
                >
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Media counter */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white/20 text-white px-3 py-1 rounded-full text-sm">
              {selectedIndex + 1} / {allMedia.length}
            </div>
          </div>
        </div>
      )}

      {/* Media caption */}
      {(currentMedia.title || currentMedia.caption) && (
        <div className="mt-2 text-sm text-gray-600">
          {currentMedia.title && (
            <p className="font-medium">{currentMedia.title}</p>
          )}
          {currentMedia.caption && (
            <p className="text-gray-500">{currentMedia.caption}</p>
          )}
        </div>
      )}
    </div>
  )
}