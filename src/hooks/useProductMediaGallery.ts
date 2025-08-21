import { useState, useEffect, useMemo } from 'react'
import { productVariantService } from '../services/ProductVariantService'
import { supabase } from '../services/supabase'
import type { ProductWithRelations } from '../services/supabase'
import type { Tables } from '../services'

type ProductVideo = Tables<'product_videos'>

interface MediaItemWithSource {
  id: string
  url: string
  alt_text: string
  display_order: number
  type: 'image' | 'video'
  source_product_id: string
  source_type: 'parent' | 'variant'
  variant_attributes?: any
  // Image specific
  image_type?: string
  webp_url?: string | null
  thumbnail_url?: string | null
  // Video specific
  duration_seconds?: number | null
  poster_url?: string | null
  trim_start_seconds?: number | null
  trim_end_seconds?: number | null
  original_duration_seconds?: number | null
  crop_x?: number | null
  crop_y?: number | null
  crop_width?: number | null
  crop_height?: number | null
  original_width?: number | null
  original_height?: number | null
}

interface UseProductMediaGalleryReturn {
  allMedia: MediaItemWithSource[]
  currentMediaIndex: number
  currentMedia: MediaItemWithSource | null
  autoSelectedVariant: ProductWithRelations | null
  nextMedia: () => void
  prevMedia: () => void
  goToMedia: (index: number) => void
  isLoading: boolean
  error: string | null
}

/**
 * Custom hook to manage a combined media gallery (images + videos) from parent + variants
 * Auto-selects variant based on current media being viewed
 */
