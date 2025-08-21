import React, { memo, useState, useCallback, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  EyeIcon,
  HeartIcon,
  ShoppingCartIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { useProductImageGallery } from '../../hooks/useProductImageGallery'
import { productVariantService } from '../../services/ProductVariantService'
import LazyImage from '../ui/LazyImage'
import type { ProductWithRelations } from '../../services/supabase'

interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  price_cents: number;
  sale_price_cents: number | null;
  brand_name: string;
  category_name: string;
  images: Array<{
    url: string;
    alt_text: string;
    image_type: string;
    display_order: number;
  }> | null;
  track_inventory: boolean;
  stock_quantity: number | null;
  is_new: boolean;
  is_active: boolean;
  specifications?: any;
  description?: string;
  variant_type?: string;
  variant_attributes?: any;
}

interface EnhancedCatalogCardProps {
  product: CatalogProduct
  onAddToCart: (product: CatalogProduct, variant?: ProductWithRelations) => void
  formatPrice: (priceCents: number) => string
  cartLoading: boolean
}

// Helper function to get color hex from color name
const getColorHex = (colorName: string): string => {
  const colorMap: Record<string, string> = {
    'negro': '#000000',
    'black': '#000000',
    'blanco': '#FFFFFF',
    'white': '#FFFFFF',
    'rojo': '#DC2626',
    'red': '#DC2626',
    'azul': '#2563EB',
    'blue': '#2563EB',
    'verde': '#16A34A',
    'green': '#16A34A',
    'amarillo': '#EAB308',
    'yellow': '#EAB308',
    'naranja': '#EA580C',
    'orange': '#EA580C',
    'rosa': '#EC4899',
    'pink': '#EC4899',
    'púrpura': '#9333EA',
    'purple': '#9333EA',
    'gris': '#6B7280',
    'gray': '#6B7280',
    'grey': '#6B7280',
    'marrón': '#92400E',
    'brown': '#92400E',
    'café': '#92400E',
    'dorado': '#F59E0B',
    'gold': '#F59E0B',
    'plateado': '#9CA3AF',
    'silver': '#9CA3AF',
    'transparente': '#F3F4F6',
    'transparent': '#F3F4F6',
  }
  
  const normalizedName = colorName.toLowerCase().trim()
  return colorMap[normalizedName] || '#6B7280' // Default gray
}

