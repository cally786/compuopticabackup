import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { useProductCache } from '../hooks/useProductCache'
import LazyImage from '../components/ui/LazyImage'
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
  const { id } = useParams()
  const navigate = useNavigate()
  
  // ✅ ULTRATHINK: Optimized product loading with cache
  const { product, loading, error } = useProductCache(id)
  
  // UI state
  const [selectedImage, setSelectedImage] = useState(0)
  const [selectedFrameColor, setSelectedFrameColor] = useState('')
  const [selectedLens, setSelectedLens] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [isFavorite, setIsFavorite] = useState(false)

  // ✅ ULTRATHINK: Initialize UI state when product loads
  useEffect(() => {
    if (product) {
      // Initialize UI state with product data
      if (product.product_images && product.product_images.length > 0) {
        setSelectedImage(0)
      }
      
      // Set default selections (if available in specifications or database)
      setSelectedFrameColor('')
      setSelectedLens('')
      setIsFavorite(false) // TODO: Load from user favorites
    }
  }, [product])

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

  // ✅ ULTRATHINK: Memoized navigation functions
  const nextImage = useCallback(() => {
    if (!product?.product_images?.length) return
    setSelectedImage((prev) => (prev + 1) % product.product_images.length)
  }, [product?.product_images?.length])

  const prevImage = useCallback(() => {
    if (!product?.product_images?.length) return
    setSelectedImage((prev) => (prev - 1 + product.product_images.length) % product.product_images.length)
  }, [product?.product_images?.length])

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
            {/* Main Image - Optimized with LazyImage */}
            <div className="relative aspect-square bg-white rounded-lg overflow-hidden shadow-sm">
              {product.product_images && product.product_images.length > 0 ? (
                <>
                  <LazyImage
                    src={product.product_images[selectedImage]?.url || '/api/placeholder/600/600'}
                    alt={product.product_images[selectedImage]?.alt_text || product.display_name || product.name}
                    className="w-full h-full"
                    placeholder="/api/placeholder/600/600"
                    responsive="productMain"
                    aspectRatio="square"
                  />
                  
                  {/* Navigation Arrows - only show if multiple images */}
                  {product.product_images.length > 1 && (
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
                          {selectedImage + 1} / {product.product_images.length}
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

            {/* Thumbnail Images */}
            {product.product_images && product.product_images.length > 1 && (
              <div className="flex gap-2">
                {product.product_images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage === index 
                      ? 'border-blue-600 ring-2 ring-blue-200' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <LazyImage
                    src={image.url || '/api/placeholder/100/100'}
                    alt={image.alt_text || `${product.display_name || product.name} ${index + 1}`}
                    className="w-full h-full"
                    placeholder="/api/placeholder/100/100"
                    responsive="productThumbnail"
                    aspectRatio="square"
                  />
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
                {product.sale_price_cents ? (
                  <>
                    <span className="text-3xl font-bold text-green-600">
                      {formatPrice(product.sale_price_cents / 100)}
                    </span>
                    <span className="text-lg text-gray-500 line-through">
                      {formatPrice(product.price_cents / 100)}
                    </span>
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm font-semibold">
                      {Math.round(((product.price_cents - product.sale_price_cents) / product.price_cents) * 100)}% OFF
                    </span>
                  </>
                ) : (
                  <span className="text-3xl font-bold text-gray-900">
                    {formatPrice(product.price_cents / 100)}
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
                {product.track_inventory ? (
                  product.stock_quantity && product.stock_quantity > 0 ? (
                    <>
                      <div className="flex items-center text-green-600">
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                        <span className="font-medium">En stock</span>
                      </div>
                      <span className="text-gray-600">
                        ({product.stock_quantity} unidades disponibles)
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
                    onClick={() => setQuantity(Math.min(product.stock_quantity || 999, quantity + 1))}
                    className="px-3 py-2 hover:bg-gray-100 transition-colors"
                    disabled={!product.track_inventory || (product.stock_quantity && product.stock_quantity <= 0)}
                  >
                    +
                  </button>
                </div>
                {product.track_inventory && product.stock_quantity && (
                  <span className="text-sm text-gray-600">
                    {product.stock_quantity} disponibles
                  </span>
                )}
              </div>

              <div className="flex gap-4">
                <button 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 px-6 rounded-lg font-semibold transition-colors"
                  disabled={product.track_inventory && product.stock_quantity === 0}
                  onClick={() => {
                    // TODO: Implement add to cart functionality
                    toast.success(`${quantity} x ${product.display_name || product.name} agregado al carrito`)
                  }}
                >
                  {product.track_inventory && product.stock_quantity === 0 ? 'Agotado' : 'Agregar al Carrito'}
                </button>
                <button 
                  className="bg-gray-100 hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed text-gray-700 py-3 px-6 rounded-lg font-semibold transition-colors"
                  disabled={product.track_inventory && product.stock_quantity === 0}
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

        {/* TODO ULTRATHINK: Aquí deberían ir las opciones de variantes (colores, tallas, etc) */}
        <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">
            🎨 Opciones de Variantes
          </h3>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
            <div className="text-purple-600 mb-2">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v1m0 0h10a2 2 0 012 2v2a1 1 0 11-2 0V8a2 2 0 00-2-2H9m12 0v8a2 2 0 11-2 0v-6H9m0 0v10a2 2 0 11-2 0V9a2 2 0 012-2h2m-6 9a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012 2v2a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h2z" />
              </svg>
            </div>
            <p className="text-purple-800 font-medium mb-1">Aquí deberían ir las opciones de variantes</p>
            <p className="text-purple-600 text-sm">
              Selector de colores, tallas, tipos de lente, etc.<br/>
              Desde tablas <code>variant_options</code> y <code>product_variants</code>
            </p>
          </div>
        </div>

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