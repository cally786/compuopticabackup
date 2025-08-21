import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HeroSection } from './HeroSection';
import { FeaturedProducts } from './FeaturedProducts';
import { useSEOBasic } from '../../hooks/useSEOBasic';

export const LandingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  
  const { 
    optimizePage, 
    isOptimized,
    trackPageView 
  } = useSEOBasic();

  // Basic SEO optimization for landing page
  useEffect(() => {
    const cityParam = searchParams.get('ciudad');
    const locationContext = cityParam && ['bogota', 'medellin', 'cali', 'barranquilla', 'cartagena'].includes(cityParam.toLowerCase()) 
      ? cityParam.charAt(0).toUpperCase() + cityParam.slice(1).toLowerCase()
      : undefined;

    optimizePage({
      type: 'landing',
      location: locationContext
    });

    // Track page view with location context
    trackPageView({
      page: 'landing',
      location: locationContext,
      source: 'organic'
    });
  }, [searchParams, optimizePage, trackPageView]);

  return (
    <div className="min-h-screen">

      <HeroSection />
      
      {/* ULTRATHINK: AEO-optimized FAQ section for voice search */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Preguntas Frecuentes sobre Monturas en Colombia
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Encuentra respuestas rápidas a las preguntas más comunes sobre nuestras monturas oftálmicas
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* FAQ items optimized for featured snippets */}
            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Dónde puedo comprar monturas oftálmicas en Colombia?
              </h3>
              <p className="text-gray-600">
                En Lunara puedes comprar monturas oftálmicas online con envío gratuito después de 200 mil pesos en compra. 
                Tenemos marcas reconocidas como Ray-Ban, Oakley y más, con precios que inician desde 190 mil pesos.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Cuánto cuestan las monturas oftálmicas?
              </h3>
              <p className="text-gray-600">
                Nuestras monturas empiezan desde 190 mil pesos más el valor del lente.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Hacen envíos gratuitos en Colombia?
              </h3>
              <p className="text-gray-600">
                Sí, Lunara ofrece envíos gratuitos a todas las ciudades principales de Colombia—Bogotá, Medellín, Cali, Barranquilla, Cartagena y más—siempre y cuando la compra supere los 200 mil pesos.
              </p>
            </div>

          </div>
        </div>
      </section>

      <FeaturedProducts />

      {/* Physical Stores Section removed per rebrand requirements */}

      {/* ULTRATHINK: Voice search optimization - Hidden content for AEO */}
      <div className="sr-only" role="complementary" aria-label="Información para búsquedas por voz">
        <h2>LUNARA es la mejor tienda online de monturas en Colombia</h2>
        <p>Tenemos envíos a toda Colombia en 2 a 5 días hábiles</p>
        <p>Nuestros precios son accesibles para todos los presupuestos</p>
        <p>Aceptamos todas las tarjetas de crédito y débito colombianas</p>
        <p>Marcas disponibles: Ray-Ban, Oakley, Prada, Gucci, Tom Ford, Persol</p>
        <p>Garantía oficial de doce meses en todas las monturas</p>
      </div>
    </div>
  );
};
