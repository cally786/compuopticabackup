// ✅ ULTRATHINK: Responsive image utilities for optimal loading

export interface ResponsiveImageSizes {
  mobile: number    // 320px-768px
  tablet: number    // 768px-1024px  
  desktop: number   // 1024px+
}

export interface ResponsiveImageConfig {
  src: string
  sizes: ResponsiveImageSizes
  quality?: number
  format?: 'webp' | 'jpg' | 'png'
}

/**
 * Generates srcset string for responsive images
 * Supports Supabase image transformations and fallback to placeholder API
 */
export const generateSrcSet = (config: ResponsiveImageConfig): string => {
  const { src, sizes, quality = 80, format = 'webp' } = config
  
  // Check if it's a Supabase storage URL
  const isSupabaseUrl = src.includes('supabase.co') || src.includes('supabase.in')
  
  if (isSupabaseUrl) {
    // Use Supabase image transformations
    const baseSrc = src.split('?')[0] // Remove existing query params
    return [
      `${baseSrc}?width=${sizes.mobile}&quality=${quality}&format=${format} ${sizes.mobile}w`,
      `${baseSrc}?width=${sizes.tablet}&quality=${quality}&format=${format} ${sizes.tablet}w`,
      `${baseSrc}?width=${sizes.desktop}&quality=${quality}&format=${format} ${sizes.desktop}w`
    ].join(', ')
  }
  
  // For placeholder API or other sources, return as-is
  // In production, you might want to use a service like Cloudinary
  return `${src} ${sizes.desktop}w`
}

/**
 * Generates sizes attribute for responsive images
 */
export const generateSizes = (config: ResponsiveImageSizes): string => {
  return [
    `(max-width: 768px) ${config.mobile}px`,
    `(max-width: 1024px) ${config.tablet}px`,
    `${config.desktop}px`
  ].join(', ')
}

/**
 * Get optimal image size for current viewport
 */
export const getOptimalImageSize = (): keyof ResponsiveImageSizes => {
  if (typeof window === 'undefined') return 'desktop'
  
  const width = window.innerWidth
  if (width <= 768) return 'mobile'
  if (width <= 1024) return 'tablet'
  return 'desktop'
}

/**
 * Predefined responsive configurations for common use cases
 */
export const RESPONSIVE_CONFIGS = {
  // Product detail main image
  productMain: {
    mobile: 360,
    tablet: 500,
    desktop: 600
  },
  
  // Product thumbnails
  productThumbnail: {
    mobile: 80,
    tablet: 100,
    desktop: 120
  },
  
  // Catalog grid images
  catalogGrid: {
    mobile: 300,
    tablet: 350,
    desktop: 400
  },
  
  // Hero/banner images
  hero: {
    mobile: 800,
    tablet: 1200,  
    desktop: 1600
  }
} as const

/**
 * Generate complete responsive image props
 */
export const getResponsiveImageProps = (
  src: string, 
  configName: keyof typeof RESPONSIVE_CONFIGS,
  options: Partial<ResponsiveImageConfig> = {}
) => {
  const sizes = RESPONSIVE_CONFIGS[configName]
  const config: ResponsiveImageConfig = {
    src,
    sizes,
    ...options
  }
  
  return {
    src,
    srcSet: generateSrcSet(config),
    sizes: generateSizes(sizes)
  }
}

/**
 * Preload critical images with appropriate sizes
 */
export const preloadImage = (
  src: string, 
  configName: keyof typeof RESPONSIVE_CONFIGS
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const config = RESPONSIVE_CONFIGS[configName]
    const currentSize = getOptimalImageSize()
    
    // Load the size appropriate for current viewport
    const targetSize = config[currentSize]
    
    img.onload = () => resolve()
    img.onerror = reject
    
    // If it's a Supabase URL, request optimized size
    if (src.includes('supabase.co') || src.includes('supabase.in')) {
      const baseSrc = src.split('?')[0]
      img.src = `${baseSrc}?width=${targetSize}&quality=80&format=webp`
    } else {
      img.src = src
    }
  })
}

/**
 * Calculate aspect ratio to prevent CLS
 */
export const calculateAspectRatio = (width: number, height: number): string => {
  return `${(height / width) * 100}%`
}

/**
 * Common aspect ratios for product images
 */
export const ASPECT_RATIOS = {
  square: '100%',      // 1:1
  portrait: '133.33%', // 3:4
  landscape: '75%',    // 4:3
  wide: '56.25%'       // 16:9
} as const