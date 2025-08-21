import { useState, useEffect, useMemo } from 'react'
import { productVariantService } from '../services/ProductVariantService'
import type { ProductWithRelations } from '../services/supabase'

interface ProductImageWithSource {
  id: string
  url: string
  alt_text: string
  image_type: string
  display_order: number
  webp_url?: string | null
  thumbnail_url?: string | null
  source_product_id: string
  source_type: 'parent' | 'variant'
  variant_attributes?: any
}

interface UseProductImageGalleryReturn {
  allImages: ProductImageWithSource[]
  currentImageIndex: number
  currentImage: ProductImageWithSource | null
  autoSelectedVariant: ProductWithRelations | null
  nextImage: () => void
  prevImage: () => void
  goToImage: (index: number) => void
  isLoading: boolean
  error: string | null
}

/**
 * Custom hook to manage a combined image gallery from parent + variants
 * Auto-selects variant based on current image being viewed
 */
export const useProductImageGallery = (
  parentProduct: ProductWithRelations | null
): UseProductImageGalleryReturn => {
  const [variants, setVariants] = useState<ProductWithRelations[]>([])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load variants when parent product changes
  useEffect(() => {
    if (!parentProduct || parentProduct.variant_type !== 'parent') {
      setVariants([])
      return
    }

    const loadVariants = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await productVariantService.getVariantsByParent(parentProduct.id)
        if (!result.error && result.data) {
          setVariants(result.data)
        } else {
          setError(result.error || 'Error loading variants')
        }
      } catch (err) {
        setError('Failed to load variants')
        console.error('Error loading variants for gallery:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadVariants()
  }, [parentProduct])

  // Combine all images from parent + variants
  const allImages = useMemo((): ProductImageWithSource[] => {
    if (!parentProduct) return []

    const images: ProductImageWithSource[] = []

    // Add parent product images
    if (parentProduct.product_images && parentProduct.product_images.length > 0) {
      parentProduct.product_images.forEach((image) => {
        images.push({
          id: `parent_${image.id || Math.random()}`,
          url: image.url,
          alt_text: image.alt_text || `${parentProduct.display_name || parentProduct.name} - Imagen`,
          image_type: image.image_type || 'gallery',
          display_order: image.display_order || 0,
          webp_url: image.webp_url,
          thumbnail_url: image.thumbnail_url,
          source_product_id: parentProduct.id,
          source_type: 'parent',
          variant_attributes: parentProduct.variant_attributes
        })
      })
    }

    // Add variant images
    variants.forEach((variant) => {
      if (variant.product_images && variant.product_images.length > 0) {
        variant.product_images.forEach((image) => {
          images.push({
            id: `variant_${variant.id}_${image.id || Math.random()}`,
            url: image.url,
            alt_text: image.alt_text || `${variant.display_name || variant.name} - Imagen`,
            image_type: image.image_type || 'gallery',
            display_order: image.display_order || 0,
            webp_url: image.webp_url,
            thumbnail_url: image.thumbnail_url,
            source_product_id: variant.id,
            source_type: 'variant',
            variant_attributes: variant.variant_attributes
          })
        })
      }
    })

    // Sort by display_order, then by source (parent first)
    return images.sort((a, b) => {
      // First sort by display_order
      if (a.display_order !== b.display_order) {
        return a.display_order - b.display_order
      }
      // If same display_order, parent images come first
      if (a.source_type !== b.source_type) {
        return a.source_type === 'parent' ? -1 : 1
      }
      return 0
    })
  }, [parentProduct, variants])

  // Current image
  const currentImage = useMemo(() => {
    return allImages[currentImageIndex] || null
  }, [allImages, currentImageIndex])

  // Auto-selected variant based on current image
  const autoSelectedVariant = useMemo((): ProductWithRelations | null => {
    if (!currentImage || currentImage.source_type === 'parent') {
      return null // Show parent product
    }

    // Find the variant that owns this image
    return variants.find(variant => variant.id === currentImage.source_product_id) || null
  }, [currentImage, variants])

  // Navigation functions
  const nextImage = () => {
    if (allImages.length === 0) return
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length)
  }

  const prevImage = () => {
    if (allImages.length === 0) return
    setCurrentImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length)
  }

  const goToImage = (index: number) => {
    if (index >= 0 && index < allImages.length) {
      setCurrentImageIndex(index)
    }
  }

  // Reset image index when images change
  useEffect(() => {
    if (allImages.length > 0 && currentImageIndex >= allImages.length) {
      setCurrentImageIndex(0)
    }
  }, [allImages.length, currentImageIndex])

  return {
    allImages,
    currentImageIndex,
    currentImage,
    autoSelectedVariant,
    nextImage,
    prevImage,
    goToImage,
    isLoading,
    error
  }
}