import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EyeIcon, HeartIcon, ShoppingCartIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { useCartStore } from '../../stores/cartStore';
import { toast } from 'react-hot-toast';

// Featured products will be loaded from Supabase
interface FeaturedProduct {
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
}

export const FeaturedProducts: React.FC = () => {
  const navigate = useNavigate();
  const { addItem, isLoading } = useCartStore();
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Load featured products from "Supabase" (using real data structure)
  useEffect(() => {
    const loadFeaturedProducts = async () => {
      try {
        // Simulating data from the MCP Supabase query - in real app this would be an API call
        const realFeaturedProducts: FeaturedProduct[] = [
          {
            id: "352714fd-ad96-4c72-afb3-f3ebf01662a4",
            name: "Ray-Ban Aviator Classic RB3025",
            slug: "ray-ban-aviator-classic-rb3025",
            price_cents: 32000000,
            sale_price_cents: null,
            brand_name: "Ray-Ban",
            category_name: "Aviador",
            images: [
              {
                url: "https://cdn.compuoptica.co/images/rayban-aviator-classic-rb3025-front.jpg",
                alt_text: "Ray-Ban Aviator Classic RB3025 vista frontal con cristales G-15",
                image_type: "primary",
                display_order: 0
              }
            ],
            track_inventory: true,
            stock_quantity: 25,
            is_new: false,
            is_active: true
          },
          {
            id: "513dff26-5ed4-4b7b-978d-c9892bb49520",
            name: "Ray-Ban Wayfarer Classic RB2140",
            slug: "ray-ban-wayfarer-classic-rb2140",
            price_cents: 29500000,
            sale_price_cents: null,
            brand_name: "Ray-Ban",
            category_name: "Wayfarer",
            images: [
              {
                url: "https://cdn.compuoptica.co/images/rayban-wayfarer-classic-rb2140-front.jpg",
                alt_text: "Ray-Ban Wayfarer Classic RB2140 negro brillante con G-15",
                image_type: "primary",
                display_order: 0
              }
            ],
            track_inventory: true,
            stock_quantity: 32,
            is_new: false,
            is_active: true
          },
          {
            id: "747ad5a3-84d8-47de-b4f1-198a6ea35f77",
            name: "Oakley Holbrook OO9102",
            slug: "oakley-holbrook-oo9102",
            price_cents: 35000000,
            sale_price_cents: null,
            brand_name: "Oakley",
            category_name: "Deportivos",
            images: [
              {
                url: "https://cdn.compuoptica.co/images/oakley-holbrook-oo9102-front.jpg",
                alt_text: "Oakley Holbrook OO9102 vista frontal con lentes Prizm Daily",
                image_type: "primary",
                display_order: 0
              }
            ],
            track_inventory: true,
            stock_quantity: 20,
            is_new: false,
            is_active: true
          },
          {
            id: "0cc34957-9586-43db-b8a5-2a44af2f56a9",
            name: "Tom Ford Dimitry TF334",
            slug: "tom-ford-dimitry-tf334",
            price_cents: 75000000,
            sale_price_cents: null,
            brand_name: "Tom Ford",
            category_name: "Clásicas",
            images: [
              {
                url: "https://cdn.compuoptica.co/images/tomford-dimitry-tf334-front.jpg",
                alt_text: "Tom Ford Dimitry TF334 acetato premium havana oscuro",
                image_type: "primary",
                display_order: 0
              }
            ],
            track_inventory: true,
            stock_quantity: 8,
            is_new: false,
            is_active: true
          }
        ];

        setFeaturedProducts(realFeaturedProducts);
        setLoadingProducts(false);
      } catch (error) {
        console.error('Error loading featured products:', error);
        setLoadingProducts(false);
      }
    };

    loadFeaturedProducts();
  }, []);
  
  const formatPrice = (priceCents: number) => {
    const price = priceCents / 100; // Convert from cents to pesos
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
      price_cents: featuredProduct.price_cents,
      sale_price_cents: featuredProduct.sale_price_cents,
      brand: featuredProduct.brand_name,
      category: featuredProduct.category_name,
      brands: { name: featuredProduct.brand_name },
      categories: { name: featuredProduct.category_name },
      product_images: featuredProduct.images?.map(img => ({ image_url: img.url })) || [{ image_url: '/api/placeholder/300/300' }],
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
            Calidad garantizada y envío gratis en compras superiores a $200.000.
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
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-4 relative">
                <img
                  src={product.images?.[0]?.url || '/api/placeholder/300/300'}
                  alt={product.images?.[0]?.alt_text || product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                
                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                  <div className="transform translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300 flex gap-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/product/${product.id}`);
                      }}
                      className="bg-white text-gray-900 px-3 py-2 rounded-full font-semibold hover:bg-primary-600 hover:text-white transition-colors duration-200 flex items-center gap-2"
                    >
                      <EyeIcon className="h-4 w-4" />
                      Ver
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart(product);
                      }}
                      disabled={isLoading}
                      className="bg-primary-600 text-white px-3 py-2 rounded-full font-semibold hover:bg-primary-700 disabled:opacity-50 transition-colors duration-200 flex items-center gap-2"
                    >
                      <ShoppingCartIcon className="h-4 w-4" />
                      Agregar
                    </button>
                  </div>
                </div>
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
                    {formatPrice(product.sale_price_cents || product.price_cents)}
                  </span>
                  {product.sale_price_cents && (
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(product.price_cents)}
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