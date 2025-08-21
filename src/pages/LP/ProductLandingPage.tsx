import React, { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useProductStore } from '../../stores/productStore'
import { useCartStore } from '../../stores/cartStore'
import { useProductMediaGallery } from '../../hooks/useProductMediaGallery'
import { ProductMediaGallery } from '../../components/features/ProductMediaGallery'
import type { ProductWithRelations } from '../../services'
import { LP_OVERRIDES, type ColorOption } from './lpConfig'

const PriceBlock: React.FC<{ product: ProductWithRelations | null; overrides?: any }> = ({ product, overrides }) => {
  if (!product) return null
  
  const originalPrice = product.price_cents
  const productWithPrices = product as any
  
  // Priority: Landing Page Price > Sale Price > Regular Price
  let finalPrice = productWithPrices.landing_page_price_cents || product.sale_price_cents || product.price_cents
  let hasDiscount = false
  let discountPercent = 0
  let specialOfferText = ''
  
  // Calculate discount based on available prices
  if (productWithPrices.landing_page_price_cents && productWithPrices.landing_page_price_cents < originalPrice) {
    // Landing page price exists and is lower than regular price
    hasDiscount = true
    discountPercent = Math.round(((originalPrice - productWithPrices.landing_page_price_cents) / originalPrice) * 100)
    
    // Check if it's a special offer from DB
    if (productWithPrices.offer_type === 'special' && productWithPrices.special_offer_text) {
      specialOfferText = productWithPrices.special_offer_text
    } else {
      specialOfferText = `Ahorra ${discountPercent}%`
    }
  } else if (product.sale_price_cents && product.sale_price_cents < originalPrice) {
    // Regular sale price exists and is lower than regular price
    hasDiscount = true
    discountPercent = Math.round(((originalPrice - product.sale_price_cents) / originalPrice) * 100)
    
    // Check if it's a special offer from DB
    if (productWithPrices.offer_type === 'special' && productWithPrices.special_offer_text) {
      specialOfferText = productWithPrices.special_offer_text
    } else {
      specialOfferText = `Ahorra ${discountPercent}%`
    }
  } else if (overrides?.discountPercent && productWithPrices.offer_type !== 'special') {
    // Apply LP override discount only for normal offers when no other discounts exist
    finalPrice = Math.round(originalPrice * (1 - overrides.discountPercent / 100))
    hasDiscount = true
    discountPercent = overrides.discountPercent
    specialOfferText = `Ahorra ${discountPercent}%`
  }
  
  const format = (cents: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(cents / 100)
  
  const deliveryEstimate = useMemo(() => {
    const d = new Date()
    const eta = new Date(d.getTime() + 2 * 24 * 60 * 60 * 1000)
    return eta.toLocaleDateString("es-CO", { day: "2-digit", month: "short" })
  }, [])

  return (
    <div className="space-y-1">
      <div className="flex items-end gap-3">
        <span className="text-3xl font-bold text-gray-900">{format(finalPrice)}</span>
        {hasDiscount && (
          <>
            <span className="text-gray-400 line-through text-lg">{format(originalPrice)}</span>
            {specialOfferText && (
              <span className="text-emerald-700 bg-emerald-50 text-sm px-2 py-0.5 rounded">{specialOfferText}</span>
            )}
          </>
        )}
      </div>
      <p className="text-sm text-gray-500">Impuestos incluidos • Entrega estimada {deliveryEstimate} en Bogotá</p>
    </div>
  )
}

const ColorSelector: React.FC<{ colors: ColorOption[]; selectedColor: ColorOption; onColorChange: (color: ColorOption) => void }> = ({ colors, selectedColor, onColorChange }) => (
  <div className="mt-5">
    <label className="text-sm font-medium mb-2 block">Color</label>
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <button
          key={c.id}
          onClick={() => c.available && onColorChange(c)}
          disabled={!c.available}
          aria-disabled={!c.available}
          className={`relative h-10 w-10 rounded-full border flex items-center justify-center transition ${
            selectedColor.id === c.id ? "ring-2 ring-primary-500 border-transparent" : "border-gray-300"
          } ${!c.available ? "opacity-40 cursor-not-allowed" : "hover:-translate-y-0.5"}`}
          aria-label={c.name}
          title={c.available ? c.name : `${c.name} (Agotado)`}
          style={{ backgroundColor: c.hex }}
        >
          {!c.available && (
            <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-gray-500">Agotado</span>
          )}
          {!c.available && <span className="absolute text-[10px] font-bold text-white">X</span>}
        </button>
      ))}
    </div>
    <p className="mt-6 text-xs text-gray-500">Color seleccionado: <span className="font-medium text-gray-700">{selectedColor.name}</span></p>
  </div>
)

