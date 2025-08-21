import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EyeIcon, HeartIcon, ShoppingCartIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { useCartStore } from '../../stores/cartStore';
import { supabase } from '../../services/supabase';
import LazyImage from '../../components/ui/LazyImage';
import { toast } from 'react-hot-toast';

// Featured products interface matching database structure
interface FeaturedProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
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
  variant_attributes: any;
}

export const FeaturedProducts: React.FC = () => {
  const navigate = useNavigate();
  const { addItem, isLoading } = useCartStore();
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Load featured products from Supabase database
  useEffect(() => {
    const loadFeaturedProducts = async () => {
      try {
        console.log('Loading featured products from database...');
        
        // Query for featured products with images
        const { data, error } = await supabase
          .from('products')
          .select(`
            *,
            product_images (url, alt_text, image_type, display_order, is_primary)
          `)
          .eq('is_featured', true)
          .eq('is_active', true)
          .limit(4);
          
        console.log('Debug - basic query result:', { data, error });
          
        // Get brands and categories separately for now
        let brandsData = {};
        let categoriesData = {};
        
        if (data && data.length > 0) {
          const brandIds = [...new Set(data.map((p: any) => p.brand_id).filter(Boolean))];
          const categoryIds = [...new Set(data.map((p: any) => p.category_id).filter(Boolean))];
          
          console.log('Brand IDs:', brandIds);
          console.log('Category IDs:', categoryIds);
          
          if (brandIds.length > 0) {
            const { data: brands } = await supabase
              .from('brands')
              .select('id, name')
              .in('id', brandIds);
            console.log('Brands data:', brands);
            brandsData = brands?.reduce((acc: any, brand: any) => {
              acc[brand.id] = brand;
              return acc;
            }, {}) || {};
          }
          
          if (categoryIds.length > 0) {
            const { data: categories } = await supabase
              .from('categories')
              .select('id, name')
              .in('id', categoryIds);
            console.log('Categories data:', categories);
            categoriesData = categories?.reduce((acc: any, category: any) => {
              acc[category.id] = category;
              return acc;
            }, {}) || {};
          }
        }

        if (error) {
          console.error('Supabase error loading featured products:', error);
          toast.error('Error cargando productos destacados');
          setLoadingProducts(false);
          return;
        }

        if (!data || data.length === 0) {
          console.warn('No featured products found in database');
          setLoadingProducts(false);
          return;
        }

        console.log('Raw featured products data:', data);

        // Transform the data to match our interface
        const transformedProducts: FeaturedProduct[] = data.map((product: any) => {
          // Get color and size from variant_attributes
          const color = product.variant_attributes?.color || '';
          const size = product.variant_attributes?.size || '';
          
          return {
            id: product.id,
            name: product.name,
            slug: product.slug || product.name.toLowerCase().replace(/\s+/g, '-'),
            price: product.price_cents ? product.price_cents / 100 : product.price,
            sale_price_cents: product.sale_price_cents,
            brand_name: (brandsData as any)[product.brand_id]?.name || 'Sin marca',
            category_name: (categoriesData as any)[product.category_id]?.name || 'Sin categoría',
            images: product.product_images && product.product_images.length > 0 
              ? product.product_images.map((img: any) => ({
                  url: img.url,
                  alt_text: img.alt_text || `${product.name} ${color} ${size}`.trim(),
                  image_type: img.image_type || 'primary',
                  display_order: img.display_order || 0
                }))
              : [{
                  url: '/placeholder-product.jpg',
                  alt_text: `${product.name} ${color} ${size}`.trim(),
                  image_type: 'primary',
                  display_order: 0
                }],
            track_inventory: product.track_inventory || true,
            stock_quantity: product.stock_quantity,
            is_new: product.is_new || false,
            is_active: product.is_active,
            variant_attributes: product.variant_attributes
          };
        });

        console.log('Transformed featured products:', transformedProducts);
        setFeaturedProducts(transformedProducts);
        setLoadingProducts(false);
      } catch (error) {
        console.error('Error loading featured products:', error);
        setLoadingProducts(false);
      }
    };

    loadFeaturedProducts();
  }, []);
  
  const formatPrice = (price: number) => {
    // Price is already in pesos (not cents)
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(price);
  };

  // Convert FeaturedProduct to ProductWithRelations format for cart
  const convertToCartProduct = (featuredProduct: FeaturedProduct) => {
    return {
      id: featuredProduct.id,
      name: featuredProduct.name,
      slug: featuredProduct.slug,
      price_cents: Math.round(featuredProduct.price * 100), // Convert price to cents for cart
      sale_price_cents: featuredProduct.sale_price_cents,
      brand: featuredProduct.brand_name,
      category: featuredProduct.category_name,
      brands: { name: featuredProduct.brand_name },
      categories: { name: featuredProduct.category_name },
      product_images: featuredProduct.images?.map(img => ({ image_url: img.url })) || [{ image_url: '/placeholder-product.jpg' }],
      track_inventory: featuredProduct.track_inventory,
      stock_quantity: featuredProduct.stock_quantity
    };
  };

  const handleAddToCart = async (featuredProduct: FeaturedProduct) => {
    try {
      const cartProduct = convertToCartProduct(featuredProduct);
      const success = await addItem(cartProduct, 1);
      if (success) {
        toast.success(`${featuredProduct.name} agregado al carrito`);
      } else {
        toast.error('Error al agregar producto al carrito');
      }
    } catch (error) {
      console.error('Error in handleAddToCart:', error);
      toast.error('Error al agregar producto al carrito');
    }
  };

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Productos Destacados
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Las monturas más populares que nuestros clientes aman. 
            Calidad garantizada y envío gratuito en compras superiores a $200.000.
          </p>
        </div>

        {/* Loading State */}
        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card animate-pulse">
                <div className="aspect-square bg-gray-200 rounded-lg mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-6 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Products Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {featuredProducts.map((product) => (
            <div 
              key={product.id} 
              className="group card hover:shadow-lg transition-all duration-300 relative overflow-hidden cursor-pointer"
              onClick={() => navigate(`/product/${product.id}`)}
            >
              {/* Product Badges */}
              <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                {product.is_new && (
                  <span className="bg-primary-600 text-white px-2 py-1 rounded-full text-xs font-semibold">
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
              </div>

              {/* Favorite Button */}
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  // TODO: Add to favorites functionality
                }}
                className="absolute top-4 right-4 z-10 p-2 bg-white rounded-full shadow-sm hover:shadow-md transition-all duration-200"
              >
                <HeartIcon className="h-5 w-5 text-gray-400 hover:text-red-500" />
              </button>

              {/* Product Image */}
              <div className="rounded-lg overflow-hidden mb-4 relative">
                <LazyImage
                  src={product.images?.[0]?.url || '/placeholder-product.jpg'}
                  alt={product.images?.[0]?.alt_text || product.name}
                  className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                  responsive="catalogGrid"
                  aspectRatio="square"
                />
                
              </div>

              {/* Product Info */}
              <div className="space-y-2">
                <div className="text-sm text-gray-500">{product.brand_name}</div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors duration-200">
                  {product.name}
                </h3>
                
                {/* Category */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                    {product.category_name}
                  </span>
                  {product.stock_quantity && product.stock_quantity > 0 && (
                    <span className="text-xs text-green-600">
                      {product.stock_quantity} disponibles
                    </span>
                  )}
                </div>

                {/* Price */}
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-gray-900">
                    {formatPrice(product.sale_price_cents ? product.sale_price_cents / 100 : product.price)}
                  </span>
                  {product.sale_price_cents && (
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(product.price)}
                    </span>
                  )}
                </div>

                {/* CTA Button */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart(product);
                  }}
                  disabled={isLoading}
                  className="w-full mt-4 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white py-2 px-4 rounded-lg font-semibold transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Agregando...
                    </>
                  ) : (
                    <>
                      <ShoppingCartIcon className="h-4 w-4" />
                      Agregar al Carrito
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
          </div>
        )}

        {/* View All CTA */}
        <div className="text-center">
          <button 
            onClick={() => navigate('/catalog')}
            className="btn-secondary"
          >
            Ver Todo el Catálogo
            <span className="ml-2">→</span>
          </button>
        </div>
      </div>
    </section>
  );
};