export const EnhancedCatalogCard: React.FC<EnhancedCatalogCardProps> = memo(({
  product,
  onAddToCart,
  formatPrice,
  cartLoading
}) => {
  const navigate = useNavigate()
  const [isHovered, setIsHovered] = useState(false)
  const [variants, setVariants] = useState<ProductWithRelations[]>([])
  const [loadingVariants, setLoadingVariants] = useState(false)
  
  // Local selection state for preview
  const [selectedColor, setSelectedColor] = useState<string>('')
  const [selectedSize, setSelectedSize] = useState<string>('')

  // Convert catalog product to ProductWithRelations for the hook
  const productForGallery = useMemo((): ProductWithRelations | null => {
    if (!product) return null
    
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      display_name: product.name,
      commercial_name: product.name,
      price_cents: product.price_cents,
      sale_price_cents: product.sale_price_cents,
      variant_type: (product.variant_type as any) || 'standalone',
      variant_attributes: product.variant_attributes || {},
      product_images: product.images?.map(img => ({
        id: Math.random().toString(),
        url: img.url,
        alt_text: img.alt_text,
        image_type: img.image_type,
        display_order: img.display_order
      })) || [],
      // Other required fields with defaults
      description: product.description || '',
      stock_quantity: product.stock_quantity,
      track_inventory: product.track_inventory,
      is_new: product.is_new,
      is_featured: false,
      is_active: product.is_active,
      created_at: '',
      updated_at: '',
      brand_id: '',
      category_id: '',
      sku: '',
      variant_parent_id: null,
      position_in_variant: null,
      brand: null,
      category: null,
      specifications: product.specifications
    }
  }, [product])

  // Use the image gallery hook
  const {
    allImages,
    currentImageIndex,
    currentImage,
    autoSelectedVariant,
    nextImage,
    prevImage,
    goToImage
  } = useProductImageGallery(productForGallery)

  // ✨ Debug: Log image gallery state (only when significant changes occur)
  useEffect(() => {
    if (variants.length > 0 && allImages.length > 1) {
      console.log('🖼️ Gallery Ready:', {
        productName: product.name,
        allImagesCount: allImages.length,
        variantsCount: variants.length,
        currentIndex: currentImageIndex
      })
    }
  }, [variants.length, allImages.length]) // Only log when variants or images change

  // ✨ Sync image-based variant selection with local state
  useEffect(() => {
    if (autoSelectedVariant?.variant_attributes) {
      setSelectedColor(autoSelectedVariant.variant_attributes.color || '')
      setSelectedSize(autoSelectedVariant.variant_attributes.size || '')
    } else if (product.variant_attributes && currentImage?.source_type === 'parent') {
      // Show parent attributes when viewing parent image
      setSelectedColor(product.variant_attributes.color || '')
      setSelectedSize(product.variant_attributes.size || '')
    }
  }, [autoSelectedVariant, currentImage, product.variant_attributes])

  // ✨ Load variants immediately for parent products (not just on hover)
  const loadVariants = useCallback(async () => {
    if (product.variant_type !== 'parent' || loadingVariants || variants.length > 0) {
      return
    }
    
    setLoadingVariants(true)
    try {
      const result = await productVariantService.getVariantsByParent(product.id)
      
      if (!result.error && result.data) {
        setVariants(result.data)
        console.log('✅ Loaded variants for catalog:', product.name, '→', result.data.length, 'variants')
      }
    } catch (error) {
      console.error('💥 Error loading variants:', error)
    } finally {
      setLoadingVariants(false)
    }
  }, [product.id, product.variant_type, product.name, loadingVariants, variants.length])

  // ✨ Load variants immediately when component mounts
  useEffect(() => {
    if (product.variant_type === 'parent' && !loadingVariants && variants.length === 0) {
      loadVariants()
    }
  }, [product.id, product.variant_type]) // Remove loadVariants and variants.length from dependencies

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true)
    // Variants are already loaded on mount, no need to reload on hover
  }, [])

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false)
  }, [])

  // ✨ Handle color selection - find and navigate to corresponding image
  const handleColorSelect = useCallback((color: string) => {
    setSelectedColor(color)
    
    // Find the first image that matches this color
    const matchingImageIndex = allImages.findIndex((image) => {
      if (image.source_type === 'parent') {
        return product.variant_attributes?.color === color
      } else {
        return image.variant_attributes?.color === color
      }
    })
    
    if (matchingImageIndex !== -1) {
      goToImage(matchingImageIndex)
    }
    
    // Auto-select size if only one available for this color
    const availableSizesForColor = getAvailableSizesForColor(color)
    if (availableSizesForColor.length === 1) {
      setSelectedSize(availableSizesForColor[0])
    } else {
      // Reset size if multiple options
      setSelectedSize('')
    }
  }, [allImages, product.variant_attributes, goToImage])

  // ✨ Handle size selection
  const handleSizeSelect = useCallback((size: string) => {
    setSelectedSize(size)
  }, [])

  // ✨ Get available sizes for a specific color
  const getAvailableSizesForColor = useCallback((color: string): string[] => {
    const sizes = new Set<string>()
    
    // Check parent product
    if (product.variant_attributes?.color === color && product.variant_attributes?.size) {
      sizes.add(product.variant_attributes.size)
    }
    
    // Check variants
    variants.forEach(variant => {
      if (variant.variant_attributes?.color === color && variant.variant_attributes?.size) {
        sizes.add(variant.variant_attributes.size)
      }
    })
    
    return Array.from(sizes)
  }, [product.variant_attributes, variants])

  const handleProductClick = () => {
    navigate(`/producto/${product.slug}`)
  }

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    
    // ✨ Validate variant selection for products with variants
    const hasVariants = variantOptions.colors.length > 0 || variantOptions.sizes.length > 0
    if (hasVariants && !selectedColor && !selectedSize && !autoSelectedVariant) {
      // Show error message and don't add to cart
      const missingSelections = []
      if (variantOptions.colors.length > 0 && !selectedColor) missingSelections.push('color')
      if (variantOptions.sizes.length > 0 && !selectedSize) missingSelections.push('talla')
      
      toast.error(`Por favor selecciona: ${missingSelections.join(' y ')}`)
      return
    }
    
    const currentVariant = getCurrentVariant()
    onAddToCart(product, currentVariant || autoSelectedVariant || undefined)
  }

  const handleViewDetailsClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigate(`/producto/${product.slug}`)
  }

  // Get available colors and sizes for quick selector
  const variantOptions = useMemo(() => {
    const colors = new Set<string>()
    const allSizes = new Set<string>()
    
    // Add parent attributes
    if (product.variant_attributes?.color) colors.add(product.variant_attributes.color)
    if (product.variant_attributes?.size) allSizes.add(product.variant_attributes.size)
    
    // Add variant attributes
    variants.forEach(variant => {
      if (variant.variant_attributes?.color) colors.add(variant.variant_attributes.color)
      if (variant.variant_attributes?.size) allSizes.add(variant.variant_attributes.size)
    })
    
    // Get sizes available for selected color (or all sizes if no color selected)
    const availableSizes = selectedColor ? getAvailableSizesForColor(selectedColor) : Array.from(allSizes)
    
    return {
      colors: Array.from(colors),
      sizes: availableSizes
    }
  }, [variants, product.variant_attributes, selectedColor, getAvailableSizesForColor])

  // ✨ Get the currently selected/displayed variant or product
  const getCurrentVariant = useCallback(() => {
    if (!selectedColor && !selectedSize) return null
    
    // Check if parent matches selection
    const parentMatches = 
      (!selectedColor || product.variant_attributes?.color === selectedColor) &&
      (!selectedSize || product.variant_attributes?.size === selectedSize)
    
    if (parentMatches) return productForGallery
    
    // Find matching variant
    return variants.find(variant => {
      const colorMatch = !selectedColor || variant.variant_attributes?.color === selectedColor
      const sizeMatch = !selectedSize || variant.variant_attributes?.size === selectedSize
      return colorMatch && sizeMatch
    }) || null
  }, [selectedColor, selectedSize, product.variant_attributes, productForGallery, variants])

  // Get current product to display (selected variant or auto-selected variant or parent)
  const displayProduct = getCurrentVariant() || autoSelectedVariant || productForGallery

  return (
    <div 
      className="bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Product Image with Enhanced Gallery */}
      <div className="relative cursor-pointer" onClick={handleProductClick}>
        <LazyImage
          src={currentImage?.url || product.images?.[0]?.url || '/placeholder-product.jpg'}
          alt={currentImage?.alt_text || product.images?.[0]?.alt_text || product.name}
          className="w-full h-full"
          responsive="catalogGrid"
          aspectRatio="square"
        />
        
        {/* ✨ Always-visible image navigation for multiple images */}
        {allImages.length > 1 && (
          <>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                prevImage(); 
              }}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full shadow-lg transition-all z-20"
              title={`Imagen anterior (${currentImageIndex + 1}/${allImages.length})`}
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                nextImage(); 
              }}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full shadow-lg transition-all z-20"
              title={`Imagen siguiente (${currentImageIndex + 1}/${allImages.length})`}
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
            
            {/* Image indicator - always visible and more prominent */}
            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 z-20">
              <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg">
                {currentImageIndex + 1}/{allImages.length}
              </div>
            </div>
          </>
        )}

        {/* Debug indicator when there's only one image */}
        {allImages.length <= 1 && (
          <div className="absolute top-2 left-2 z-20">
            <div className="bg-gray-600 text-white px-2 py-1 rounded text-xs">
              {allImages.length === 0 ? 'Sin imágenes' : '1 imagen'}
            </div>
          </div>
        )}

        {/* Enhanced hover overlay - only show action buttons without dark background */}
        {isHovered && (
          <>
            {/* Quick Actions */}
            <div className="absolute top-2 right-2 flex flex-col gap-1 z-30">
              <button 
                onClick={handleViewDetailsClick}
                className="bg-white p-2 rounded-full hover:bg-blue-600 hover:text-white transition-colors shadow-lg"
                title="Ver detalles"
              >
                <EyeIcon className="h-4 w-4" />
              </button>
              <button 
                className="bg-white p-2 rounded-full hover:bg-red-500 hover:text-white transition-colors shadow-lg" 
                title="Agregar a favoritos"
              >
                <HeartIcon className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {product.is_new && (
            <span className="bg-blue-600 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Nuevo
            </span>
          )}
          {product.sale_price_cents && (
            <span className="bg-red-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Oferta
            </span>
          )}
          {product.stock_quantity && product.stock_quantity <= 5 && (
            <span className="bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Últimas
            </span>
          )}
          {currentImage?.source_type === 'variant' && (
            <span className="bg-purple-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
              Variante
            </span>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <div className="text-sm text-gray-500 mb-1">{product.brand_name}</div>
        <h3 
          className="font-semibold text-gray-900 mb-2 line-clamp-2 cursor-pointer hover:text-blue-600" 
          onClick={handleProductClick}
        >
          {displayProduct?.commercial_name || displayProduct?.name || product.name}
        </h3>
        
        {/* Current selection info */}
        {(selectedColor || selectedSize) && (
          <div className="mb-2">
            <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full inline-block">
              {selectedColor && `${selectedColor}`}
              {selectedColor && selectedSize && ' • '}
              {selectedSize && `${selectedSize}`}
            </div>
          </div>
        )}
        
        {/* Category and Stock */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
            {product.category_name}
          </span>
          {(displayProduct?.stock_quantity || product.stock_quantity) && (displayProduct?.stock_quantity || product.stock_quantity)! > 0 && (
            <span className="text-xs text-green-600">
              {displayProduct?.stock_quantity || product.stock_quantity} disponibles
            </span>
          )}
        </div>

        {/* Price */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg font-bold text-gray-900">
            {formatPrice((displayProduct?.sale_price_cents || displayProduct?.price_cents || product.sale_price_cents || product.price_cents))}
          </span>
          {(displayProduct?.sale_price_cents || product.sale_price_cents) && (
            <span className="text-sm text-gray-500 line-through">
              {formatPrice(displayProduct?.price_cents || product.price_cents)}
            </span>
          )}
        </div>

        {/* ✨ Interactive variant selectors on hover */}
        {isHovered && (variantOptions.colors.length > 0 || variantOptions.sizes.length > 0) && (
          <div className="mb-3 border-t pt-3 space-y-2">
            {/* Color Selector */}
            {variantOptions.colors.length > 0 && (
              <div>
                <div className="text-xs text-gray-600 mb-1">Color:</div>
                <div className="flex flex-wrap gap-1">
                  {variantOptions.colors.map((color) => (
                    <button
                      key={color}
                      onClick={(e) => { e.stopPropagation(); handleColorSelect(color); }}
                      className={`px-2 py-1 rounded text-xs border transition-all flex items-center gap-1 ${
                        selectedColor === color
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                      }`}
                      title={color}
                    >
                      {/* Color circle */}
                      <div 
                        className="w-3 h-3 rounded-full border border-gray-300 flex-shrink-0"
                        style={{ 
                          backgroundColor: getColorHex(color),
                          borderColor: getColorHex(color) === '#FFFFFF' ? '#D1D5DB' : getColorHex(color)
                        }}
                      ></div>
                      <span>{color}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {/* Size Selector */}
            {variantOptions.sizes.length > 0 && (
              <div>
                <div className="text-xs text-gray-600 mb-1">
                  Talla{selectedColor ? ` (${selectedColor})` : ''}:
                </div>
                <div className="flex flex-wrap gap-1">
                  {variantOptions.sizes.map((size) => (
                    <button
                      key={size}
                      onClick={(e) => { e.stopPropagation(); handleSizeSelect(size); }}
                      className={`px-2 py-1 rounded text-xs border transition-all ${
                        selectedSize === size
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                      }`}
                      title={size}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button 
            onClick={handleAddToCartClick}
            disabled={cartLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 px-4 rounded-md font-medium transition-colors flex items-center justify-center gap-2 text-sm"
          >
            {cartLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Agregando...
              </>
            ) : (
              <>
                <ShoppingCartIcon className="h-4 w-4" />
                {(getCurrentVariant() || autoSelectedVariant) ? 'Agregar Variante' : 'Agregar al Carrito'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
})

EnhancedCatalogCard.displayName = 'EnhancedCatalogCard'