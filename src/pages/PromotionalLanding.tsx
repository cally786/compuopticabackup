import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  StarIcon, 
  CheckIcon, 
  ClockIcon,
  ShieldCheckIcon,
  TruckIcon,
  CreditCardIcon,
  EyeIcon,
  SunIcon,
  HeartIcon
} from '@heroicons/react/24/solid'
import { useCartStore } from '../stores/cartStore'
import { toast } from 'react-hot-toast'

// Tipos para las campañas promocionales
interface PromoProduct {
  id: string
  name: string
  originalPrice: number
  promoPrice: number
  discount: number
  image: string
  features: string[]
}

interface PromoCampaign {
  brand: string
  campaign: string
  title: string
  subtitle: string
  heroTitle: string
  heroSubtitle: string
  testimonials: {
    name: string
    text: string
    rating: number
    image: string
  }[]
  products: PromoProduct[]
  benefits: {
    icon: React.ComponentType<any>
    title: string
    description: string
  }[]
  urgency: {
    text: string
    timeLeft: string
  }
  guarantee: {
    title: string
    description: string
  }
  colors: {
    primary: string
    secondary: string
    accent: string
    background: string
  }
}

// Configuraciones de campañas promocionales
const promoCampaigns: Record<string, Record<string, PromoCampaign>> = {
  'ray-ban': {
    'verano-2025': {
      brand: 'Ray-Ban',
      campaign: 'verano-2025',
      title: 'Ray-Ban Verano 2025',
      subtitle: 'Protección UV Premium',
      heroTitle: 'Consigue tu estilo PERFECTO con Ray-Ban en menos de 30 días',
      heroSubtitle: 'Los únicos lentes que combinan estilo icónico, protección UV al 100% y la confianza de más de 80 años de experiencia',
      testimonials: [
        {
          name: 'María Fernanda García',
          text: 'Mis Ray-Ban Aviator transformaron completamente mi look. Recibo cumplidos todos los días y me siento súper segura.',
          rating: 5,
          image: '/images/testimonial-1.jpg'
        },
        {
          name: 'Carlos Rodríguez',
          text: 'Trabajo todo el día al sol y estos lentes me protegen perfectamente. Valió cada peso invertido.',
          rating: 5,
          image: '/images/testimonial-2.jpg'
        }
      ],
      products: [
        {
          id: 'rayban-aviator-classic',
          name: 'Ray-Ban Aviator Classic',
          originalPrice: 59900000, // en centavos COP
          promoPrice: 41930000,
          discount: 30,
          image: '/images/rayban-aviator.jpg',
          features: ['Protección UV 100%', 'Montura de metal premium', 'Lentes polarizadas', 'Estuche incluido']
        },
        {
          id: 'rayban-wayfarer-premium',
          name: 'Ray-Ban Wayfarer Original',
          originalPrice: 54900000, 
          promoPrice: 43920000,
          discount: 20,
          image: '/images/rayban-wayfarer.jpg',
          features: ['Diseño icónico', 'Protección UV total', 'Acetato de alta calidad', 'Garantía de por vida']
        }
      ],
      benefits: [
        {
          icon: ShieldCheckIcon,
          title: 'Protección 100% UV',
          description: 'Lentes certificados que bloquean el 100% de rayos UV dañinos'
        },
        {
          icon: StarIcon,
          title: 'Estilo Icónico',
          description: 'Diseños atemporales que nunca pasan de moda'
        },
        {
          icon: TruckIcon,
          title: 'Envío Gratis',
          description: 'Entrega gratuita en toda Colombia en 24-48 horas'
        }
      ],
      urgency: {
        text: 'Oferta válida solo por tiempo limitado',
        timeLeft: '2 días, 14 horas y 32 minutos'
      },
      guarantee: {
        title: '¿No te convence en 30 días?',
        description: 'Te devolvemos TODO tu dinero, sin preguntas'
      },
      colors: {
        primary: '#1f2937',
        secondary: '#f59e0b',
        accent: '#ef4444',
        background: 'linear-gradient(135deg, #1f2937 0%, #374151 100%)'
      }
    }
  },
  'oakley': {
    'deportivo-2025': {
      brand: 'Oakley',
      campaign: 'deportivo-2025',
      title: 'Oakley Performance 2025',
      subtitle: 'Para Atletas de Alto Rendimiento',
      heroTitle: 'Domina tu deporte con la tecnología Oakley PRIZM en menos de 7 días',
      heroSubtitle: 'Los únicos lentes deportivos con tecnología PRIZM que mejoran el contraste y la visibilidad para un rendimiento superior',
      testimonials: [
        {
          name: 'Andrés Cycling Pro',
          text: 'Con mis Oakley Radar EV veo cada detalle del terreno. Mi rendimiento mejoró 25% desde que los uso.',
          rating: 5,
          image: '/images/testimonial-oakley-1.jpg'
        }
      ],
      products: [
        {
          id: 'oakley-radar-ev',
          name: 'Oakley Radar EV Path',
          originalPrice: 89900000,
          promoPrice: 62930000,
          discount: 30,
          image: '/images/oakley-radar.jpg',
          features: ['Tecnología PRIZM', 'Montura ultra liviana', 'Resistente a impactos', 'Campo de visión ampliado']
        }
      ],
      benefits: [
        {
          icon: EyeIcon,
          title: 'Tecnología PRIZM',
          description: 'Mejora el contraste y la definición de colores para mejor rendimiento'
        },
        {
          icon: ShieldCheckIcon,
          title: 'Resistencia Extrema',
          description: 'Certificados para deportes de alto impacto'
        },
        {
          icon: SunIcon,
          title: 'Adaptación Automática',
          description: 'Se adaptan automáticamente a diferentes condiciones de luz'
        }
      ],
      urgency: {
        text: 'Solo para los primeros 50 deportistas',
        timeLeft: '1 día, 8 horas y 45 minutos'
      },
      guarantee: {
        title: '¿No mejoras tu rendimiento?',
        description: 'Devolución del 100% garantizada en 15 días'
      },
      colors: {
        primary: '#ff6600',
        secondary: '#000000',
        accent: '#ff3300',
        background: 'linear-gradient(135deg, #ff6600 0%, #ff3300 100%)'
      }
    }
  }
}

