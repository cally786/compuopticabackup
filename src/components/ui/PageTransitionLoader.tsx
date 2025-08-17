import React, { useState, useEffect } from 'react'
import { useNavigation } from 'react-router-dom'

export const PageTransitionLoader: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [loadingText, setLoadingText] = useState('Cargando...')

  useEffect(() => {
    // Simulate page transition detection
    const handleRouteChange = () => {
      setIsLoading(true)
      setLoadingText('Cargando página...')
      
      // Auto-hide after reasonable time
      const timeout = setTimeout(() => {
        setIsLoading(false)
      }, 2000)
      
      return () => clearTimeout(timeout)
    }

    // Listen for navigation events
    const handlePopState = () => {
      handleRouteChange()
    }

    // Override fetch to detect async operations
    const originalFetch = window.fetch
    window.fetch = (...args) => {
      if (args[0]?.toString().includes('supabase')) {
        setIsLoading(true)
        setLoadingText('Procesando datos...')
      }
      
      return originalFetch(...args).finally(() => {
        setTimeout(() => setIsLoading(false), 500)
      })
    }

    window.addEventListener('popstate', handlePopState)
    
    return () => {
      window.removeEventListener('popstate', handlePopState)
      window.fetch = originalFetch
    }
  }, [])

  // Auto-hide when location changes
  useEffect(() => {
    const currentPath = window.location.pathname
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [])

  if (!isLoading) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 flex items-center gap-4 shadow-xl">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <div>
          <p className="font-semibold text-gray-900">{loadingText}</p>
          <p className="text-sm text-gray-600">Por favor espera...</p>
        </div>
      </div>
    </div>
  )
}

// Hook personalizado para controlar loading manualmente
export const usePageLoader = () => {
  const [isLoading, setIsLoading] = useState(false)

  const showLoader = (text = 'Cargando...') => {
    setIsLoading(true)
    // Auto-hide after 10 seconds max
    setTimeout(() => setIsLoading(false), 10000)
  }

  const hideLoader = () => {
    setIsLoading(false)
  }

  return {
    isLoading,
    showLoader,
    hideLoader,
    LoaderComponent: () => isLoading ? (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 flex items-center gap-4 shadow-xl">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <div>
            <p className="font-semibold text-gray-900">Cargando...</p>
            <p className="text-sm text-gray-600">Por favor espera...</p>
          </div>
        </div>
      </div>
    ) : null
  }
}