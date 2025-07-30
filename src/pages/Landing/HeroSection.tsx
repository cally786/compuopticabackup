import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlayIcon } from '@heroicons/react/24/solid';

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className="relative bg-gradient-to-br from-primary-50 to-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div className="text-center lg:text-left">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
              <span className="block">Encuentra las</span>
              <span className="block text-primary-600">monturas perfectas</span>
              <span className="block">para tu estilo</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Descubre nuestra amplia colección de lentes graduados y de sol con 
              <span className="font-semibold text-primary-600"> envío gratis</span>. 
              Calidad garantizada y precios increíbles.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8">
              <button 
                onClick={() => navigate('/catalog')}
                className="try-on-btn group"
              >
                👓 VER CATÁLOGO
                <span className="ml-2 group-hover:translate-x-1 transition-transform duration-300">→</span>
              </button>
              <button 
                onClick={() => navigate('/catalog')}
                className="btn-secondary flex items-center justify-center"
              >
                <PlayIcon className="h-5 w-5 mr-2" />
                Explorar
              </button>
            </div>

            {/* Social Proof */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-6 text-sm text-gray-600">
              <div className="flex items-center">
                <div className="flex -space-x-2 mr-3">
                  <img className="w-8 h-8 rounded-full border-2 border-white" src="/api/placeholder/32/32" alt="Usuario" />
                  <img className="w-8 h-8 rounded-full border-2 border-white" src="/api/placeholder/32/32" alt="Usuario" />
                  <img className="w-8 h-8 rounded-full border-2 border-white" src="/api/placeholder/32/32" alt="Usuario" />
                  <div className="w-8 h-8 rounded-full border-2 border-white bg-primary-600 flex items-center justify-center text-white text-xs font-semibold">
                    +50
                  </div>
                </div>
                <span>Clientes satisfechos hoy</span>
              </div>
              <div className="flex items-center">
                <span className="text-yellow-400 mr-1">★★★★★</span>
                <span>4.9/5 en reseñas</span>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative">
            {/* Main Image/Video Container */}
            <div className="relative bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="aspect-w-16 aspect-h-12 bg-gradient-to-br from-gray-100 to-gray-200">
                {/* Placeholder for hero video/image */}
                <div className="flex items-center justify-center">
                  <div className="text-center p-8">
                    <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-3xl">👓</span>
                    </div>
                    <p className="text-gray-600 font-medium">Catálogo de Monturas</p>
                    <p className="text-sm text-gray-500 mt-2">Explora nuestra colección</p>
                  </div>
                </div>
              </div>
              
              {/* Play Button Overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <button className="w-16 h-16 bg-primary-600 hover:bg-primary-700 rounded-full flex items-center justify-center shadow-lg transform hover:scale-110 transition-all duration-300">
                  <PlayIcon className="h-8 w-8 text-white ml-1" />
                </button>
              </div>
            </div>

            {/* Floating Elements */}
            <div className="absolute -top-4 -right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold animate-pulse">
              ✨ NUEVO
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white shadow-lg rounded-lg p-3 border border-gray-100">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-gray-700">Live ahora</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Background Decorations */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-primary-100 rounded-full opacity-20"></div>
      <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-24 h-24 bg-primary-200 rounded-full opacity-30"></div>
    </section>
  );
};