const PromotionalLanding: React.FC = () => {
  const { brand, campaign } = useParams<{ brand: string; campaign: string }>()
  const navigate = useNavigate()
  const { addItem } = useCartStore()
  
  const [timeLeft, setTimeLeft] = useState('2 días, 14 horas, 32 minutos')
  const [selectedProduct, setSelectedProduct] = useState<PromoProduct | null>(null)
  
  // Obtener configuración de la campaña
  const campaignConfig = brand && campaign ? promoCampaigns[brand]?.[campaign] : null
  
  useEffect(() => {
    if (!campaignConfig) {
      navigate('/')
      return
    }
    
    // Seleccionar primer producto por defecto
    if (campaignConfig.products.length > 0) {
      setSelectedProduct(campaignConfig.products[0])
    }
    
    // Simular countdown timer
    const timer = setInterval(() => {
      // Aquí podrías implementar un countdown real
      setTimeLeft(campaignConfig.urgency.timeLeft)
    }, 1000)
    
    return () => clearInterval(timer)
  }, [campaignConfig, navigate])
  
  if (!campaignConfig) {
    return <div>Cargando...</div>
  }
  
  const handleAddToCart = (product: PromoProduct) => {
    // Convertir el producto a formato del carrito
    const cartProduct = {
      id: product.id,
      name: product.name,
      brand: campaignConfig.brand,
      price: product.promoPrice,
      originalPrice: product.originalPrice,
      image: product.image,
      category: 'Lentes de Sol',
      inStock: true,
      description: `${product.name} - Oferta especial de ${campaignConfig.title}`,
      features: product.features,
      colors: ['Negro', 'Marrón'],
      sizes: ['Talla Única']
    }
    
    addItem(cartProduct, null, null)
    toast.success(`${product.name} agregado al carrito`)
    
    // Opcional: redirigir al checkout inmediatamente
    setTimeout(() => {
      navigate('/checkout')
    }, 1500)
  }
  
  const formatPrice = (centavos: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(centavos / 100)
  }
  
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div 
        className="relative min-h-screen flex items-center justify-center text-white px-4"
        style={{ background: campaignConfig.colors.background }}
      >
        <div className="max-w-4xl mx-auto text-center">
          {/* Urgency Banner */}
          <div className="bg-red-600 text-white px-6 py-3 rounded-full inline-block mb-8 animate-pulse">
            <ClockIcon className="w-5 h-5 inline mr-2" />
            {campaignConfig.urgency.text} - {timeLeft}
          </div>
          
          {/* Main Hero Content */}
          <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            {campaignConfig.heroTitle}
          </h1>
          
          <p className="text-xl md:text-2xl mb-8 opacity-90">
            {campaignConfig.heroSubtitle}
          </p>
          
          {/* Social Proof */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex -space-x-2">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="w-10 h-10 rounded-full bg-gray-300 border-2 border-white"></div>
              ))}
            </div>
            <div className="ml-4 text-left">
              <div className="flex items-center">
                {[1,2,3,4,5].map(i => (
                  <StarIcon key={i} className="w-5 h-5 text-yellow-400" />
                ))}
                <span className="ml-2 font-semibold">4.9/5</span>
              </div>
              <p className="text-sm opacity-80">Más de 5,000 clientes satisfechos</p>
            </div>
          </div>
          
          {/* CTA Button */}
          <button
            onClick={() => selectedProduct && handleAddToCart(selectedProduct)}
            className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-4 px-8 rounded-full text-xl transition-all transform hover:scale-105 shadow-lg"
          >
            ¡Quiero mi {campaignConfig.brand} Ahora!
          </button>
          
          <p className="text-sm mt-4 opacity-80">
            ✓ Envío GRATIS en 24-48h ✓ Garantía de devolución 30 días
          </p>
        </div>
      </div>
      
      {/* Problem Section */}
      <div className="py-16 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-8 text-gray-900">
            ¿Estás cansado de lentes que no te protegen realmente?
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <div className="text-red-500 text-5xl mb-4">😵</div>
              <h3 className="font-bold text-xl mb-3">Daño ocular por UV</h3>
              <p className="text-gray-600">El 80% de lentes baratos no bloquean correctamente los rayos UV dañinos</p>
            </div>
            
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <div className="text-red-500 text-5xl mb-4">💸</div>
              <h3 className="font-bold text-xl mb-3">Compras que no duran</h3>
              <p className="text-gray-600">Gastas dinero en lentes que se rompen o rayan en pocas semanas</p>
            </div>
            
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <div className="text-red-500 text-5xl mb-4">😤</div>
              <h3 className="font-bold text-xl mb-3">Estilo que no impresiona</h3>
              <p className="text-gray-600">Te sientes inseguro porque tus lentes no reflejan tu personalidad</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Solution Section */}
      <div className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              La solución que estabas esperando: {campaignConfig.brand}
            </h2>
            <p className="text-xl text-gray-600">
              Protección premium, estilo icónico y calidad garantizada
            </p>
          </div>
          
          {/* Benefits Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {campaignConfig.benefits.map((benefit, index) => (
              <div key={index} className="text-center">
                <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <benefit.icon className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-bold text-xl mb-3">{benefit.title}</h3>
                <p className="text-gray-600">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Products Section */}
      <div className="py-16 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Elige tu {campaignConfig.brand} perfecto
            </h2>
            <p className="text-xl text-gray-600">
              Precios especiales solo por tiempo limitado
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {campaignConfig.products.map((product, index) => (
              <div 
                key={product.id}
                className={`bg-white rounded-2xl shadow-xl overflow-hidden border-4 ${
                  selectedProduct?.id === product.id ? 'border-yellow-400' : 'border-transparent'
                } cursor-pointer transition-all hover:scale-105`}
                onClick={() => setSelectedProduct(product)}
              >
                {product.discount > 20 && (
                  <div className="bg-red-500 text-white text-center py-2 font-bold">
                    🔥 AHORRA {product.discount}% 🔥
                  </div>
                )}
                
                <div className="p-8">
                  <div className="text-center mb-6">
                    <img 
                      src={product.image} 
                      alt={product.name}
                      className="w-48 h-32 object-contain mx-auto mb-4"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/placeholder-glasses.jpg'
                      }}
                    />
                    <h3 className="text-2xl font-bold mb-2">{product.name}</h3>
                  </div>
                  
                  <div className="text-center mb-6">
                    <div className="text-gray-500 line-through text-lg">
                      {formatPrice(product.originalPrice)}
                    </div>
                    <div className="text-3xl font-bold text-green-600">
                      {formatPrice(product.promoPrice)}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Ahorras {formatPrice(product.originalPrice - product.promoPrice)}
                    </div>
                  </div>
                  
                  <div className="space-y-2 mb-6">
                    {product.features.map((feature, fIndex) => (
                      <div key={fIndex} className="flex items-center">
                        <CheckIcon className="w-5 h-5 text-green-500 mr-2" />
                        <span className="text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleAddToCart(product)
                    }}
                    className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-4 rounded-xl text-lg transition-all"
                  >
                    Comprar Ahora - {formatPrice(product.promoPrice)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Testimonials */}
      <div className="py-16 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Lo que dicen nuestros clientes
          </h2>
          
          <div className="grid md:grid-cols-2 gap-8">
            {campaignConfig.testimonials.map((testimonial, index) => (
              <div key={index} className="bg-gray-50 p-6 rounded-xl">
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <StarIcon key={i} className="w-5 h-5 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-700 mb-4 italic">"{testimonial.text}"</p>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-gray-300 rounded-full mr-3"></div>
                  <div>
                    <div className="font-semibold">{testimonial.name}</div>
                    <div className="text-sm text-gray-500">Cliente verificado</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Guarantee Section */}
      <div className="py-16 px-4 bg-green-50">
        <div className="max-w-4xl mx-auto text-center">
          <ShieldCheckIcon className="w-16 h-16 text-green-600 mx-auto mb-6" />
          <h2 className="text-3xl font-bold mb-4">{campaignConfig.guarantee.title}</h2>
          <p className="text-xl text-gray-700 mb-8">{campaignConfig.guarantee.description}</p>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="flex items-center justify-center">
              <TruckIcon className="w-8 h-8 text-green-600 mr-3" />
              <span>Envío Gratis</span>
            </div>
            <div className="flex items-center justify-center">
              <CreditCardIcon className="w-8 h-8 text-green-600 mr-3" />
              <span>Pago Seguro</span>
            </div>
            <div className="flex items-center justify-center">
              <HeartIcon className="w-8 h-8 text-green-600 mr-3" />
              <span>Garantía Total</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Final CTA */}
      <div 
        className="py-16 px-4 text-center text-white"
        style={{ background: campaignConfig.colors.background }}
      >
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            No esperes más. Tu vista lo vale.
          </h2>
          <p className="text-xl mb-8">
            Únete a miles de colombianos que ya confían en {campaignConfig.brand}
          </p>
          
          {selectedProduct && (
            <button
              onClick={() => handleAddToCart(selectedProduct)}
              className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-6 px-12 rounded-full text-2xl transition-all transform hover:scale-105 shadow-lg"
            >
              ¡Ordenar mi {selectedProduct.name} por {formatPrice(selectedProduct.promoPrice)}!
            </button>
          )}
          
          <div className="mt-6 text-sm opacity-80">
            <ClockIcon className="w-5 h-5 inline mr-2" />
            Oferta válida solo por: {timeLeft}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PromotionalLanding