const RatingDisplay: React.FC<{ rating: number; reviewCount: number }> = ({ rating, reviewCount }) => (
  <div className="mt-3 flex items-center gap-3 text-sm">
    <div className="flex items-center gap-1" aria-label={`${rating} de 5 estrellas`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} className="h-5 w-5 fill-yellow-400 stroke-yellow-400" viewBox="0 0 24 24"><path d="M12 .587l3.668 7.431 8.207 1.193-5.938 5.79 1.402 8.168L12 18.896 4.661 23.17l1.402-8.168L.125 9.211l8.207-1.193z"/></svg>
      ))}
    </div>
    <span className="text-gray-700 font-medium">{rating}</span>
    <span className="text-gray-500">({reviewCount} reseñas)</span>
    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Más vendido</span>
  </div>
)

const TrustBar: React.FC = () => (
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mt-6">
    <div className="bg-gray-50 rounded-lg p-3 text-center">🚚 Envío rápido</div>
    <div className="bg-gray-50 rounded-lg p-3 text-center">🔄 Cambios 30 días</div>
    <div className="bg-gray-50 rounded-lg p-3 text-center">🛡️ Garantía 12 meses</div>
    <div className="bg-gray-50 rounded-lg p-3 text-center">💳 Pagos seguros</div>
  </div>
)

const BulletList: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="space-y-2">
    {items.map((it, i) => (
      <li key={i} className="flex items-start gap-3">
        <span className="text-primary-600">✓</span>
        <span className="text-gray-700">{it}</span>
      </li>
    ))}
  </ul>
)

// Gallery component replaced by ProductMediaGallery

const StickyMobileCTA: React.FC<{ onClick: () => void; disabled?: boolean; priceLabel?: string }> = ({ onClick, disabled, priceLabel }) => (
  <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur border-t border-gray-200 p-3 md:hidden">
    <div className="max-w-3xl mx-auto flex items-center gap-3">
      {priceLabel && <span className="text-lg font-semibold text-gray-900">{priceLabel}</span>}
      <button onClick={onClick} disabled={disabled} className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white py-3 rounded-lg font-semibold">
        Comprar ahora
      </button>
    </div>
  </div>
)