export const useProductMediaGallery = (
  parentProduct: ProductWithRelations | null
): UseProductMediaGalleryReturn => {
  const [variants, setVariants] = useState<ProductWithRelations[]>([])
  const [parentVideos, setParentVideos] = useState<ProductVideo[]>([])
  const [variantVideos, setVariantVideos] = useState<Record<string, ProductVideo[]>>({})
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0)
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

  // Load parent product videos
  useEffect(() => {
    if (!parentProduct) {
      setParentVideos([])
      return
    }

    const loadParentVideos = async () => {
      try {
        const { data: videos, error } = await supabase
          .from('product_videos')
          .select('*')
          .eq('product_id', parentProduct.id)
          .eq('is_active', true)
          .order('display_order', { ascending: true })

        if (!error && videos) {
          setParentVideos(videos)
        } else {
          console.error('Error loading parent videos:', error)
        }
      } catch (error) {
        console.error('Error loading parent videos:', error)
      }
    }

    loadParentVideos()
  }, [parentProduct])

  // Load variant videos
  useEffect(() => {
    if (variants.length === 0) {
      setVariantVideos({})
      return
    }

    const loadVariantVideos = async () => {
      try {
        const variantIds = variants.map(v => v.id)
        const { data: videos, error } = await supabase
          .from('product_videos')
          .select('*')
          .in('product_id', variantIds)
          .eq('is_active', true)
          .order('display_order', { ascending: true })

        if (!error && videos) {
          // Group videos by product_id
          const videosByProduct = videos.reduce((acc, video) => {
            if (!acc[video.product_id]) {
              acc[video.product_id] = []
            }
            acc[video.product_id].push(video)
            return acc
          }, {} as Record<string, ProductVideo[]>)
          
          setVariantVideos(videosByProduct)
        } else {
          console.error('Error loading variant videos:', error)
        }
      } catch (error) {
        console.error('Error loading variant videos:', error)
      }
    }

    loadVariantVideos()
  }, [variants])

  // Combine all media from parent + variants
  const allMedia = useMemo((): MediaItemWithSource[] => {
    if (!parentProduct) return []

    const media: MediaItemWithSource[] = []

    // Add parent product images
    if (parentProduct.product_images && parentProduct.product_images.length > 0) {
      parentProduct.product_images.forEach((image) => {
        media.push({
          id: `parent_img_${image.id || Math.random()}`,
          url: image.url,
          alt_text: image.alt_text || `${parentProduct.display_name || parentProduct.name} - Imagen`,
          display_order: image.display_order || 0,
          type: 'image',
          source_product_id: parentProduct.id,
          source_type: 'parent',
          variant_attributes: parentProduct.variant_attributes,
          image_type: image.image_type || 'gallery',
          webp_url: image.webp_url,
          thumbnail_url: image.thumbnail_url
        })
      })
    }

    // Add parent product videos
    parentVideos.forEach((video) => {
      media.push({
        id: `parent_vid_${video.id}`,
        url: video.url,
        alt_text: video.alt_text || `${parentProduct.display_name || parentProduct.name} - Video`,
        display_order: video.display_order || 0,
        type: 'video',
        source_product_id: parentProduct.id,
        source_type: 'parent',
        variant_attributes: parentProduct.variant_attributes,
        thumbnail_url: video.thumbnail_url,
        poster_url: video.poster_url,
        duration_seconds: video.duration_seconds,
        trim_start_seconds: video.trim_start_seconds,
        trim_end_seconds: video.trim_end_seconds,
        original_duration_seconds: video.original_duration_seconds,
        crop_x: video.crop_x,
        crop_y: video.crop_y,
        crop_width: video.crop_width,
        crop_height: video.crop_height,
        original_width: video.original_width,
        original_height: video.original_height
      })
    })

    // Add variant images and videos
    variants.forEach((variant) => {
      // Add variant images
      if (variant.product_images && variant.product_images.length > 0) {
        variant.product_images.forEach((image) => {
          media.push({
            id: `variant_img_${variant.id}_${image.id || Math.random()}`,
            url: image.url,
            alt_text: image.alt_text || `${variant.display_name || variant.name} - Imagen`,
            display_order: image.display_order || 0,
            type: 'image',
            source_product_id: variant.id,
            source_type: 'variant',
            variant_attributes: variant.variant_attributes,
            image_type: image.image_type || 'gallery',
            webp_url: image.webp_url,
            thumbnail_url: image.thumbnail_url
          })
        })
      }

      // Add variant videos
      const videos = variantVideos[variant.id] || []
      videos.forEach((video) => {
        media.push({
          id: `variant_vid_${variant.id}_${video.id}`,
          url: video.url,
          alt_text: video.alt_text || `${variant.display_name || variant.name} - Video`,
          display_order: video.display_order || 0,
          type: 'video',
          source_product_id: variant.id,
          source_type: 'variant',
          variant_attributes: variant.variant_attributes,
          thumbnail_url: video.thumbnail_url,
          poster_url: video.poster_url,
          duration_seconds: video.duration_seconds,
          trim_start_seconds: video.trim_start_seconds,
          trim_end_seconds: video.trim_end_seconds,
          original_duration_seconds: video.original_duration_seconds,
          crop_x: video.crop_x,
          crop_y: video.crop_y,
          crop_width: video.crop_width,
          crop_height: video.crop_height,
          original_width: video.original_width,
          original_height: video.original_height
        })
      })
    })

    // Sort by display_order, then by source (parent first), then by type (images first)
    return media.sort((a, b) => {
      // First sort by display_order
      if (a.display_order !== b.display_order) {
        return a.display_order - b.display_order
      }
      // If same display_order, parent media comes first
      if (a.source_type !== b.source_type) {
        return a.source_type === 'parent' ? -1 : 1
      }
      // If same source, images come before videos
      if (a.type !== b.type) {
        return a.type === 'image' ? -1 : 1
      }
      return 0
    })
  }, [parentProduct, parentVideos, variants, variantVideos])

  // Current media
  const currentMedia = useMemo(() => {
    return allMedia[currentMediaIndex] || null
  }, [allMedia, currentMediaIndex])

  // Auto-selected variant based on current media
  const autoSelectedVariant = useMemo((): ProductWithRelations | null => {
    if (!currentMedia || currentMedia.source_type === 'parent') {
      return null // Show parent product
    }

    // Find the variant that owns this media
    return variants.find(variant => variant.id === currentMedia.source_product_id) || null
  }, [currentMedia, variants])

  // Navigation functions
  const nextMedia = () => {
    if (allMedia.length === 0) return
    setCurrentMediaIndex((prev) => (prev + 1) % allMedia.length)
  }

  const prevMedia = () => {
    if (allMedia.length === 0) return
    setCurrentMediaIndex((prev) => (prev - 1 + allMedia.length) % allMedia.length)
  }

  const goToMedia = (index: number) => {
    if (index >= 0 && index < allMedia.length) {
      setCurrentMediaIndex(index)
    }
  }

  // Reset media index when media changes
  useEffect(() => {
    if (allMedia.length > 0 && currentMediaIndex >= allMedia.length) {
      setCurrentMediaIndex(0)
    }
  }, [allMedia.length, currentMediaIndex])

  return {
    allMedia,
    currentMediaIndex,
    currentMedia,
    autoSelectedVariant,
    nextMedia,
    prevMedia,
    goToMedia,
    isLoading,
    error
  }
}