import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { useProductCache } from '../hooks/useProductCache'
import { useProductImageGallery } from '../hooks/useProductImageGallery'
import { productVariantService } from '../services/ProductVariantService'
import LazyImage from '../components/ui/LazyImage'
import type { ProductWithRelations } from '../services/supabase'
import {
  HeartIcon,
  ShareIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  StarIcon,
  ShieldCheckIcon,
  TruckIcon,
  CameraIcon
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'

// ✅ ULTRATHINK: Real product loading from database - no more mock data!

const ProductDetailPage: React.FC = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  
  // ✅ ULTRATHINK: Optimized product loading with cache using slug
  const { product, loading, error } = useProductCache(slug, 'slug')
  
  // UI state
  const [selectedFrameColor, setSelectedFrameColor] = useState('')
  const [selectedLens, setSelectedLens] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [isFavorite, setIsFavorite] = useState(false)

  // Variants state
  const [variants, setVariants] = useState<ProductWithRelations[]>([])
  const [selectedVariant, setSelectedVariant] = useState<ProductWithRelations | null>(null)
  const [selectedColor, setSelectedColor] = useState<string>('')
  const [selectedSize, setSelectedSize] = useState<string>('')
  const [loadingVariants, setLoadingVariants] = useState(false)

  // ✨ NEW: Combined image gallery hook
  const {
    allImages,
    currentImageIndex,
    currentImage,
    autoSelectedVariant,
    nextImage,
    prevImage,
    goToImage,
    isLoading: imagesLoading
  } = useProductImageGallery(product)

  // Load variants if product is parent type
  const loadVariants = useCallback(async () => {
    if (!product || product.variant_type !== 'parent') return
    
    setLoadingVariants(true)
    try {
      const result = await productVariantService.getVariantsByParent(product.id)
      if (!result.error && result.data) {
        setVariants(result.data)
        // Show parent product by default with its attributes selected
        setSelectedVariant(null)
        setSelectedColor(product.variant_attributes?.color || '')
        setSelectedSize(product.variant_attributes?.size || '')
      }
    } catch (error) {
      console.error('Error loading variants:', error)
    } finally {
      setLoadingVariants(false)
    }
  }, [product])

  // ✅ ULTRATHINK: Initialize UI state when product loads
  useEffect(() => {
    if (product) {
      // Set default selections (if available in specifications or database)
      setSelectedFrameColor('')
      setSelectedLens('')
      setIsFavorite(false) // TODO: Load from user favorites
      
      // Load variants if this is a parent product
      loadVariants()
    }
  }, [product, loadVariants])

  // ✨ NEW: Auto-sync variant selection based on image gallery
  useEffect(() => {
    if (autoSelectedVariant) {
      setSelectedVariant(autoSelectedVariant)
      // Update color/size based on auto-selected variant
      if (autoSelectedVariant.variant_attributes) {
        setSelectedColor(autoSelectedVariant.variant_attributes.color || '')
        setSelectedSize(autoSelectedVariant.variant_attributes.size || '')
      }
    } else if (product && currentImage?.source_type === 'parent') {
      // Showing parent product
      setSelectedVariant(null)
      if (product.variant_attributes) {
        setSelectedColor(product.variant_attributes.color || '')
        setSelectedSize(product.variant_attributes.size || '')
      }
    }
  }, [autoSelectedVariant, currentImage, product])

  // Handle variant selection based on color and size
  const handleVariantChange = useCallback((newColor?: string, newSize?: string) => {
    console.log('🔄 Handling variant change:', { newColor, newSize, currentColor: selectedColor, currentSize: selectedSize })
    
    const colorToUse = newColor !== undefined ? newColor : selectedColor
    const sizeToUse = newSize !== undefined ? newSize : selectedSize
    
    // First check if parent product matches the selection
    const parentColor = product?.variant_attributes?.color || ''
    const parentSize = product?.variant_attributes?.size || ''
    
    console.log('👨‍👩‍👧‍👦 Parent attributes:', { parentColor, parentSize })
    console.log('🎯 Selection to match:', { colorToUse, sizeToUse })
    
    const parentColorMatch = !colorToUse || parentColor === colorToUse
    const parentSizeMatch = !sizeToUse || parentSize === sizeToUse
    
    console.log('🔍 Parent matching:', { parentColorMatch, parentSizeMatch })
    
    if (parentColorMatch && parentSizeMatch) {
      // Selection matches parent, show parent product
      console.log('✅ Showing parent product')
      setSelectedVariant(null)
      setSelectedImage(0)
      // Update selected values to show what's selected
      if (newColor !== undefined) setSelectedColor(newColor)
      if (newSize !== undefined) setSelectedSize(newSize)
      return
    }
    
    // Find matching variant
    const matchingVariant = variants.find(variant => {
      const variantColor = variant.variant_attributes?.color || ''
      const variantSize = variant.variant_attributes?.size || ''
      
      const colorMatch = !colorToUse || variantColor === colorToUse
      const sizeMatch = !sizeToUse || variantSize === sizeToUse
      
      console.log('🔍 Checking variant:', { 
        variantName: variant.name, 
        variantColor, 
        variantSize, 
        colorMatch, 
        sizeMatch 
      })
      
      return colorMatch && sizeMatch
    })
    
    if (matchingVariant) {
      console.log('✅ Found matching variant:', matchingVariant.name)
      setSelectedVariant(matchingVariant)
      // Reset image selection when variant changes
      setSelectedImage(0)
    } else {
      console.log('❌ No matching variant found, staying with parent')
      // No matching variant found, stay with parent
      setSelectedVariant(null)
    }
    
    // Update selected values
    if (newColor !== undefined) setSelectedColor(newColor)
    if (newSize !== undefined) setSelectedSize(newSize)
  }, [variants, selectedColor, selectedSize, product])

  // Get available colors and sizes from variants + parent
  const variantOptions = useMemo(() => {
    if (!product) return { colors: [], sizes: [] }
    
    const colors = new Set<string>()
    const sizes = new Set<string>()
    
    // Debug log
    console.log('🎨 Building variant options:', {
      productName: product.display_name || product.name,
      parentAttributes: product.variant_attributes,
      variantCount: variants.length,
      variants: variants.map(v => ({ name: v.name, attributes: v.variant_attributes }))
    })
    
    // Add parent product attributes as the main option
    if (product.variant_attributes?.color) {
      colors.add(product.variant_attributes.color)
      console.log('➕ Added parent color:', product.variant_attributes.color)
    }
    if (product.variant_attributes?.size) {
      sizes.add(product.variant_attributes.size)
      console.log('➕ Added parent size:', product.variant_attributes.size)
    }
    
    // Add variant attributes
    variants.forEach(variant => {
      if (variant.variant_attributes?.color) {
        colors.add(variant.variant_attributes.color)
        console.log('➕ Added variant color:', variant.variant_attributes.color)
      }
      if (variant.variant_attributes?.size) {
        sizes.add(variant.variant_attributes.size)
        console.log('➕ Added variant size:', variant.variant_attributes.size)
      }
    })
    
    const result = {
      colors: Array.from(colors),
      sizes: Array.from(sizes)
    }
    
    console.log('🎯 Final variant options:', result)
    return result
  }, [product, variants])

  // Get the current product to display (variant or parent)
  const displayProduct = selectedVariant || product

  // Show toast for errors
  useEffect(() => {
    if (error) {
      toast.error(error)
    }
  }, [error])

  // Handle product not found - redirect to catalog
  useEffect(() => {
    if (!loading && error) {
      const timer = setTimeout(() => {
        navigate('/catalog')
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [loading, error, navigate])

  // ✅ ULTRATHINK: Memoized price formatter for performance
  const formatPrice = useMemo(() => {
    const formatter = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    })
    return (price: number) => formatter.format(price)
  }, [])

  // ✅ ULTRATHINK: Navigation functions now come from useProductImageGallery hook

  // ✅ ULTRATHINK: Loading and Error states
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando producto...</p>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {error || 'Producto no encontrado'}
          </h2>
          <p className="text-gray-600 mb-4">
            Serás redirigido al catálogo en unos segundos...
          </p>
          <button 
            onClick={() => navigate('/catalog')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium transition-colors"
          >
            Volver al Catálogo
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            {/* ✨ NEW: Combined Image Gallery - Shows ALL images from parent + variants */}
            <div className="relative aspect-square bg-white rounded-lg overflow-hidden shadow-sm">
              {currentImage ? (
                <>
                  <LazyImage
                    src={currentImage.url || '/api/placeholder/600/600'}
                    alt={currentImage.alt_text}
                    className="w-full h-full"
                    placeholder="/api/placeholder/600/600"
                    responsive="productMain"
                    aspectRatio="square"
                  />
                  
                  {/* Source indicator */}
                  <div className="absolute top-4 right-4">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                      currentImage.source_type === 'parent' 
                        ? 'bg-gray-900 bg-opacity-70 text-white' 
                        : 'bg-blue-600 bg-opacity-90 text-white'
                    }`}>
                      {currentImage.source_type === 'parent' ? 'Principal' : 'Variante'}
                    </div>
                  </div>
                  
                  {/* Navigation Arrows - only show if multiple images */}
                  {allImages.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 hover:bg-opacity-100 p-2 rounded-full shadow-md transition-all"
                      >
                        <ChevronLeftIcon className="h-5 w-5 text-gray-700" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 hover:bg-opacity-100 p-2 rounded-full shadow-md transition-all"
                      >
                        <ChevronRightIcon className="h-5 w-5 text-gray-700" />
                      </button>

                      {/* Image Counter */}
                      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                        <div className="bg-black bg-opacity-60 text-white px-3 py-1 rounded-full text-sm">
                          {currentImageIndex + 1} / {allImages.length}
                        </div>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                  <CameraIcon className="h-16 w-16 text-gray-400" />
                </div>
              )}
            </div>

            {/* ✨ NEW: All Thumbnail Images - Parent + Variants */}
            {allImages.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {allImages.map((image, index) => (
                  <button
                    key={image.id}
                    onClick={() => goToImage(index)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all relative ${
                      currentImageIndex === index 
                        ? 'border-blue-600 ring-2 ring-blue-200' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <LazyImage
                      src={image.url || '/api/placeholder/100/100'}
                      alt={image.alt_text}
                      className="w-full h-full"
                      placeholder="/api/placeholder/100/100"
                      responsive="productThumbnail"
                      aspectRatio="square"
                    />
                    {/* Source indicator on thumbnail */}
                    <div className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
                      image.source_type === 'parent' ? 'bg-gray-600' : 'bg-blue-600'
                    }`}></div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Information */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-500">{product.brand?.name || 'Sin marca'}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setIsFavorite(!isFavorite)}
                    className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    {isFavorite ? (
                      <HeartSolidIcon className="h-6 w-6 text-red-500" />
                    ) : (
                      <HeartIcon className="h-6 w-6 text-gray-400" />
                    )}
                  </button>
                  <button className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                    <ShareIcon className="h-6 w-6 text-gray-400" />
                  </button>
                </div>
              </div>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {product.display_name || product.name}
              </h1>

              {/* Rating - TODO: Implement real rating system */}
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon
                      key={i}
                      className={`h-5 w-5 ${
                        i < 4 // Default 4 stars for now
                          ? 'text-yellow-400 fill-current' 
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600">
                  4.0 (0 reseñas)
                </span>
                {product.is_new && (
                  <span className="bg-blue-600 text-white px-2 py-1 rounded-full text-xs font-semibold">
                    Nuevo
                  </span>
                )}
              </div>

              {/* Price */}
              <div className="flex items-center gap-3 mb-6">
                {displayProduct?.sale_price_cents ? (
                  <>
                    <span className="text-3xl font-bold text-green-600">
                      {formatPrice(displayProduct.sale_price_cents / 100)}
                    </span>
                    <span className="text-lg text-gray-500 line-through">
                      {formatPrice(displayProduct.price_cents / 100)}
                    </span>
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm font-semibold">
                      {Math.round(((displayProduct.price_cents - displayProduct.sale_price_cents) / displayProduct.price_cents) * 100)}% OFF
                    </span>
                  </>
                ) : (
                  <span className="text-3xl font-bold text-gray-900">
                    {formatPrice((displayProduct?.price_cents || 0) / 100)}
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Descripción
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Product Specifications */}
            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Especificaciones
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(product.specifications).map(([key, value]) => (
                    <div key={key} className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600 capitalize">{key.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-gray-900">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stock Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Disponibilidad
              </h3>
              <div className="flex items-center gap-3">
                {displayProduct?.track_inventory ? (
                  displayProduct.stock_quantity && displayProduct.stock_quantity > 0 ? (
                    <>
                      <div className="flex items-center text-green-600">
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                        <span className="font-medium">En stock</span>
                      </div>
                      <span className="text-gray-600">
                        ({displayProduct.stock_quantity} unidades disponibles)
                      </span>
                    </>
                  ) : (
                    <div className="flex items-center text-red-600">
                      <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                      <span className="font-medium">Agotado</span>
                    </div>
                  )
                ) : (
                  <div className="flex items-center text-blue-600">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                    <span className="font-medium">Disponible por encargo</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quantity and Add to Cart */}
            <div className="space-y-4 pt-6 border-t border-gray-200">
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-gray-700">
                  Cantidad:
                </label>
                <div className="flex items-center border border-gray-300 rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-2 hover:bg-gray-100 transition-colors"
                  >
                    -
                  </button>
                  <span className="px-4 py-2 border-l border-r border-gray-300">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(displayProduct?.stock_quantity || 999, quantity + 1))}
                    className="px-3 py-2 hover:bg-gray-100 transition-colors"
                    disabled={!displayProduct?.track_inventory || (displayProduct?.stock_quantity && displayProduct.stock_quantity <= 0)}
                  >
                    +
                  </button>
                </div>
                {displayProduct?.track_inventory && displayProduct.stock_quantity && (
                  <span className="text-sm text-gray-600">
                    {displayProduct.stock_quantity} disponibles
                  </span>
                )}
              </div>

              <div className="flex gap-4">
                <button 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 px-6 rounded-lg font-semibold transition-colors"
                  disabled={displayProduct?.track_inventory && displayProduct.stock_quantity === 0}
                  onClick={() => {
                    // TODO: Implement add to cart functionality
                    const productName = displayProduct?.display_name || displayProduct?.name || 'Producto'
                    toast.success(`${quantity} x ${productName} agregado al carrito`)
                  }}
                >
                  {displayProduct?.track_inventory && displayProduct.stock_quantity === 0 ? 'Agotado' : 'Agregar al Carrito'}
                </button>
                <button 
                  className="bg-gray-100 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed text-gray-700 py-3 px-6 rounded-lg font-semibold transition-colors"
                  disabled={displayProduct?.track_inventory && displayProduct.stock_quantity === 0}
                  onClick={() => {
                    // TODO: Implement buy now functionality
                    toast.success('Redirigiendo a checkout...')
                  }}
                >
                  Comprar Ahora
                </button>
              </div>
            </div>

            {/* Category and Brand Info */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Información del Producto
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span>Marca: {product.brand?.name || 'Sin especificar'}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span>Categoría: {product.category?.name || 'Sin especificar'}</span>
                </div>
                {product.is_new && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    <span>Producto Nuevo</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span>Protección UV 100%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span>Incluye estuche y paño de limpieza</span>
                </div>
              </div>
            </div>

            {/* Guarantees */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-3">
                <ShieldCheckIcon className="h-5 w-5 text-green-600" />
                <span className="text-sm text-gray-700">Garantía de 2 años</span>
              </div>
              <div className="flex items-center gap-3">
                <TruckIcon className="h-5 w-5 text-blue-600" />
                <span className="text-sm text-gray-700">Envío gratis en compras {'>'} $200.000</span>
              </div>
              <div className="flex items-center gap-3">
                <CameraIcon className="h-5 w-5 text-purple-600" />
                <span className="text-sm text-gray-700">Devoluciones hasta 30 días</span>
              </div>
            </div>
          </div>
        </div>

        {/* TODO ULTRATHINK: Aquí deberían ir las características técnicas detalladas */}
        <div className="mt-12 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">
            📋 Características Técnicas
          </h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
            <div className="text-blue-600 mb-2">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-blue-800 font-medium mb-1">Aquí deberían ir las características técnicas</p>
            <p className="text-blue-600 text-sm">
              Sistema de características avanzadas desde tabla <code>product_features</code><br/>
              Dimensiones, materiales, protección UV, etc.
            </p>
          </div>
        </div>

        {/* Variant Selection - Only show for parent products with variants */}
        {product.variant_type === 'parent' && variants.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">
              Opciones de Variantes
            </h3>
            
            <div className="space-y-6">
              {/* Color Selection */}
              {variantOptions.colors.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Color
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {variantOptions.colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => handleVariantChange(color, undefined)}
                        className={`px-4 py-2 rounded-lg border-2 transition-all font-medium ${
                          selectedColor === color
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Selection */}
              {variantOptions.sizes.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Talla
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {variantOptions.sizes.map((size) => (
                      <button
                        key={size}
                        onClick={() => handleVariantChange(undefined, size)}
                        className={`px-4 py-2 rounded-lg border-2 transition-all font-medium ${
                          selectedSize === size
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Product Info */}
              {(selectedVariant || (selectedColor || selectedSize)) && (
                <div className={`${selectedVariant ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-2 h-2 rounded-full ${selectedVariant ? 'bg-blue-600' : 'bg-gray-600'}`}></div>
                    <span className={`text-sm font-medium ${selectedVariant ? 'text-blue-800' : 'text-gray-800'}`}>
                      {selectedVariant ? 'Variante Seleccionada' : 'Producto Principal'}
                    </span>
                  </div>
                  <div className={`text-sm ${selectedVariant ? 'text-blue-700' : 'text-gray-700'}`}>
                    {selectedVariant ? (selectedVariant.commercial_name || selectedVariant.display_name || selectedVariant.name) : (product.commercial_name || product.display_name || product.name)}
                    {selectedColor && ` • Color: ${selectedColor}`}
                    {selectedSize && ` • Talla: ${selectedSize}`}
                  </div>
                  {displayProduct?.stock_quantity !== undefined && (
                    <div className={`text-sm mt-1 ${selectedVariant ? 'text-blue-600' : 'text-gray-600'}`}>
                      {displayProduct.track_inventory 
                        ? `Stock: ${displayProduct.stock_quantity} unidades`
                        : 'Disponible por encargo'
                      }
                    </div>
                  )}
                </div>
              )}

              {/* Loading indicator while variants load */}
              {loadingVariants && (
                <div className="flex items-center gap-2 text-gray-600">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="text-sm">Cargando variantes...</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TODO ULTRATHINK: Aquí debería ir el sistema de reviews y ratings */}
        <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">
            ⭐ Reseñas y Calificaciones
          </h3>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
            <div className="text-yellow-600 mb-2">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <p className="text-yellow-800 font-medium mb-1">Aquí debería ir el sistema de reviews</p>
            <p className="text-yellow-600 text-sm">
              Reviews de usuarios, calificaciones, imágenes de reviews<br/>
              Desde tabla <code>product_reviews</code> con sistema de moderación
            </p>
          </div>
        </div>

        {/* TODO ULTRATHINK: Aquí deberían ir los productos relacionados/recomendados */}
        <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">
            💡 Productos Relacionados
          </h3>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
            <div className="text-green-600 mb-2">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <p className="text-green-800 font-medium mb-1">Aquí deberían ir productos relacionados</p>
            <p className="text-green-600 text-sm">
              Algoritmo de recomendación basado en:<br/>
              Categoría, marca, precio similar, compras frecuentes
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}

export default ProductDetailPage