// VideoGrid component - now uses ProductMediaGallery for video display
const VideoGrid: React.FC<{ 
  allMedia: Array<{ type: 'image' | 'video'; url: string; alt_text: string; duration_seconds?: number | null; trim_start_seconds?: number | null; trim_end_seconds?: number | null; [key: string]: any }>
}> = ({ allMedia }) => {
  const videos = allMedia.filter(item => item.type === 'video')
  if (!videos || videos.length === 0) return null
  
  return (
    <section className="py-8 border-t border-gray-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h3 className="text-xl font-semibold mb-4">Míralo en acción</h3>
        <div className="grid md:grid-cols-2 gap-6">
          {videos.slice(0, 2).map((video, i) => (
            <div key={i} className="rounded-xl overflow-hidden bg-black">
              <ProductMediaGallery
                images={[]}
                videos={[{
                  id: video.id || `video-${i}`,
                  url: video.url,
                  alt_text: video.alt_text,
                  display_order: 0,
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
                  original_height: video.original_height,
                  title: null,
                  caption: null,
                  product_id: video.source_product_id || '',
                  video_type: 'showcase',
                  width: null,
                  height: null,
                  file_size_bytes: null,
                  format: 'mp4',
                  storage_path: null,
                  mime_type: 'video/mp4',
                  color_group: null,
                  family_id: null,
                  sharing_strategy: 'unique',
                  is_catalog_video: false,
                  is_active: true,
                  created_at: '',
                  updated_at: ''
                }]}
                productName="Video del producto"
                className="w-full"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const ProductLandingPage: React.FC = () => {
  const { slug: token } = useParams() // Now this is the landing page token, not slug
  const navigate = useNavigate()
  const { currentProduct, isLoadingProduct, loadProductByLandingPageToken, clearError, error } = useProductStore()
  const { addItem, openCart, isLoading: addingToCart } = useCartStore()
  const [selectedColor, setSelectedColor] = useState<ColorOption | null>(null)
  const [qty, setQty] = useState(1)
  const [toast, setToast] = useState<string | null>(null)
  
  // Load media gallery (images + videos)
  const {
    allMedia,
    currentMediaIndex,
    currentMedia,
    autoSelectedVariant,
    nextMedia,
    prevMedia,
    goToMedia,
    isLoading: mediaLoading,
    error: mediaError
  } = useProductMediaGallery(currentProduct)

  useEffect(() => {
    clearError()
    if (token) {
      // Load product by landing page token instead of slug
      loadProductByLandingPageToken(token)
    }
  }, [token, loadProductByLandingPageToken, clearError])

  const overrides = useMemo(() => {
    // Use the product slug from the loaded product for overrides
    const productSlug = currentProduct?.slug
    return productSlug ? LP_OVERRIDES[productSlug] : undefined
  }, [currentProduct?.slug])
  
  // Get real product color and combine with additional colors for conversion
  const productColors = useMemo(() => {
    if (!currentProduct || !overrides?.additionalColors) return []
    
    // Extract real color from product variant_attributes
    const realColor = (currentProduct as any)?.variant_attributes?.color
    if (!realColor) return overrides.additionalColors
    
    // Convert real color to ColorOption format
    const colorMap: Record<string, { name: string; hex: string }> = {
      'azul_cielo': { name: 'Azul Cielo', hex: '#87CEEB' },
      'negro_mate': { name: 'Negro Mate', hex: '#111827' },
      'negro': { name: 'Negro', hex: '#111827' },
      'carey_miel': { name: 'Carey Miel', hex: '#7A5230' },
      'gris_humo': { name: 'Gris Humo', hex: '#6B7280' },
      'degradado_gris': { name: 'Degradado Gris', hex: '#6B7280' },
      'transparente': { name: 'Transparente', hex: '#d1d5db' },
      'oro_rosa': { name: 'Oro Rosa', hex: '#E8B4B8' },
      'dorado': { name: 'Dorado', hex: '#D4AF37' }
    }
    
    const realColorInfo = colorMap[realColor] || { name: realColor, hex: '#6B7280' }
    const realColorOption: ColorOption = {
      id: realColor,
      name: realColorInfo.name,
      hex: realColorInfo.hex,
      available: true
    }
    
    return [realColorOption, ...overrides.additionalColors]
  }, [currentProduct, overrides])
  
  // Initialize selected color when product colors change
  useEffect(() => {
    if (productColors.length > 0 && !selectedColor) {
      const firstAvailable = productColors.find(c => c.available)
      if (firstAvailable) {
        setSelectedColor(firstAvailable)
      }
    }
  }, [productColors, selectedColor])

  // Ensure quantity doesn't exceed stock when product changes
  useEffect(() => {
    if (currentProduct?.track_inventory && currentProduct.stock_quantity !== undefined) {
      const maxStock = currentProduct.stock_quantity || 0
      if (qty > maxStock) {
        setQty(Math.max(1, maxStock))
      }
    }
  }, [currentProduct, qty])
  
  // Toast effect
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const heroTitle = useMemo(() => {
    if (!currentProduct) return ''
    
    // Use commercial_name if override specifies it, otherwise use display_name
    const productName = (overrides?.useCommercialName && (currentProduct as any).commercial_name) 
      ? (currentProduct as any).commercial_name 
      : (currentProduct.display_name || currentProduct.name)
    
    const brandName = typeof currentProduct.brand === 'object' ? (currentProduct.brand as any)?.name : (currentProduct as any)?.brand?.name || ''
    const base = `${brandName ? brandName + ' ' : ''}${productName}`.trim()
    return overrides?.headline || base
  }, [currentProduct, overrides])

  const heroBullets = useMemo(() => {
    return (
      overrides?.bullets || [
        'Diseño ligero y cómodo para uso diario',
        'Materiales de alta durabilidad',
        'Ajuste seguro y estable',
        'Acabados premium que elevan tu estilo'
      ]
    )
  }, [overrides])

  const priceLabel = useMemo(() => {
    if (!currentProduct) return undefined
    const cents = currentProduct.sale_price_cents || currentProduct.price_cents
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(cents / 100)
  }, [currentProduct])

  // Prepare media data BEFORE any early returns to keep hooks order stable  
  const images = allMedia
    .filter(item => item.type === 'image')
    .map(item => ({ image_url: item.url }))

  // Videos: prefer overrides, then try specifications JSON; finally a global fallback
  const specVideos: Array<{ src: string; poster?: string; title?: string }> = useMemo(() => {
    try {
      const specs = (currentProduct as any)?.specifications
      const vids = specs?.marketing_videos || specs?.videos
      if (Array.isArray(vids)) {
        return vids
          .map((v: any) => ({ src: v?.src || v?.url, poster: v?.poster, title: v?.title }))
          .filter((v: any) => !!v.src)
      }
      return []
    } catch {
      return []
    }
  }, [currentProduct])
  const fallbackVideos: Array<{ src: string; poster?: string; title?: string }> = [
    // Place this file in: compuoptica-ecommerce/public/videos/Creación_de_Video_.mp4
    { src: '/videos/Creación_de_Video_.mp4' }
  ]
  const videos = (overrides?.videos && overrides.videos.length > 0)
    ? overrides.videos
    : (specVideos.length > 0 ? specVideos : fallbackVideos)

  const handleBuyNow = async () => {
    if (!currentProduct) return
    
    // Calculate the final price that will be used in LP (same logic as PriceBlock)
    const productWithPrices = currentProduct as any
    let landingPagePrice = null
    
    // Priority: Landing Page Price > Sale Price > Regular Price
    if (productWithPrices.landing_page_price_cents && productWithPrices.landing_page_price_cents < currentProduct.price_cents) {
      landingPagePrice = productWithPrices.landing_page_price_cents
    } else if (currentProduct.sale_price_cents && currentProduct.sale_price_cents < currentProduct.price_cents) {
      landingPagePrice = currentProduct.sale_price_cents
    } else if (overrides?.discountPercent && productWithPrices.offer_type !== 'special') {
      landingPagePrice = Math.round(currentProduct.price_cents * (1 - overrides.discountPercent / 100))
    }
    
    const ok = await addItem(currentProduct, 1, landingPagePrice)
    if (ok) {
      openCart()
    }
  }

  if (isLoadingProduct) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <div className="animate-pulse text-gray-500">Cargando producto…</div>
      </div>
    )
  }

  if (error || !currentProduct) {
    return (
      <div className="min-h-[60vh] grid place-items-center p-6 text-center">
        <div>
          <p className="text-lg text-gray-700 mb-4">No encontramos este producto.</p>
          <Link to="/catalog" className="px-5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Ver catálogo</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="pt-6 md:pt-10 pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-start">
            {/* Media Gallery (Images + Videos) */}
            <div>
              <ProductMediaGallery
                images={(
                  allMedia
                    .filter(item => item.type === 'image')
                    .map(item => ({
                      id: item.id,
                      url: item.url,
                      alt_text: item.alt_text,
                      display_order: item.display_order,
                      image_type: item.image_type || 'gallery',
                      webp_url: item.webp_url,
                      thumbnail_url: item.thumbnail_url,
                      title: null,
                      caption: null,
                      product_id: item.source_product_id,
                      is_active: true,
                      created_at: '',
                      updated_at: ''
                    }))
                )}
                videos={(
                  allMedia
                    .filter(item => item.type === 'video')
                    .map(item => ({
                      id: item.id,
                      url: item.url,
                      alt_text: item.alt_text,
                      display_order: item.display_order,
                      thumbnail_url: item.thumbnail_url,
                      poster_url: item.poster_url,
                      duration_seconds: item.duration_seconds,
                      trim_start_seconds: item.trim_start_seconds,
                      trim_end_seconds: item.trim_end_seconds,
                      original_duration_seconds: item.original_duration_seconds,
                      crop_x: item.crop_x,
                      crop_y: item.crop_y,
                      crop_width: item.crop_width,
                      crop_height: item.crop_height,
                      original_width: item.original_width,
                      original_height: item.original_height,
                      title: null,
                      caption: null,
                      product_id: item.source_product_id,
                      video_type: 'showcase',
                      width: null,
                      height: null,
                      file_size_bytes: null,
                      format: 'mp4',
                      storage_path: null,
                      mime_type: 'video/mp4',
                      color_group: null,
                      family_id: null,
                      sharing_strategy: 'unique',
                      is_catalog_video: false,
                      is_active: true,
                      created_at: '',
                      updated_at: ''
                    }))
                )}
                productName={currentProduct?.display_name || currentProduct?.name || 'Producto'}
                className=""
              />
            </div>

            {/* Content */}
            <div>
              <div className="mb-3 text-sm text-gray-500">
                <span className="px-2 py-1 bg-gray-100 rounded">Lunara • Producto destacado</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">{heroTitle}</h1>
              <p className="mt-3 text-gray-600">Eleva tu día a día con un diseño pensado para durar y un ajuste que se siente natural desde el primer uso.</p>

              {/* Rating + social proof (SIN enlace a reseñas) */}
              {overrides?.rating && overrides?.reviewCount && (
                <RatingDisplay rating={overrides.rating} reviewCount={overrides.reviewCount} />
              )}

              <div className="mt-6">
                <PriceBlock product={currentProduct} overrides={overrides} />
                
                {/* Color selector */}
                {productColors.length > 0 && selectedColor && (
                  <ColorSelector 
                    colors={productColors} 
                    selectedColor={selectedColor} 
                    onColorChange={setSelectedColor} 
                  />
                )}
                
                {/* Quantity selector */}
                <div className="mt-4">
                  <label className="text-sm font-medium">Cantidad</label>
                  <div className="mt-1 inline-flex items-center rounded-lg border border-gray-300">
                    <button 
                      onClick={() => setQty((q) => Math.max(1, q - 1))} 
                      className="px-3 py-2 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={qty <= 1}
                    >
                      −
                    </button>
                    <input 
                      value={qty} 
                      onChange={(e) => {
                        const newQty = parseInt(e.target.value) || 1
                        const maxStock = currentProduct?.track_inventory ? (currentProduct.stock_quantity || 1) : 999
                        setQty(Math.max(1, Math.min(newQty, maxStock)))
                      }} 
                      className="w-12 text-center outline-none" 
                      min="1"
                      max={currentProduct?.track_inventory ? (currentProduct.stock_quantity || 1) : 999}
                      type="number"
                    />
                    <button 
                      onClick={() => setQty((q) => {
                        const maxStock = currentProduct?.track_inventory ? (currentProduct.stock_quantity || 1) : 999
                        return Math.min(q + 1, maxStock)
                      })} 
                      className="px-3 py-2 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={currentProduct?.track_inventory && qty >= (currentProduct.stock_quantity || 0)}
                    >
                      +
                    </button>
                  </div>
                  {currentProduct?.track_inventory && (
                    <p className="text-xs text-gray-500 mt-1">
                      Máximo disponible: {currentProduct.stock_quantity || 0} unidades
                    </p>
                  )}
                </div>
                
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button onClick={() => {handleBuyNow(); setToast("Añadido al carrito")}} disabled={addingToCart} className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white py-3 rounded-lg font-semibold">
                    {addingToCart ? 'Agregando…' : 'Añadir al carrito'}
                  </button>
                  <button onClick={handleBuyNow} disabled={addingToCart} className="border border-gray-300 hover:bg-gray-50 py-3 rounded-lg font-semibold">
                    Comprar ahora
                  </button>
                </div>
                
                <TrustBar />
                
                {/* Trust & payments */}
                <div className="mt-6 rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-semibold">Compra sin riesgo</p>
                      <p className="text-gray-600">Devolución fácil en 30 días • Soporte humano por WhatsApp</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <h2 className="text-lg font-semibold mb-3">Por qué te va a encantar</h2>
                <BulletList items={heroBullets} />
              </div>

              {/* Stock info - Always show real stock when useRealStock is true */}
              {(currentProduct.track_inventory && overrides?.useRealStock) && (
                <div className="mt-4 flex items-center gap-3 text-sm">
                  <span className={`px-2 py-1 rounded ${
                    (currentProduct.stock_quantity ?? 0) > 8 
                      ? "bg-emerald-50 text-emerald-700" 
                      : "bg-amber-50 text-amber-700"
                  }`}>
                    {(currentProduct.stock_quantity ?? 0) > 8 
                      ? `Stock disponible: ${currentProduct.stock_quantity} unidades` 
                      : `Quedan pocas unidades (${currentProduct.stock_quantity})`
                    }
                  </span>
                  <span className="text-gray-500">Despacho hoy si compras antes de las 3:00 p. m.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Details section */}
      <section className="py-10 border-t border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-10">
          <div>
            <h3 className="text-xl font-semibold mb-3">Comodidad que se nota</h3>
            <p className="text-gray-600">Ligero, equilibrado y con puntos de contacto suaves. Ideal para jornadas largas sin molestias.</p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-3">Hecho para durar</h3>
            <p className="text-gray-600">Estructura sólida y acabados premium que resisten el ritmo de tu día a día.</p>
          </div>
        </div>
      </section>

      {/* Videos section - now showing real videos from database */}
      {allMedia && allMedia.some(item => item.type === 'video') && <VideoGrid allMedia={allMedia} />}

      {/* Sticky CTA on mobile */}
      <StickyMobileCTA onClick={() => {handleBuyNow(); setToast("Añadido al carrito")}} disabled={addingToCart} priceLabel={priceLabel} />
      
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 right-4 bg-gray-900 text-white px-4 py-2 rounded-lg shadow-lg z-50">{toast}</div>
      )}
    </div>
  )
}

export default ProductLandingPage
