import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import { productService } from '../services/ProductService'
import { categoryService, brandService } from '../services'
import { stockReservationService } from '../services/StockReservationService'

// Product interface for catalog items (from Supabase)
export interface CatalogProduct {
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
  // ✨ NEW: Variant fields
  variant_type?: 'parent' | 'standalone' | 'variant';
  variant_attributes?: {
    color?: string;
    size?: string;
    [key: string]: any;
  };
  variant_parent_id?: string | null;
}

export interface CatalogFilters {
  searchTerm: string
  selectedCategory: string
  selectedBrand: string
  priceRange: [number, number]
  sortBy: string
}

export interface CatalogState {
  products: CatalogProduct[]
  filteredProducts: CatalogProduct[]
  loading: boolean
  currentPage: number
  totalProducts: number
  totalPages: number
  productsPerPage: number
}

export const useCatalog = () => {
  // Product state
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [filteredProducts, setFilteredProducts] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filter state
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedBrand, setSelectedBrand] = useState('all')
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000000])
  const [sortBy, setSortBy] = useState('name')
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalProducts, setTotalProducts] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [productsPerPage] = useState(24)
  
  // Categories and brands from database
  const [categories, setCategories] = useState<Array<{name: string, slug: string}>>([{name: 'all', slug: 'all'}])
  const [brands, setBrands] = useState<Array<{name: string, slug: string}>>([{name: 'all', slug: 'all'}])

  // Load products with pagination using optimized catalog method
  const loadProducts = useCallback(async (page: number = currentPage, filters?: any, silent: boolean = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      
      // Build filters object
      const queryFilters: any = {
        limit: productsPerPage,
        page: page
      };

      // Add search filter
      if (searchTerm.trim()) {
        queryFilters.search = searchTerm.trim();
      }

      // Add category filter (use slug for API)
      if (selectedCategory !== 'all') {
        const category = categories.find(c => c.slug === selectedCategory);
        if (category) {
          queryFilters.category = category.slug;
        }
      }

      // Add brand filter (use slug for API)
      if (selectedBrand !== 'all') {
        const brand = brands.find(b => b.slug === selectedBrand);
        if (brand) {
          queryFilters.brand = brand.slug;
        }
      }

      // Use new optimized catalog method
      const result = await productService.getCatalogProducts(queryFilters);
      
      if (result.error) {
        console.error('Error loading products:', result.error);
        toast.error('Error al cargar productos');
        setLoading(false);
        return;
      }

      const response = result.data!;
      const productsData = response.data || [];
      
      // Transform to CatalogProduct format (data already optimized from Edge Function)
      const catalogProducts: CatalogProduct[] = productsData.map(product => ({
        id: product.id,
        // Prefer commercial name (name from catalog view) over technical name (display_name)
        name: product.name || product.display_name,
        slug: product.slug,
        price_cents: product.price_cents,
        sale_price_cents: product.sale_price_cents,
        brand_name: product.brand?.name || 'Sin marca',
        category_name: product.category?.name || 'Sin categoría',
        images: product.product_images?.map(img => ({
          url: img.url,
          alt_text: img.alt_text || product.name,
          image_type: img.image_type || 'product',
          display_order: img.display_order || 0
        })) || [],
        track_inventory: product.track_inventory ?? true,
        stock_quantity: product.stock_quantity,
        is_new: product.is_new ?? false,
        is_active: product.is_active ?? true,
        specifications: product.specifications,
        // Build fallback description using commercial name first
        description: product.description || `${product.name || product.display_name} - ${product.brand?.name || ''}`,
        
        // ✨ NEW: Include variant fields
        variant_type: product.variant_type,
        variant_attributes: product.variant_attributes,
        variant_parent_id: product.variant_parent_id
      }));

      // Update pagination state
      setProducts(catalogProducts);
      setFilteredProducts(catalogProducts);
      setTotalProducts(response.count || 0);
      setTotalPages(response.totalPages || 0);
      setCurrentPage(page);

      setLoading(false);
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('Error al cargar productos');
      setLoading(false);
    }
  }, [searchTerm, selectedCategory, selectedBrand, currentPage, productsPerPage]);

  // Load categories and brands on mount
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const [categoriesResult, brandsResult] = await Promise.all([
          categoryService.getActiveCategories(),
          brandService.getActiveBrands()
        ])
        
        if (categoriesResult.success && categoriesResult.data) {
          const categoryOptions = categoriesResult.data.map(c => ({
            name: c.name,
            slug: c.slug
          }))
          setCategories([{name: 'all', slug: 'all'}, ...categoryOptions])
        }
        
        if (brandsResult.success && brandsResult.data) {
          const brandOptions = brandsResult.data.map(b => ({
            name: b.name,
            slug: b.slug
          }))
          setBrands([{name: 'all', slug: 'all'}, ...brandOptions])
        }
      } catch (error) {
        console.error('Error loading filter options:', error)
      }
    }
    
    loadFilterOptions()
  }, [])

  // Optimized refresh system - only refresh when necessary
  useEffect(() => {
    let refreshInterval: NodeJS.Timeout | null = null
    let lastRefresh = Date.now()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const timeSinceLastRefresh = Date.now() - lastRefresh
        
        // Only refresh if page has been hidden for more than 2 minutes
        if (timeSinceLastRefresh > 2 * 60 * 1000 && !loading) {
          console.log('👀 Page visible after extended absence - refreshing catalog...')
          loadProducts(currentPage, {}, true)
          lastRefresh = Date.now()
        }
        
        // Start slow polling only when page is visible (every 5 minutes)
        refreshInterval = setInterval(() => {
          if (!loading && document.visibilityState === 'visible') {
            console.log('🔄 Periodic catalog refresh...')
            loadProducts(currentPage, {}, true)
            lastRefresh = Date.now()
          }
        }, 5 * 60 * 1000) // 5 minutes instead of 30 seconds
      } else {
        // Stop polling when page is hidden
        if (refreshInterval) {
          clearInterval(refreshInterval)
          refreshInterval = null
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // Start initial polling if page is visible
    if (document.visibilityState === 'visible') {
      handleVisibilityChange()
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (refreshInterval) {
        clearInterval(refreshInterval)
      }
    }
  }, [currentPage, loading, loadProducts])

  // Listen for stock changes and refresh when reservations are released
  useEffect(() => {
    const unsubscribe = stockReservationService.onStockChange(() => {
      if (!loading) {
        console.log('📦 Stock changed - refreshing catalog...')
        loadProducts(currentPage, {}, true) // Silent refresh
      }
    })

    return unsubscribe
  }, [currentPage, loading, loadProducts])

  // Debounced search effect
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadProducts(1); // Always start from page 1 when filters change
    }, 300); // 300ms debounce for search

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, selectedCategory, selectedBrand]);

  // Load products when page changes (but not filters)
  const handlePageChange = useCallback((page: number) => {
    if (page !== currentPage && page >= 1 && page <= totalPages) {
      loadProducts(page);
    }
  }, [currentPage, totalPages, loadProducts]);


  // Clear all filters
  const clearFilters = useCallback(() => {
    setSearchTerm('')
    setSelectedCategory('all')
    setSelectedBrand('all')
    setPriceRange([0, 2000000])
  }, []);

  // Manual refresh function (can be called when stock changes are detected)
  const refreshCatalog = useCallback(() => {
    console.log('🔄 Manual catalog refresh triggered')
    loadProducts(currentPage, {}, true)
  }, [currentPage, loadProducts]);

  // Get current filter state
  const filters: CatalogFilters = useMemo(() => ({
    searchTerm,
    selectedCategory,
    selectedBrand,
    priceRange,
    sortBy
  }), [searchTerm, selectedCategory, selectedBrand, priceRange, sortBy]);

  // Get current catalog state
  const catalogState: CatalogState = useMemo(() => ({
    products,
    filteredProducts,
    loading,
    currentPage,
    totalProducts,
    totalPages,
    productsPerPage
  }), [products, filteredProducts, loading, currentPage, totalProducts, totalPages, productsPerPage]);

  return {
    // State
    ...catalogState,
    filters,
    categories,
    brands,
    
    // Actions
    setSearchTerm,
    setSelectedCategory,
    setSelectedBrand,
    setPriceRange,
    setSortBy,
    handlePageChange,
    clearFilters,
    loadProducts,
    refreshCatalog
  }
}
