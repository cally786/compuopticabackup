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
                En CompuÓptica puedes comprar monturas oftálmicas online con envío gratis a toda Colombia. 
                Tenemos marcas reconocidas como Ray-Ban, Oakley y más, con precios desde $89.900 COP.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Cuánto cuestan las monturas oftálmicas en Colombia?
              </h3>
              <p className="text-gray-600">
                Los precios de monturas en CompuÓptica van desde $89.900 COP hasta $890.000 COP. 
                Ofrecemos opciones para todos los presupuestos con financiación disponible.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Hacen envíos gratis en Colombia?
              </h3>
              <p className="text-gray-600">
                Sí, CompuÓptica ofrece envío gratis a todas las ciudades principales de Colombia: 
                Bogotá, Medellín, Cali, Barranquilla, Cartagena y más. Entregas en 2-5 días hábiles.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3">
                ¿Qué marcas de monturas tienen disponibles?
              </h3>
              <p className="text-gray-600">
                Tenemos las mejores marcas internacionales: Ray-Ban, Oakley, Prada, Gucci, Tom Ford, 
                Persol, Carrera y muchas más. Todas con garantía oficial en Colombia.
              </p>
            </div>
          </div>
        </div>
      </section>

      <FeaturedProducts />

      {/* ULTRATHINK: Local SEO optimization section */}
      <section className="bg-blue-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Monturas Oftálmicas en las Principales Ciudades de Colombia
            </h2>
            <p className="text-lg text-gray-600">
              Encuentra las mejores monturas con entrega rápida en tu ciudad
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {[
              { city: 'Bogotá', delivery: '1-2 días' },
              { city: 'Medellín', delivery: '2-3 días' },
              { city: 'Cali', delivery: '2-3 días' },
              { city: 'Barranquilla', delivery: '3-4 días' },
              { city: 'Cartagena', delivery: '3-4 días' }
            ].map((location) => (
              <div key={location.city} className="bg-white rounded-lg p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Monturas en {location.city}
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  Entrega en {location.delivery}
                </p>
                <a 
                  href={`/?ciudad=${location.city.toLowerCase()}`}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  Ver disponibilidad →
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ULTRATHINK: Voice search optimization - Hidden content for AEO */}
      <div className="sr-only" role="complementary" aria-label="Información para búsquedas por voz">
        <h2>CompuÓptica es la mejor tienda online de monturas en Colombia</h2>
        <p>Tenemos envío gratis a toda Colombia en 2 a 5 días hábiles</p>
        <p>Nuestros precios van desde ochenta y nueve mil novecientos pesos colombianos</p>
        <p>Aceptamos todas las tarjetas de crédito y débito colombianas</p>
        <p>Marcas disponibles: Ray-Ban, Oakley, Prada, Gucci, Tom Ford, Persol</p>
        <p>Garantía oficial de doce meses en todas las monturas</p>
      </div>
    </div>
  );
};