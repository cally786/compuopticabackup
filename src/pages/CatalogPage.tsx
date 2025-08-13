import React, { useState, useCallback } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useCartStore } from '../stores/cartStore'
import { toast } from 'react-hot-toast'
import { useCatalog, type CatalogProduct } from '../hooks/useCatalog'
import { FilterPanel } from '../components/features/FilterPanel'
import { EnhancedCatalogCard } from '../components/features/EnhancedCatalogCard'
import { PaginationControls } from '../components/features/PaginationControls'
import { CatalogToolbar } from '../components/features/CatalogToolbar'
import type { ProductWithRelations } from '../services/supabase'

const CatalogPage: React.FC = () => {
  const { addItem, isLoading: cartLoading } = useCartStore()
  const [showFilters, setShowFilters] = useState(false)
  
  // Use custom catalog hook for state management
  const {
    products,
    filteredProducts,
    loading,
    currentPage,
    totalProducts,
    totalPages,
    productsPerPage,
    filters,
    categories,
    brands,
    setSearchTerm,
    setSelectedCategory,
    setSelectedBrand,
    setPriceRange,
    setSortBy,
    handlePageChange,
    clearFilters
  } = useCatalog()

  // Convert CatalogProduct and optional variant to ProductWithRelations format for cart
  const convertToCartProduct = useCallback((catalogProduct: CatalogProduct, variant?: ProductWithRelations) => {
    // Use variant data if provided, otherwise use catalog product data
    const productToAdd = variant || catalogProduct;
    
    return {
      id: productToAdd.id,
      name: productToAdd.name || productToAdd.display_name || catalogProduct.name,
      slug: productToAdd.slug || catalogProduct.slug,
      price_cents: productToAdd.price_cents || catalogProduct.price_cents,
      sale_price_cents: productToAdd.sale_price_cents || catalogProduct.sale_price_cents,
      brand: variant?.brand?.name || catalogProduct.brand_name,
      category: variant?.category?.name || catalogProduct.category_name,
      brands: { name: variant?.brand?.name || catalogProduct.brand_name },
      categories: { name: variant?.category?.name || catalogProduct.category_name },
      product_images: variant?.product_images?.map(img => ({ image_url: img.url })) || 
                     catalogProduct.images?.map(img => ({ image_url: img.url })) || 
                     [{ image_url: '/api/placeholder/400/400' }],
      track_inventory: variant?.track_inventory ?? catalogProduct.track_inventory,
      stock_quantity: variant?.stock_quantity ?? catalogProduct.stock_quantity
    };
  }, []);

  // Enhanced add to cart handler for variants
  const handleAddToCart = useCallback(async (catalogProduct: CatalogProduct, variant?: ProductWithRelations) => {
    try {
      const cartProduct = convertToCartProduct(catalogProduct, variant);
      const success = await addItem(cartProduct, 1);
      
      const productName = variant ? 
        (variant.commercial_name || variant.display_name || variant.name) : 
        catalogProduct.name;
      
      if (success) {
        toast.success(`${productName} agregado al carrito`);
      } else {
        toast.error('Error al agregar producto al carrito');
      }
    } catch (error) {
      console.error('Error in handleAddToCart:', error);
      toast.error('Error al agregar producto al carrito');
    }
  }, [addItem, convertToCartProduct]);

  // Memoized price formatter
  const formatPrice = useCallback((priceCents: number) => {
    const price = priceCents / 100; // Convert from cents to pesos
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(price)
  }, []);

  const resetFilters = useCallback(() => {
    setSearchTerm('')
    setSelectedCategory('all')
    setSelectedBrand('all')
    setPriceRange([0, 2000000])
  }, [setSearchTerm, setSelectedCategory, setSelectedBrand, setPriceRange]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Catálogo de Monturas
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Descubre nuestra colección completa de lentes graduados, de sol y accesorios. 
              Envío gratis en compras superiores a $200.000.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Results Summary */}
        {!loading && (
          <div className="mb-6 text-center">
            <p className="text-gray-600">
              {totalProducts > 0 ? (
                <>
                  <span className="font-semibold text-gray-900">{totalProducts.toLocaleString()}</span> productos encontrados
                  {(filters.searchTerm || filters.selectedCategory !== 'all' || filters.selectedBrand !== 'all') && (
                    <span className="text-sm ml-2">
                      {filters.searchTerm && <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs mr-1">"{filters.searchTerm}"</span>}
                      {filters.selectedCategory !== 'all' && <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs mr-1">{filters.selectedCategory}</span>}
                      {filters.selectedBrand !== 'all' && <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs mr-1">{filters.selectedBrand}</span>}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-gray-500">No se encontraron productos</span>
              )}
            </p>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className={`lg:w-64 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <FilterPanel
              searchTerm={filters.searchTerm}
              selectedCategory={filters.selectedCategory}
              selectedBrand={filters.selectedBrand}
              priceRange={filters.priceRange}
              categories={categories}
              brands={brands}
              onSearchChange={setSearchTerm}
              onCategoryChange={setSelectedCategory}
              onBrandChange={setSelectedBrand}
              onPriceRangeChange={setPriceRange}
              formatPrice={formatPrice}
            />
          </div>

          {/* Products Grid */}
          <div className="flex-1">
            {/* Toolbar */}
            <CatalogToolbar
              productsCount={filteredProducts.length}
              sortBy={filters.sortBy}
              onSortChange={setSortBy}
              onFiltersToggle={() => setShowFilters(!showFilters)}
            />

            {/* Products Grid */}
            {loading ? (
              /* Loading State */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="bg-white rounded-lg shadow-sm animate-pulse overflow-hidden">
                    <div className="aspect-square bg-gray-200"></div>
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-6 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                      <div className="h-8 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <EnhancedCatalogCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    formatPrice={formatPrice}
                    cartLoading={cartLoading}
                  />
                ))}
              </div>
            )}

            {/* Empty State */}
            {!loading && filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <MagnifyingGlassIcon className="h-16 w-16 mx-auto" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No se encontraron productos
                </h3>
                <p className="text-gray-600 mb-4">
                  Intenta ajustar los filtros o términos de búsqueda
                </p>
                <button
                  onClick={resetFilters}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium transition-colors"
                >
                  Limpiar filtros
                </button>
              </div>
            )}

            {/* Pagination Controls */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalProducts={totalProducts}
              productsPerPage={productsPerPage}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default CatalogPage