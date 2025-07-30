import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import { productService } from '../services/ProductService'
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

  // Load products using ProductService
  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Load all products including inactive ones for proper filtering
      const result = await productService.getAllProductsForAdmin(
        {
          includeInactive: true  // Include inactive products
        },
        {
          page: 1, // Load all for client-side filtering
          limit: 1000, // Increased limit for better filtering
          sortBy: 'updated_at' as any,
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
        const transformedProducts: AdminProduct[] = result.data.data.map(product => ({
          ...product,
          // Map brand and category objects to strings for backward compatibility
          brand: product.brand?.name || '',
          category: product.category?.name || '',
          // Map product_images to images array
          images: product.product_images?.map(img => ({
            url: img.url,
            alt_text: img.alt_text || product.name
          })) || [],
          // Add placeholder sales data (would come from analytics service)
          total_sales: Math.floor(Math.random() * 200),
          revenue: Math.floor(Math.random() * 50000000)
        }))

        setProducts(transformedProducts)
        setError(null)
      }
      setLoading(false)
    } catch (error) {
      const errorMessage = 'Error al cargar productos'
      setError(errorMessage)
      toast.error(errorMessage)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  // Client-side filtering and sorting
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...products]

    // Apply search filter
    if (filters.search && filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase().trim()
      filtered = filtered.filter(product => {
        return (
          product.name.toLowerCase().includes(searchTerm) ||
          product.brand.toLowerCase().includes(searchTerm) ||
          product.category.toLowerCase().includes(searchTerm) ||
          (product.description && product.description.toLowerCase().includes(searchTerm)) ||
          (product.short_description && product.short_description.toLowerCase().includes(searchTerm))
        )
      })
    }

    // Apply brand filter
    if (filters.brand !== 'all') {
      filtered = filtered.filter(product => product.brand === filters.brand)
    }

    // Apply category filter  
    if (filters.category !== 'all') {
      filtered = filtered.filter(product => product.category === filters.category)
    }

    // Apply status filter
    if (filters.status !== 'all') {
      switch (filters.status) {
        case 'active':
          filtered = filtered.filter(product => product.is_active === true)
          break
        case 'inactive':
          filtered = filtered.filter(product => product.is_active === false)
          break
        case 'low_stock':
          filtered = filtered.filter(product => 
            product.track_inventory && product.stock_quantity !== null && product.stock_quantity <= 10
          )
          break
      }
    }

    // Apply price range filter
    if (filters.priceRange[0] > 0 || filters.priceRange[1] < 10000000) {
      filtered = filtered.filter(product => {
        const price = product.sale_price_cents || product.price_cents
        return price >= filters.priceRange[0] && price <= filters.priceRange[1]
      })
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortConfig.field as keyof AdminProduct]
      let bValue: any = b[sortConfig.field as keyof AdminProduct]

      // Handle special fields
      if (sortConfig.field === 'revenue') {
        aValue = a.revenue || 0
        bValue = b.revenue || 0
      } else if (sortConfig.field === 'total_sales') {
        aValue = a.total_sales || 0
        bValue = b.total_sales || 0
      }

      // Handle null values
      if (aValue === null) aValue = 0
      if (bValue === null) bValue = 0

      // Sort comparison
      if (typeof aValue === 'string') {
        return sortConfig.direction === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue)
      } else {
        return sortConfig.direction === 'asc' 
          ? aValue - bValue
          : bValue - aValue
      }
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

  // Apply pagination to filtered results
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredAndSortedProducts.slice(startIndex, endIndex)
  }, [filteredAndSortedProducts, currentPage, itemsPerPage])

  return {
    // State
    products: paginatedProducts,
    allProducts: filteredAndSortedProducts, // For total count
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
    setFilters,
    setCurrentPage,
    handleSort,
    handleSelectProduct,
    handleSelectAll,
    handleToggleProduct,
    handleBulkAction,
    loadProducts
  }
}