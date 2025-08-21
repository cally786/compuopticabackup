import React, { useState, useRef, useEffect } from 'react'
import { RESPONSIVE_CONFIGS, getResponsiveImageProps, ASPECT_RATIOS } from '../../utils/imageUtils'

interface LazyImageProps {
  src: string
  alt: string
  className?: string
  placeholder?: string
  onLoad?: () => void
  onError?: () => void
  // Responsive image options
  responsive?: keyof typeof RESPONSIVE_CONFIGS
  aspectRatio?: keyof typeof ASPECT_RATIOS | string
  // Direct srcSet support
  srcSet?: string
  sizes?: string
}

const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  className = '',
  placeholder = '/placeholder-product.jpg',
  onLoad,
  onError,
  responsive,
  aspectRatio = 'square',
  srcSet: customSrcSet,
  sizes: customSizes,
}) => {
  const [isLoaded, setIsLoaded] = useState(false)
  const [isInView, setIsInView] = useState(false)
  const [hasError, setHasError] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  
  // Generate responsive image props if responsive config is provided
  const responsiveProps = responsive ? getResponsiveImageProps(src, responsive) : null
  const srcSet = customSrcSet || responsiveProps?.srcSet
  const sizes = customSizes || responsiveProps?.sizes
  
  // Get aspect ratio value
  const aspectRatioValue = typeof aspectRatio === 'string' && aspectRatio in ASPECT_RATIOS 
    ? ASPECT_RATIOS[aspectRatio as keyof typeof ASPECT_RATIOS]
    : aspectRatio

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true)
          observer.disconnect()
        }
      },
      {
        threshold: 0.1,
        rootMargin: '200px',
      }
    )

    if (imgRef.current) {
      observer.observe(imgRef.current)
    }

    return () => observer.disconnect()
  }, [])

  const handleLoad = () => {
    setIsLoaded(true)
    onLoad?.()
  }

  const handleError = () => {
    setHasError(true)
    onError?.()
  }

  const showPlaceholder = (!isInView || !isLoaded) && !hasError

  return (
    <div 
      ref={imgRef} 
      className={`relative overflow-hidden ${className}`}
      style={{
        paddingBottom: aspectRatioValue
      }}
    >
      {/* Placeholder/Loading State */}
      {showPlaceholder && (
        <div className="absolute inset-0 bg-gray-100 animate-pulse flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
        </div>
      )}

      {/* Error State */}
      {hasError && (
        <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <svg className="h-12 w-12 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm">Error al cargar imagen</p>
          </div>
        </div>
      )}

      {/* Actual Image */}
      {isInView && (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
        />
      )}
    </div>
  )
}

export default LazyImage