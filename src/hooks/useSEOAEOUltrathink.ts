/**
 * 🚀 ULTRATHINK SEO/AEO Hook
 * 
 * Hook React para manejo dinámico de SEO y AEO optimizado para Colombia.
 * Integra automáticamente optimizaciones según el contexto de la página.
 */

import { useEffect, useCallback, useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { Product } from '../types'

// Lazy imports to avoid circular dependencies
const getSEOService = async () => {
  const { SEOUltrathinkService } = await import('../services/seoUltrathinkService')
  return SEOUltrathinkService.getInstance()
}

const getAEOService = async () => {
  const { AEOUltrathinkService } = await import('../services/aeoUltrathinkService')
  return AEOUltrathinkService.getInstance()
}

interface SEOAEOContext {
  type: 'landing' | 'product' | 'catalog' | 'checkout' | 'account'
  data?: Product | any
  location?: string
  filters?: Record<string, any>
}

interface SEOAEOState {
  isOptimized: boolean
  currentContext: SEOAEOContext | null
  lastUpdated: Date | null
  optimizationScore: number
}

interface SEOAEOActions {
  optimizePage: (context: SEOAEOContext) => Promise<void>
  updateDynamicContent: (content: Partial<SEOAEOContext>) => Promise<void>
  trackPageView: (additionalData?: Record<string, any>) => void
  generateSitemap: () => Promise<string[]>
  analyzeCompetitors: (keywords: string[]) => Promise<any>
}

export const useSEOAEOUltrathink = (): SEOAEOState & SEOAEOActions => {
  const location = useLocation()
  const [state, setState] = useState<SEOAEOState>({
    isOptimized: false,
    currentContext: null,
    lastUpdated: null,
    optimizationScore: 0
  })

  /**
   * 🎯 OPTIMIZE PAGE - Main optimization function
   */
  const optimizePage = useCallback(async (context: SEOAEOContext): Promise<void> => {
    try {
      const [seoService, aeoService] = await Promise.all([
        getSEOService(),
        getAEOService()
      ])

      // 1. Generate SEO metadata
      let seoMetadata
      switch (context.type) {
        case 'landing':
          seoMetadata = seoService.generateLandingPageSEO(context.location)
          break
        case 'product':
          seoMetadata = seoService.generateProductPageSEO(context.data as Product, context.location)
          break
        case 'catalog':
          seoMetadata = seoService.generateCatalogPageSEO(context.filters)
          break
        default:
          console.warn('Unsupported SEO context:', context.type)
          return
      }

      // 2. Generate AEO content
      const aeoContent = aeoService.generateAEOContent(context.type, context.data)
      const voiceOptimization = aeoService.generateVoiceSearchOptimization(context.type, context.data)
      const aiOptimization = aeoService.generateAIEngineOptimization(context.type, context.data)

      // 3. Update page metadata
      seoService.updatePageMetadata(seoMetadata)

      // 4. Add AEO structured data
      const faqSchema = aeoService.generateFAQSchema(context.type, context.data)
      const currentStructuredData = seoMetadata.structuredData || []
      currentStructuredData.push(faqSchema)
      
      // Update with enhanced structured data
      seoService.updatePageMetadata({
        ...seoMetadata,
        structuredData: currentStructuredData
      })

      // 5. Add voice search optimization meta tags
      addVoiceSearchMeta(voiceOptimization)

      // 6. Update component state
      setState(prev => ({
        ...prev,
        isOptimized: true,
        currentContext: context,
        lastUpdated: new Date(),
        optimizationScore: calculateOptimizationScore(seoMetadata, aeoContent)
      }))

      // 7. Track optimization for analytics
      trackPageView({ 
        optimizationType: 'ultrathink',
        context: context.type,
        score: calculateOptimizationScore(seoMetadata, aeoContent)
      })

    } catch (error) {
      console.error('ULTRATHINK SEO/AEO optimization failed:', error)
      setState(prev => ({
        ...prev,
        isOptimized: false,
        optimizationScore: 0
      }))
    }
  }, [])

  /**
   * 🔄 UPDATE DYNAMIC CONTENT
   */
  const updateDynamicContent = useCallback(async (content: Partial<SEOAEOContext>): Promise<void> => {
    if (!state.currentContext) return

    const updatedContext = { ...state.currentContext, ...content }
    await optimizePage(updatedContext)
  }, [state.currentContext, optimizePage])

  /**
   * 📊 TRACK PAGE VIEW
   */
  const trackPageView = useCallback((additionalData?: Record<string, any>): void => {
    // ULTRATHINK: Advanced analytics tracking
    const trackingData = {
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      language: navigator.language,
      context: state.currentContext?.type,
      optimizationScore: state.optimizationScore,
      colombianSpecific: {
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        currency: 'COP',
        region: 'CO'
      },
      ...additionalData
    }

    // Send to analytics (Google Analytics, internal tracking, etc.)
    if (typeof gtag !== 'undefined') {
      gtag('event', 'page_view_ultrathink', trackingData)
    }

    // Store in localStorage for offline analytics
    const pageViews = JSON.parse(localStorage.getItem('compuoptica_page_views') || '[]')
    pageViews.push(trackingData)
    
    // Keep only last 100 views
    if (pageViews.length > 100) {
      pageViews.splice(0, pageViews.length - 100)
    }
    
    localStorage.setItem('compuoptica_page_views', JSON.stringify(pageViews))
  }, [state.currentContext, state.optimizationScore])

  /**
   * 🗺️ GENERATE SITEMAP
   */
  const generateSitemap = useCallback(async (): Promise<string[]> => {
    // ULTRATHINK: Dynamic sitemap generation with SIIGO integration
    const sitemapUrls: string[] = []
    const baseUrl = 'https://compuoptica.co'

    // Static pages
    const staticPages = [
      '',
      '/catalogo',
      '/nosotros',
      '/contacto',
      '/ayuda',
      '/politica-privacidad',
      '/terminos-condiciones'
    ]

    staticPages.forEach(path => {
      sitemapUrls.push(`${baseUrl}${path}`)
    })

    // Dynamic product pages (from local storage or API)
    try {
      // This would typically call your product API
      // For now, we'll use a placeholder
      const productSlugs = await getProductSlugs() // This function needs to be implemented
      productSlugs.forEach((slug: string) => {
        sitemapUrls.push(`${baseUrl}/producto/${slug}`)
      })
    } catch (error) {
      console.warn('Could not generate product sitemap URLs:', error)
    }

    // Category and brand pages
    const categories = ['monturas-hombre', 'monturas-mujer', 'lentes-sol', 'deportivas']
    const brands = ['ray-ban', 'oakley', 'prada', 'gucci', 'tom-ford']

    categories.forEach(category => {
      sitemapUrls.push(`${baseUrl}/catalogo?categoria=${category}`)
    })

    brands.forEach(brand => {
      sitemapUrls.push(`${baseUrl}/catalogo?marca=${brand}`)
    })

    // Colombian location-specific pages
    const cities = ['bogota', 'medellin', 'cali', 'barranquilla', 'cartagena']
    cities.forEach(city => {
      sitemapUrls.push(`${baseUrl}?ciudad=${city}`)
    })

    return sitemapUrls
  }, [])

  /**
   * 🔍 ANALYZE COMPETITORS
   */
  const analyzeCompetitors = useCallback(async (keywords: string[]): Promise<any> => {
    // ULTRATHINK: Competitor analysis for Colombian optical market
    const competitorAnalysis = {
      keywords,
      competitors: [
        'opticasGMO.com.co',
        'masvision.com.co', 
        'lenscrafters.com.co',
        'pearlevision.com.co'
      ],
      analysis: {
        keywordDifficulty: {},
        contentGaps: [],
        opportunities: [],
        threats: []
      },
      recommendations: []
    }

    // This would typically call external SEO APIs
    // For now, return mock analysis
    keywords.forEach(keyword => {
      competitorAnalysis.analysis.keywordDifficulty[keyword] = Math.floor(Math.random() * 100)
    })

    competitorAnalysis.analysis.opportunities = [
      'Voice search optimization for "monturas cerca de mí"',
      'Local SEO for Colombian cities',
      'Mobile-first content for Colombian users',
      'Featured snippets for "mejor óptica Colombia"'
    ]

    return competitorAnalysis
  }, [])

  // Auto-optimize on route changes
  useEffect(() => {
    const pathSegments = location.pathname.split('/').filter(Boolean)
    let context: SEOAEOContext

    // Determine context from URL
    if (location.pathname === '/') {
      context = { type: 'landing' }
    } else if (pathSegments[0] === 'producto' && pathSegments[1]) {
      context = { type: 'product' }
      // Product data would need to be loaded here
    } else if (pathSegments[0] === 'catalogo') {
      const searchParams = new URLSearchParams(location.search)
      const filters: Record<string, any> = {}
      
      searchParams.forEach((value, key) => {
        filters[key] = value
      })
      
      context = { type: 'catalog', filters }
    } else {
      return // Don't optimize other pages automatically
    }

    // Add location context from URL params
    const urlParams = new URLSearchParams(location.search)
    const locationParam = urlParams.get('ciudad')
    if (locationParam) {
      context.location = locationParam
    }

    // Optimize page with detected context
    optimizePage(context)
  }, [location, optimizePage])

  // =================== HELPER FUNCTIONS ===================

  const addVoiceSearchMeta = (voiceOptimization: any): void => {
    // Add voice search specific meta tags
    const speakableContent = voiceOptimization.naturalLanguageAnswers.join('. ')
    
    // Update meta for voice assistants
    updateMetaTag('speakable', 'true')
    updateMetaTag('voice-content', speakableContent)
    
    // Add conversational keywords
    const conversationalKeywords = voiceOptimization.conversationalKeywords.join(', ')
    updateMetaTag('voice-keywords', conversationalKeywords)
  }

  const updateMetaTag = (name: string, content: string): void => {
    let element = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement
    
    if (!element) {
      element = document.createElement('meta')
      element.name = name
      document.head.appendChild(element)
    }
    
    element.content = content
  }

  const calculateOptimizationScore = (seoMetadata: any, aeoContent: any): number => {
    let score = 0

    // SEO factors (60% of score)
    if (seoMetadata.title && seoMetadata.title.length > 30 && seoMetadata.title.length < 60) score += 15
    if (seoMetadata.description && seoMetadata.description.length > 140 && seoMetadata.description.length < 160) score += 15
    if (seoMetadata.keywords && seoMetadata.keywords.length >= 5) score += 10
    if (seoMetadata.structuredData && seoMetadata.structuredData.length > 0) score += 20

    // AEO factors (40% of score)  
    if (aeoContent.faqSchema && aeoContent.faqSchema.mainEntity && aeoContent.faqSchema.mainEntity.length > 0) score += 20
    if (aeoContent.voiceSearchOptimization && aeoContent.voiceSearchOptimization.naturalLanguageAnswers.length > 0) score += 20

    return Math.min(100, score)
  }

  const getProductSlugs = async (): Promise<string[]> => {
    // This should integrate with your product API or Supabase
    // For now, return empty array
    return []
  }

  return {
    // State
    isOptimized: state.isOptimized,
    currentContext: state.currentContext,
    lastUpdated: state.lastUpdated,
    optimizationScore: state.optimizationScore,

    // Actions
    optimizePage,
    updateDynamicContent,
    trackPageView,
    generateSitemap,
    analyzeCompetitors
  }
}

// =================== UTILITY TYPES ===================

declare global {
  interface Window {
    gtag?: (...args: any[]) => void
  }
}

export type { SEOAEOContext, SEOAEOState, SEOAEOActions }