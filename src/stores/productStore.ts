import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { productService, analyticsService } from '../services'
import type { 
  ProductWithRelations, 
  ProductSearchFilters, 
  QueryOptions, 
  PaginatedResponse, 
  Tables 
} from '../services'

type Brand = Tables<'brands'>
type Category = Tables<'categories'>

interface ProductState {
  // Products
  products: ProductWithRelations[]
  featuredProducts: ProductWithRelations[]
  currentProduct: ProductWithRelations | null
  relatedProducts: ProductWithRelations[]
  
  // Catalog metadata
  brands: Brand[]
  categories: Category[]
  
  // Search and filters
  searchQuery: string
  filters: ProductSearchFilters
  sortBy: string
  sortOrder: 'asc' | 'desc'
  
  // Pagination
  currentPage: number
  totalPages: number
  totalProducts: number
  hasMore: boolean
  
  // Loading states
  isLoading: boolean
  isLoadingFeatured: boolean
  isLoadingProduct: boolean
  isLoadingRelated: boolean
  isLoadingFilters: boolean
  
  // Error states
  error: string | null
}

interface ProductActions {
  // Product operations
  loadProducts: (resetPage?: boolean) => Promise<void>
  loadFeaturedProducts: (limit?: number) => Promise<void>
  loadProduct: (identifier: string, bySlug?: boolean) => Promise<void>
  loadProductByLandingPageToken: (token: string) => Promise<void>
  loadRelatedProducts: (productId: string, limit?: number) => Promise<void>
  
  // Filter and search operations
  setSearchQuery: (query: string) => void
  setFilters: (filters: Partial<ProductSearchFilters>) => void
  clearFilters: () => void
  setSorting: (sortBy: string, sortOrder: 'asc' | 'desc') => void
  
  // Pagination
  setPage: (page: number) => void
  loadMore: () => Promise<void>
  
  // Metadata operations
  loadBrands: () => Promise<void>
  loadCategories: () => Promise<void>
  
  // Product interactions
  trackProductView: (productId: string, duration?: number) => Promise<void>
  
  // Utility operations
  clearError: () => void
  refreshProducts: () => Promise<void>
}

interface ProductGetters {
  getProductById: (id: string) => ProductWithRelations | undefined
  getProductBySlug: (slug: string) => ProductWithRelations | undefined
  getBrandById: (id: string) => Brand | undefined
  getCategoryById: (id: string) => Category | undefined
  getFilteredProducts: () => ProductWithRelations[]
  hasActiveFilters: () => boolean
  getActiveFiltersCount: () => number
}

type ProductStore = ProductState & ProductActions & ProductGetters

const PRODUCTS_PER_PAGE = 20

const initialFilters: ProductSearchFilters = {
  brandIds: [],
  categoryIds: [],
  priceRange: undefined,
  inStock: undefined,
  featured: undefined,
  searchQuery: undefined,
  gender: undefined,
  frameType: undefined,
  material: undefined,
  shapes: []
}

