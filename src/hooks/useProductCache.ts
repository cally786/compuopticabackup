import { useState, useEffect, useRef } from 'react'
import { productService } from '../services/ProductService'
import type { ProductWithRelations } from '../services/supabase'

interface CacheEntry {
  data: ProductWithRelations
  timestamp: number
}

interface ProductCacheResult {
  product: ProductWithRelations | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

// Simple in-memory cache with 5 minute TTL
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes
const productCache = new Map<string, CacheEntry>()

export const useProductCache = (
  identifier: string | undefined, 
  searchBy: 'id' | 'slug' = 'id'
): ProductCacheResult => {
  const [product, setProduct] = useState<ProductWithRelations | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const abortControllerRef = useRef<AbortController>()

  const fetchProduct = async () => {
    if (!identifier) {
      setError(searchBy === 'id' ? 'ID de producto no encontrado' : 'Slug de producto no encontrado')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      // Cancel previous request if still pending
      abortControllerRef.current?.abort()
      abortControllerRef.current = new AbortController()

      // Check cache first
      const cacheKey = `${searchBy}:${identifier}`
      const cachedEntry = productCache.get(cacheKey)
      const now = Date.now()

      if (cachedEntry && (now - cachedEntry.timestamp < CACHE_TTL)) {
        console.log(`🚀 ULTRATHINK: Cache hit for product ${identifier} (${searchBy})`)
        setProduct(cachedEntry.data)
        setLoading(false)
        return
      }

      // Fetch from service
      console.log(`📡 ULTRATHINK: Fetching product ${identifier} (${searchBy}) from server`)
      const result = await productService.getProduct(identifier, searchBy === 'slug')

      if (abortControllerRef.current?.signal.aborted) {
        return // Request was cancelled
      }

      if (result.error || !result.data) {
        console.error('Error loading product:', result.error)
        setError('Producto no encontrado')
        return
      }

      const productData = result.data

      // Cache the result
      productCache.set(cacheKey, {
        data: productData,
        timestamp: now
      })

      // Clean up old cache entries (simple LRU)
      if (productCache.size > 20) {
        const oldestEntry = Array.from(productCache.entries())
          .sort(([, a], [, b]) => a.timestamp - b.timestamp)[0]
        productCache.delete(oldestEntry[0])
      }

      setProduct(productData)
      console.log(`✅ ULTRATHINK: Cached product ${productData.display_name || productData.name}`)

    } catch (error) {
      if (abortControllerRef.current?.signal.aborted) {
        return // Request was cancelled, ignore error
      }
      console.error('Error loading product:', error)
      setError('Error al cargar el producto')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProduct()

    // Cleanup function
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [identifier, searchBy])

  return {
    product,
    loading,
    error,
    refetch: fetchProduct
  }
}

// Utility function to preload products (for catalog hover, etc.)
export const preloadProduct = async (productId: string) => {
  const cachedEntry = productCache.get(productId)
  const now = Date.now()

  // Don't preload if already cached and fresh
  if (cachedEntry && (now - cachedEntry.timestamp < CACHE_TTL)) {
    return
  }

  try {
    const result = await productService.getProduct(productId)
    if (result.data) {
      productCache.set(productId, {
        data: result.data,
        timestamp: now
      })
      console.log(`🎯 ULTRATHINK: Preloaded product ${result.data.display_name || result.data.name}`)
    }
  } catch (error) {
    console.error('Error preloading product:', error)
  }
}

// Clear cache (useful for admin operations)
export const clearProductCache = () => {
  productCache.clear()
  console.log('🧹 ULTRATHINK: Product cache cleared')
}