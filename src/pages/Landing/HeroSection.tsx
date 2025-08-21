import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlayIcon } from '@heroicons/react/24/solid';

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className="relative bg-gradient-to-br from-primary-50 to-white overflow-hidden">
      {/* Video Background */}
      <div className="absolute inset-0 z-0">
        <video
          className="w-full h-full object-cover opacity-20"
          autoPlay
          muted
          loop
          playsInline
        >
          <source src="/Video_Interactivo_De_Gafas.mp4" type="video/mp4" />
        </video>
        {/* Overlay to ensure text readability */}
        <div className="absolute inset-0 bg-white/60"></div>
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div className="text-center lg:text-left">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
              <span className="block">Encuentra la</span>
              <span className="block text-primary-600">montura perfecta</span>
              <span className="block">a tu estilo</span>
            </h1>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8">
              <button 
                onClick={() => navigate('/catalog')}
                className="try-on-btn group"
              >
                👓 VER CATÁLOGO
                <span className="ml-2 group-hover:translate-x-1 transition-transform duration-300">→</span>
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
            {/* Main Video Container */}
            <div className="relative bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                <video
                  className="absolute top-0 left-0 w-full h-full object-cover"
                  autoPlay
                  muted
                  loop
                  playsInline
                >
                  <source src="/Video_Interactivo_De_Gafas.mp4" type="video/mp4" />
                </video>
              </div>
              
              {/* Interactive Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent flex items-end justify-center p-6">
                <div className="text-center">
                  <p className="text-white font-semibold text-lg drop-shadow-lg">Video Interactivo</p>
                  <p className="text-white/80 text-sm">Descubre nuestra tecnología</p>
                </div>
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