export const useProductStore = create<ProductStore>()(
  persist(
    (set, get) => ({
      // State
      products: [],
      featuredProducts: [],
      currentProduct: null,
      relatedProducts: [],
      brands: [],
      categories: [],
      searchQuery: '',
      filters: initialFilters,
      sortBy: 'created_at',
      sortOrder: 'desc',
      currentPage: 1,
      totalPages: 0,
      totalProducts: 0,
      hasMore: false,
      isLoading: false,
      isLoadingFeatured: false,
      isLoadingProduct: false,
      isLoadingRelated: false,
      isLoadingFilters: false,
      error: null,

      // Actions
      loadProducts: async (resetPage = false) => {
        const state = get()
        const page = resetPage ? 1 : state.currentPage

        set({ 
          isLoading: true, 
          error: null,
          currentPage: page,
          products: resetPage ? [] : state.products
        })

        try {
          const options: QueryOptions = {
            page,
            limit: PRODUCTS_PER_PAGE,
            sortBy: state.sortBy,
            sortOrder: state.sortOrder
          }

          const filters = {
            ...state.filters,
            searchQuery: state.searchQuery || undefined
          }

          const result = await productService.getProducts(filters, options)

          if (!result.success) {
            set({
              error: result.error?.message || 'Error al cargar productos',
              isLoading: false
            })
            return
          }

          const paginatedData = result.data!
          const newProducts = resetPage 
            ? paginatedData.data 
            : [...state.products, ...paginatedData.data]

          set({
            products: newProducts,
            totalProducts: paginatedData.count || 0,
            totalPages: Math.ceil((paginatedData.count || 0) / PRODUCTS_PER_PAGE),
            hasMore: paginatedData.hasMore,
            isLoading: false,
            error: null
          })
        } catch (error) {
          console.error('Error loading products:', error)
          set({
            error: 'Error al cargar productos',
            isLoading: false
          })
        }
      },

      loadFeaturedProducts: async (limit = 8) => {
        set({ isLoadingFeatured: true, error: null })

        try {
          const result = await productService.getFeaturedProducts(limit)

          if (!result.success) {
            set({
              error: result.error?.message || 'Error al cargar productos destacados',
              isLoadingFeatured: false
            })
            return
          }

          set({
            featuredProducts: result.data || [],
            isLoadingFeatured: false,
            error: null
          })
        } catch (error) {
          console.error('Error loading featured products:', error)
          set({
            error: 'Error al cargar productos destacados',
            isLoadingFeatured: false
          })
        }
      },

      loadProduct: async (identifier: string, bySlug = false) => {
        set({ isLoadingProduct: true, error: null, currentProduct: null })

        try {
          const result = await productService.getProduct(identifier, bySlug)

          if (!result.success) {
            set({
              error: result.error?.message || 'Producto no encontrado',
              isLoadingProduct: false
            })
            return
          }

          set({
            currentProduct: result.data,
            isLoadingProduct: false,
            error: null
          })

          // Track product view
          if (result.data) {
            await get().trackProductView(result.data.id)
          }
        } catch (error) {
          console.error('Error loading product:', error)
          set({
            error: 'Error al cargar producto',
            isLoadingProduct: false
          })
        }
      },

      loadProductByLandingPageToken: async (token: string) => {
        set({ isLoadingProduct: true, error: null, currentProduct: null })

        try {
          const result = await productService.getProductByLandingPageToken(token)

          if (!result.success) {
            set({
              error: result.error?.message || 'Landing page no encontrada',
              isLoadingProduct: false
            })
            return
          }

          set({
            currentProduct: result.data,
            isLoadingProduct: false,
            error: null
          })

          // Track product view
          if (result.data) {
            await get().trackProductView(result.data.id)
          }
        } catch (error) {
          console.error('Error loading product by landing page token:', error)
          set({
            error: 'Error al cargar landing page',
            isLoadingProduct: false
          })
        }
      },

      loadRelatedProducts: async (productId: string, limit = 4) => {
        set({ isLoadingRelated: true })

        try {
          const result = await productService.getRelatedProducts(productId, limit)

          if (result.success) {
            set({
              relatedProducts: result.data || [],
              isLoadingRelated: false
            })
          } else {
            set({
              relatedProducts: [],
              isLoadingRelated: false
            })
          }
        } catch (error) {
          console.error('Error loading related products:', error)
          set({
            relatedProducts: [],
            isLoadingRelated: false
          })
        }
      },

      setSearchQuery: (query: string) => {
        set({ searchQuery: query })
        // Auto-load products with new search query
        get().loadProducts(true)
      },

      setFilters: (newFilters: Partial<ProductSearchFilters>) => {
        const currentFilters = get().filters
        const updatedFilters = { ...currentFilters, ...newFilters }
        
        set({ filters: updatedFilters })
        // Auto-load products with new filters
        get().loadProducts(true)
      },

      clearFilters: () => {
        set({ 
          filters: initialFilters,
          searchQuery: ''
        })
        // Auto-load products without filters
        get().loadProducts(true)
      },

      setSorting: (sortBy: string, sortOrder: 'asc' | 'desc') => {
        set({ sortBy, sortOrder })
        // Auto-load products with new sorting
        get().loadProducts(true)
      },

      setPage: (page: number) => {
        set({ currentPage: page })
        get().loadProducts()
      },

      loadMore: async () => {
        const state = get()
        if (!state.hasMore || state.isLoading) return

        set({ currentPage: state.currentPage + 1 })
        await get().loadProducts()
      },

      loadBrands: async () => {
        set({ isLoadingFilters: true })

        try {
          const result = await productService.getBrands()

          if (result.success) {
            set({
              brands: result.data || [],
              isLoadingFilters: false
            })
          } else {
            set({
              brands: [],
              isLoadingFilters: false
            })
          }
        } catch (error) {
          console.error('Error loading brands:', error)
          set({
            brands: [],
            isLoadingFilters: false
          })
        }
      },

      loadCategories: async () => {
        set({ isLoadingFilters: true })

        try {
          const result = await productService.getCategories()

          if (result.success) {
            set({
              categories: result.data || [],
              isLoadingFilters: false
            })
          } else {
            set({
              categories: [],
              isLoadingFilters: false
            })
          }
        } catch (error) {
          console.error('Error loading categories:', error)
          set({
            categories: [],
            isLoadingFilters: false
          })
        }
      },

      trackProductView: async (productId: string, duration?: number) => {
        try {
          await analyticsService.trackProductVisit({
            product_id: productId,
            session_id: analyticsService.getCurrentSessionId() || '',
            duration_ms: duration,
            viewed_details: true
          })

          // Track page view
          await analyticsService.trackPageView(`product/${productId}`)
        } catch (error) {
          console.error('Error tracking product view:', error)
        }
      },

      clearError: () => {
        set({ error: null })
      },

      refreshProducts: async () => {
        await get().loadProducts(true)
      },

      // Getters
      getProductById: (id: string) => {
        return get().products.find(product => product.id === id)
      },

      getProductBySlug: (slug: string) => {
        return get().products.find(product => product.slug === slug)
      },

      getBrandById: (id: string) => {
        return get().brands.find(brand => brand.id === id)
      },

      getCategoryById: (id: string) => {
        return get().categories.find(category => category.id === id)
      },

      getFilteredProducts: () => {
        // This could include client-side filtering for better UX
        // For now, we rely on server-side filtering
        return get().products
      },

      hasActiveFilters: () => {
        const { filters, searchQuery } = get()
        
        return !!(
          searchQuery ||
          filters.brandIds?.length ||
          filters.categoryIds?.length ||
          filters.priceRange ||
          filters.inStock !== undefined ||
          filters.featured !== undefined ||
          filters.gender ||
          filters.frameType ||
          filters.material ||
          filters.shapes?.length
        )
      },

      getActiveFiltersCount: () => {
        const { filters, searchQuery } = get()
        let count = 0

        if (searchQuery) count++
        if (filters.brandIds?.length) count++
        if (filters.categoryIds?.length) count++
        if (filters.priceRange) count++
        if (filters.inStock !== undefined) count++
        if (filters.featured !== undefined) count++
        if (filters.gender) count++
        if (filters.frameType) count++
        if (filters.material) count++
        if (filters.shapes?.length) count++

        return count
      }
    }),
    {
      name: 'compuoptica-products',
      storage: createJSONStorage(() => sessionStorage), // Use sessionStorage for catalog state
      partialize: (state) => ({
        // Persist search and filter state, but not products (they should be fresh)
        searchQuery: state.searchQuery,
        filters: state.filters,
        sortBy: state.sortBy,
        sortOrder: state.sortOrder,
        brands: state.brands, // Cache brands and categories
        categories: state.categories
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Load fresh products after rehydration if we have filters
          if (state.hasActiveFilters()) {
            state.loadProducts(true)
          }
          
          // Load metadata if not cached
          if (state.brands.length === 0) {
            state.loadBrands()
          }
          if (state.categories.length === 0) {
            state.loadCategories()
          }
        }
      }
    }
  )
)