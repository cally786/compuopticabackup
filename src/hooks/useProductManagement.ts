import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import { productService } from '../services/ProductService'
import { productVariantService } from '../services/ProductVariantService'
import type { ProductWithRelations } from '../services/supabase'

interface AdminProduct extends ProductWithRelations {
  brand: string
  category: string
  images: Array<{
    url: string
    alt_text: string
  }>
  total_sales?: number
  revenue?: number
  // Add variant-related fields
  variants?: AdminProduct[]
  isVariant?: boolean
  parentProduct?: AdminProduct
}

interface ProductFilters {
  search: string
  brand: string
  category: string
  status: 'all' | 'active' | 'inactive' | 'low_stock'
  priceRange: [number, number]
}

interface SortConfig {
  field: keyof AdminProduct | 'revenue' | 'total_sales'
  direction: 'asc' | 'desc'
}

export const useProductManagement = () => {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedProducts, setSelectedProducts] = useState<string[]>([])
  const [bulkActionLoading, setBulkActionLoading] = useState(false)
  
  // Filters and sorting
  const [filters, setFilters] = useState<ProductFilters>({
    search: '',
    brand: 'all',
    category: 'all',
    status: 'all',
    priceRange: [0, 10000000]
  })
  
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: 'updated_at',
    direction: 'desc'
  })

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 20

  // Load products using ProductService with optimized server-side pagination
  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Load all products including variants WITHOUT server-side filtering
      // We'll do all filtering on the client side now
      const result = await productService.getAllProductsForAdmin(
        {
          includeInactive: true, // Always include all products
          // Remove server-side filters - we'll handle them client-side
        },
        {
          page: 1, // Load all for grouping
          limit: 1000, // Higher limit to get all products with variants
          sortBy: 'updated_at', // Default sort, we'll handle sorting client-side
          sortOrder: 'desc'
        }
      )

      if (result.error) {
        setError('Error al cargar productos')
        toast.error('Error al cargar productos')
        setLoading(false)
        return
      }

      if (result.data) {
        // Transform the data to match AdminProduct interface
        const allProducts: AdminProduct[] = result.data.data.map(product => ({
          ...product,
          // Map brand and category objects to strings for backward compatibility
          brand: product.brand?.name || '',
          category: product.category?.name || '',
          // Map product_images to images array
          images: product.product_images?.map(img => ({
            url: img.url,
            alt_text: img.alt_text || product.name
          })) || [],
          // Remove random data generation - use actual data or 0
          total_sales: 0, // TODO: Get from analytics service
          revenue: (product.price_cents || 0) * 0, // TODO: Calculate from actual sales
          isVariant: product.variant_type === 'variant',
          variants: []
        }))

        // Group variants with their parent products
        const productsMap = new Map<string, AdminProduct>()
        const variantsMap = new Map<string, AdminProduct[]>()
        
        allProducts.forEach(product => {
          if (product.variant_type === 'variant' && product.variant_parent_id) {
            // This is a variant, add it to the variants map
            const variants = variantsMap.get(product.variant_parent_id) || []
            variants.push(product)
            variantsMap.set(product.variant_parent_id, variants)
          } else {
            // This is a parent or standalone product
            productsMap.set(product.id, product)
          }
        })

        // Attach variants to their parent products
        variantsMap.forEach((variants, parentId) => {
          const parentProduct = productsMap.get(parentId)
          if (parentProduct) {
            // Sort variants by position
            parentProduct.variants = variants.sort((a, b) => 
              (a.position_in_variant || 0) - (b.position_in_variant || 0)
            )
            // Set parent reference in variants
            variants.forEach(variant => {
              variant.parentProduct = parentProduct
            })
          }
        })

        // Convert map to array and include only parent/standalone products
        const productsWithVariants = Array.from(productsMap.values())
        
        // Store all products without pagination for filtering
        setProducts(productsWithVariants)
        setError(null)
      }
      setLoading(false)
    } catch (error) {
      const errorMessage = 'Error al cargar productos'
      setError(errorMessage)
      toast.error(errorMessage)
      setLoading(false)
    }
  }, []) // Remove dependencies since we load all products once and filter client-side

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  // Client-side filtering and sorting since we load all products for grouping
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = products

    // Apply search filter
    if (filters.search && filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase().trim()
      console.log('🔍 Searching for:', searchTerm)
      
      const beforeCount = filtered.length
      
      filtered = filtered.filter(product => {
        // Search in main product fields
        const mainProductMatch = 
          product.name?.toLowerCase().includes(searchTerm) ||
          product.commercial_name?.toLowerCase().includes(searchTerm) ||
          product.technical_name?.toLowerCase().includes(searchTerm) ||
          product.sku?.toLowerCase().includes(searchTerm) ||
          product.brand?.toLowerCase().includes(searchTerm) ||
          product.category?.toLowerCase().includes(searchTerm)
        
        // Search in variants
        const variantMatch = product.variants?.some(variant => 
          variant.name?.toLowerCase().includes(searchTerm) ||
          variant.commercial_name?.toLowerCase().includes(searchTerm) ||
          variant.technical_name?.toLowerCase().includes(searchTerm) ||
          variant.sku?.toLowerCase().includes(searchTerm) ||
          variant.variant_attributes?.color?.toLowerCase().includes(searchTerm) ||
          variant.variant_attributes?.size?.toLowerCase().includes(searchTerm)
        ) || false
        
        const matches = mainProductMatch || variantMatch
        
        // Debug logging for specific cases
        if (searchTerm === 'gam' && matches) {
          console.log('✅ Product matches "gam":', {
            name: product.name,
            commercial_name: product.commercial_name,
            brand: product.brand,
            variants: product.variants?.length || 0
          })
        }
        
        return matches
      })
      
      console.log(`🔍 Search "${searchTerm}": ${beforeCount} → ${filtered.length} products`)
    }

    // Apply brand filter
    if (filters.brand && filters.brand !== 'all') {
      filtered = filtered.filter(product => product.brand === filters.brand)
    }

    // Apply category filter
    if (filters.category && filters.category !== 'all') {
      filtered = filtered.filter(product => product.category === filters.category)
    }

    // Apply status filter
    if (filters.status && filters.status !== 'all') {
      switch (filters.status) {
        case 'active':
          filtered = filtered.filter(product => product.is_active)
          break
        case 'inactive':
          filtered = filtered.filter(product => !product.is_active)
          break
        case 'low_stock':
          filtered = filtered.filter(product => 
            product.track_inventory && (product.stock_quantity || 0) <= 5
          )
          break
      }
    }

    // Apply price range filter
    if (filters.priceRange && (filters.priceRange[0] > 0 || filters.priceRange[1] < 10000000)) {
      const [minPrice, maxPrice] = filters.priceRange
      filtered = filtered.filter(product => {
        const price = product.sale_price_cents || product.price_cents
        return price >= minPrice * 100 && price <= maxPrice * 100
      })
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (sortConfig.field) {
        case 'brand':
          aValue = a.brand || ''
          bValue = b.brand || ''
          break
        case 'category':
          aValue = a.category || ''
          bValue = b.category || ''
          break
        case 'price_cents':
          aValue = a.sale_price_cents || a.price_cents || 0
          bValue = b.sale_price_cents || b.price_cents || 0
          break
        case 'stock_quantity':
          aValue = a.stock_quantity || 0
          bValue = b.stock_quantity || 0
          break
        case 'total_sales':
          aValue = a.total_sales || 0
          bValue = b.total_sales || 0
          break
        case 'revenue':
          aValue = a.revenue || 0
          bValue = b.revenue || 0
          break
        case 'updated_at':
          aValue = new Date(a.updated_at || 0)
          bValue = new Date(b.updated_at || 0)
          break
        default:
          aValue = a.name || ''
          bValue = b.name || ''
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })

    return filtered
  }, [products, filters, sortConfig])

  // Get unique values for filter dropdowns
  const brands = useMemo(() => ['all', ...new Set(products.map(p => p.brand))], [products])
  const categories = useMemo(() => ['all', ...new Set(products.map(p => p.category))], [products])

  // Event handlers
  const handleSort = useCallback((field: SortConfig['field']) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
    // Reset to first page when sorting changes
    setCurrentPage(1)
  }, [])

  // Enhanced filter handler that resets pagination
  const handleSetFilters = useCallback((newFilters: ProductFilters) => {
    setFilters(newFilters)
    // Reset to first page when filters change
    setCurrentPage(1)
  }, [])

  const handleSelectProduct = useCallback((productId: string) => {
    setSelectedProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    )
  }, [])

  const handleSelectAll = useCallback(() => {
    if (selectedProducts.length === filteredAndSortedProducts.length) {
      setSelectedProducts([])
    } else {
      setSelectedProducts(filteredAndSortedProducts.map(p => p.id))
    }
  }, [selectedProducts.length, filteredAndSortedProducts])

  const handleToggleProduct = useCallback(async (productId: string) => {
    try {
      const result = await productService.toggleProductActive(productId)
      
      if (result.error) {
        toast.error('Error al cambiar estado del producto')
        return
      }

      const newStatus = result.data?.is_active ?? false
      
      // Update local state
      setProducts(prev => prev.map(p => 
        p.id === productId 
          ? { ...p, is_active: newStatus, updated_at: new Date().toISOString() }
          : p
      ))

      toast.success(`Producto ${newStatus ? 'activado' : 'desactivado'} correctamente`)
    } catch (error) {
      toast.error('Error al cambiar estado del producto')
    }
  }, [])

  const handleBulkAction = useCallback(async (action: 'activate' | 'deactivate' | 'delete') => {
    if (selectedProducts.length === 0) {
      toast.error('Selecciona al menos un producto')
      return
    }

    const confirmMessage = {
      activate: `¿Activar ${selectedProducts.length} producto(s)?`,
      deactivate: `¿Desactivar ${selectedProducts.length} producto(s)?`,
      delete: `¿Eliminar ${selectedProducts.length} producto(s)? Esta acción no se puede deshacer.`
    }

    if (!window.confirm(confirmMessage[action])) {
      return
    }

    setBulkActionLoading(true)
    try {
      if (action === 'delete') {
        // TODO: Implement product deletion with ProductService
        setProducts(prev => prev.filter(p => !selectedProducts.includes(p.id)))
        toast.success(`${selectedProducts.length} producto(s) eliminado(s)`)
      } else {
        const isActive = action === 'activate'
        let successCount = 0
        let errorCount = 0

        // Use Promise.allSettled for better performance and error handling
        const results = await Promise.allSettled(
          selectedProducts.map(productId => 
            productService.updateProductActiveStatus(productId, isActive)
          )
        )

        // Process results and update local state
        results.forEach((result, index) => {
          const productId = selectedProducts[index]
          
          if (result.status === 'fulfilled' && !result.value.error) {
            successCount++
            // Update local state for this product
            setProducts(prev => prev.map(p => 
              p.id === productId 
                ? { ...p, is_active: isActive, updated_at: new Date().toISOString() }
                : p
            ))
          } else {
            errorCount++
          }
        })

        if (successCount > 0) {
          toast.success(`${successCount} producto(s) ${isActive ? 'activado(s)' : 'desactivado(s)'} correctamente`)
        }
        
        if (errorCount > 0) {
          toast.error(`Error al procesar ${errorCount} producto(s)`)
        }
      }
      
      setSelectedProducts([])
    } catch (error) {
      toast.error(`Error al ${action === 'delete' ? 'eliminar' : action === 'activate' ? 'activar' : 'desactivar'} productos`)
    } finally {
      setBulkActionLoading(false)
    }
  }, [selectedProducts])

  // Apply client-side pagination to filtered products
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredAndSortedProducts.slice(startIndex, endIndex)
  }, [filteredAndSortedProducts, currentPage, itemsPerPage])

  return {
    // State - products with client-side pagination
    products: paginatedProducts, // Paginated and filtered products
    allProducts: filteredAndSortedProducts, // All filtered products for compatibility
    totalProducts: filteredAndSortedProducts.length, // Count of filtered products
    loading,
    error,
    selectedProducts,
    bulkActionLoading,
    filters,
    sortConfig,
    currentPage,
    itemsPerPage,
    brands,
    categories,
    
    // Actions  
    setFilters: handleSetFilters,
    setCurrentPage,
    handleSort,
    handleSelectProduct,
    handleSelectAll,
    handleToggleProduct,
    handleBulkAction,
    loadProducts
  }
}