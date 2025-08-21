import { useState, useEffect } from 'react'

interface ImageDimensions {
  width: number
  height: number
  aspectRatio: number
  isLoading: boolean
  error: string | null
}

/**
 * Hook to get image dimensions and prevent CLS
 * ✅ ULTRATHINK: Optimizes Cumulative Layout Shift by pre-calculating dimensions
 */
export const useImageDimensions = (src: string): ImageDimensions => {
  const [dimensions, setDimensions] = useState<ImageDimensions>({
    width: 0,
    height: 0,
    aspectRatio: 1,
    isLoading: true,
    error: null
  })

  useEffect(() => {
    if (!src) {
      setDimensions(prev => ({ ...prev, isLoading: false, error: 'No source provided' }))
      return
    }

    setDimensions(prev => ({ ...prev, isLoading: true, error: null }))

    const img = new Image()
    
    img.onload = () => {
      setDimensions({
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: img.naturalHeight / img.naturalWidth,
        isLoading: false,
        error: null
      })
    }

    img.onerror = () => {
      setDimensions(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to load image'
      }))
    }

    img.src = src

    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [src])

  return dimensions
}

/**
 * Hook to maintain consistent aspect ratios across similar components
 * Prevents CLS when images have different aspect ratios
 */
export const useConsistentAspectRatio = (
  images: string[], 
  fallbackRatio: number = 1
): { aspectRatio: number; isLoading: boolean } => {
  const [aspectRatio, setAspectRatio] = useState(fallbackRatio)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!images.length) {
      setIsLoading(false)
      return
    }

    const loadImages = async () => {
      setIsLoading(true)
      const ratios: number[] = []

      const imagePromises = images.map(src => {
        return new Promise<number>((resolve) => {
          const img = new Image()
          img.onload = () => resolve(img.naturalHeight / img.naturalWidth)
          img.onerror = () => resolve(fallbackRatio)
          img.src = src
        })
      })

      try {
        const results = await Promise.all(imagePromises)
        ratios.push(...results.filter(ratio => ratio > 0))
        
        if (ratios.length > 0) {
          // Use the most common aspect ratio or average
          const avgRatio = ratios.reduce((sum, r) => sum + r, 0) / ratios.length
          setAspectRatio(avgRatio)
        }
      } catch (error) {
        console.error('Error loading images for aspect ratio calculation:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadImages()
  }, [images, fallbackRatio])

  return { aspectRatio, isLoading }
}