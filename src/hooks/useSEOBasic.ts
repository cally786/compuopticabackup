/**
 * 🔍 Basic SEO Hook
 * 
 * Hook simplificado para SEO básico mientras se resuelven problemas de import.
 */

import { useEffect, useCallback, useState } from 'react'
import { useLocation } from 'react-router-dom'

interface BasicSEOState {
  isOptimized: boolean
  lastUpdated: Date | null
}

interface BasicSEOActions {
  optimizePage: (context: { type: string; data?: any; location?: string }) => Promise<void>
  trackPageView: (data?: Record<string, any>) => void
}

export const useSEOBasic = (): BasicSEOState & BasicSEOActions => {
  const location = useLocation()
  const [state, setState] = useState<BasicSEOState>({
    isOptimized: false,
    lastUpdated: null
  })

  const optimizePage = useCallback(async (context: { type: string; data?: any; location?: string }) => {
    try {
      // Basic SEO optimization without complex services
      
      // Update title based on context
      let title = 'CompuÓptica - Monturas y Lentes Oftálmicos Colombia'
      
      if (context.type === 'product' && context.data) {
        title = `${context.data.name} - CompuÓptica`
      } else if (context.type === 'catalog') {
        title = 'Catálogo de Monturas - CompuÓptica'
      }
      
      if (context.location) {
        title = title.replace('Colombia', context.location)
      }
      
      document.title = title

      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]') as HTMLMetaElement
      if (metaDescription) {
        let description = 'Descubre la mejor selección de monturas y lentes oftálmicos en Colombia'
        
        if (context.type === 'product' && context.data) {
          description = `${context.data.name} con envío gratis. Compra online en CompuÓptica Colombia.`
        }
        
        if (context.location) {
          description = description.replace('Colombia', context.location)
        }
        
        metaDescription.content = description
      }

      setState(prev => ({
        ...prev,
        isOptimized: true,
        lastUpdated: new Date()
      }))

    } catch (error) {
      console.error('Basic SEO optimization failed:', error)
      setState(prev => ({
        ...prev,
        isOptimized: false
      }))
    }
  }, [])

  const trackPageView = useCallback((data?: Record<string, any>) => {
    // Basic analytics tracking
    if (typeof gtag !== 'undefined') {
      gtag('event', 'page_view', {
        page_title: document.title,
        page_location: window.location.href,
        ...data
      })
    }

    // Store in localStorage for offline analysis
    const pageViews = JSON.parse(localStorage.getItem('compuoptica_basic_analytics') || '[]')
    pageViews.push({
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      ...data
    })
    
    // Keep only last 50 views
    if (pageViews.length > 50) {
      pageViews.splice(0, pageViews.length - 50)
    }
    
    localStorage.setItem('compuoptica_basic_analytics', JSON.stringify(pageViews))
  }, [])

  return {
    isOptimized: state.isOptimized,
    lastUpdated: state.lastUpdated,
    optimizePage,
    trackPageView
  }
}

// Global gtag declaration
declare global {
  interface Window {
    gtag?: (...args: any[]) => void
  }
}