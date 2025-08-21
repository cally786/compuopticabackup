// Performance optimization utilities for CompuÓptica
// Optimized for Colombian market with variable connectivity

// Image optimization and lazy loading
export interface ImageOptimizationOptions {
  quality?: number
  format?: 'webp' | 'avif' | 'jpg' | 'png'
  sizes?: string
  loading?: 'lazy' | 'eager'
  priority?: boolean
  placeholder?: 'blur' | 'empty'
}

// Performance monitoring interface
export interface PerformanceMetrics {
  fcp: number // First Contentful Paint
  lcp: number // Largest Contentful Paint
  fid: number // First Input Delay
  cls: number // Cumulative Layout Shift
  ttfb: number // Time to First Byte
  navigationTiming: PerformanceNavigationTiming
  timestamp: number
}

// Cache configuration
export interface CacheConfig {
  maxAge: number
  staleWhileRevalidate: number
  cacheVersion: string
}

class PerformanceOptimizer {
  private observer: IntersectionObserver | null = null
  private performanceMetrics: PerformanceMetrics[] = []
  private cacheConfig: CacheConfig = {
    maxAge: 3600000, // 1 hour
    staleWhileRevalidate: 86400000, // 24 hours
    cacheVersion: 'v1.0.0'
  }
  private isDevelopment: boolean = false
  private isInitialized: boolean = false

  constructor() {
    this.isDevelopment = this.detectDevelopmentMode()
    // Initialize with error handling for all environments
    try {
      this.initializePerformanceMonitoring()
      this.setupImageLazyLoading()
      this.preloadCriticalResources()
    } catch (error) {
      console.error('Performance optimizer initialization failed:', error)
    }
  }

  // Detect if running in development mode
  private detectDevelopmentMode(): boolean {
    return typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.port === '5173' ||
      window.location.port === '3000' ||
      // @ts-ignore
      import.meta?.env?.DEV === true
    )
  }

  // Initialize Web Vitals monitoring
  private initializePerformanceMonitoring(): void {
    if (typeof window === 'undefined') return

    // Monitor Core Web Vitals
    this.observeLCP()
    this.observeFID()
    this.observeCLS()
    this.observeFCP()
    this.observeTTFB()

    // Set up performance observer for navigation timing
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'navigation') {
            this.recordNavigationTiming(entry as PerformanceNavigationTiming)
          }
        }
      })
      observer.observe({ entryTypes: ['navigation'] })
    }
  }

  // Observe Largest Contentful Paint
  private observeLCP(): void {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1] as any
        
        if (lastEntry) {
          this.recordMetric('lcp', lastEntry.startTime)
          
          // Colombian market optimization: warn if LCP > 4s
          if (lastEntry.startTime > 4000) {
            console.warn('⚠️ LCP performance issue detected:', lastEntry.startTime + 'ms')
            this.suggestOptimizations('lcp', lastEntry.startTime)
          }
        }
      })
      observer.observe({ entryTypes: ['largest-contentful-paint'] })
    }
  }

  // Observe First Input Delay
  private observeFID(): void {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const fidEntry = entry as any
          this.recordMetric('fid', fidEntry.processingStart - fidEntry.startTime)
          
          // Colombian market: warn if FID > 300ms
          const fid = fidEntry.processingStart - fidEntry.startTime
          if (fid > 300) {
            console.warn('⚠️ FID performance issue detected:', fid + 'ms')
            this.suggestOptimizations('fid', fid)
          }
        }
      })
      observer.observe({ entryTypes: ['first-input'] })
    }
  }

  // Observe Cumulative Layout Shift
  private observeCLS(): void {
    if ('PerformanceObserver' in window) {
      let clsValue = 0
      let lastReportTime = Date.now()
      
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const layoutShift = entry as any
          if (!layoutShift.hadRecentInput) {
            clsValue += layoutShift.value
          }
        }
        
        // Only report CLS every 5 seconds and reset value to prevent infinite accumulation
        const now = Date.now()
        if (now - lastReportTime > 5000) {
          this.recordMetric('cls', clsValue)
          
          // Warn if CLS is problematic (> 0.25) but throttle warnings
          if (clsValue > 0.25) {
            console.warn('⚠️ CLS performance issue detected:', clsValue)
            this.suggestOptimizations('cls', clsValue)
          }
          
          // Reset values to prevent infinite accumulation
          clsValue = 0
          lastReportTime = now
        }
      })
      observer.observe({ entryTypes: ['layout-shift'] })
    }
  }

  // Observe First Contentful Paint
  private observeFCP(): void {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.recordMetric('fcp', entry.startTime)
          
          // Colombian market: warn if FCP > 3s
          if (entry.startTime > 3000) {
            console.warn('⚠️ FCP performance issue detected:', entry.startTime + 'ms')
            this.suggestOptimizations('fcp', entry.startTime)
          }
        }
      })
      observer.observe({ entryTypes: ['paint'] })
    }
  }

  // Observe Time to First Byte
  private observeTTFB(): void {
    if (typeof window !== 'undefined' && 'performance' in window) {
      const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      if (navigationTiming) {
        const ttfb = navigationTiming.responseStart - navigationTiming.requestStart
        this.recordMetric('ttfb', ttfb)
        
        // Colombian market: warn if TTFB > 1.5s
        if (ttfb > 1500) {
          console.warn('⚠️ TTFB performance issue detected:', ttfb + 'ms')
          this.suggestOptimizations('ttfb', ttfb)
        }
      }
    }
  }

  // Record performance metrics
  private recordMetric(type: keyof PerformanceMetrics, value: number): void {
    const timestamp = Date.now()
    
    // Log performance metrics with throttling to prevent spam
    // Log con debug logger para Docker
    import('../utils/debugLogger').then(({ dockerLog }) => {
      dockerLog('performance', `📊 Performance: ${type.toUpperCase()} = ${Math.round(value)}ms`, {
        metric: type,
        value: Math.round(value),
        timestamp: timestamp
      });
    });
    
    // Store in local array for analysis
    const existingMetric = this.performanceMetrics.find(m => Math.abs(m.timestamp - timestamp) < 1000)
    if (existingMetric) {
      existingMetric[type] = value
    } else {
      this.performanceMetrics.push({
        [type]: value,
        timestamp
      } as any)
      
      // Keep only last 10 entries to prevent memory leaks
      if (this.performanceMetrics.length > 10) {
        this.performanceMetrics = this.performanceMetrics.slice(-10)
      }
    }

    // Send to analytics with error handling
    try {
      this.sendToAnalytics(type, value, timestamp)
    } catch (error) {
      console.error('Analytics send failed:', error)
    }
  }

  // Record navigation timing
  private recordNavigationTiming(timing: PerformanceNavigationTiming): void {
    const metrics = {
      dns: timing.domainLookupEnd - timing.domainLookupStart,
      tcp: timing.connectEnd - timing.connectStart,
      tls: timing.connectEnd - timing.secureConnectionStart,
      ttfb: timing.responseStart - timing.requestStart,
      download: timing.responseEnd - timing.responseStart,
      domParsing: timing.domContentLoadedEventStart - timing.responseEnd,
      resourceLoading: timing.loadEventStart - timing.domContentLoadedEventStart
    }

    // Log navigation timing with throttling
    console.log('🚀 Navigation Timing:', metrics)
  }

  // Send metrics to analytics service
  private sendToAnalytics(metric: string, value: number, timestamp: number): void {
    // In real implementation, send to Google Analytics, DataDog, etc.
    if (typeof window !== 'undefined' && 'gtag' in window) {
      (window as any).gtag('event', 'performance_metric', {
        metric_name: metric,
        metric_value: Math.round(value),
        custom_parameter: 'compuoptica_performance'
      })
    }
  }

  // Suggest optimizations based on metrics
  private suggestOptimizations(metric: string, value: number): void {
    const suggestions: Record<string, string[]> = {
      lcp: [
        'Optimize images with WebP format and proper sizing',
        'Implement critical CSS inlining',
        'Use CDN for faster content delivery',
        'Preload critical resources',
        'Optimize server response time'
      ],
      fid: [
        'Break up long JavaScript tasks',
        'Use code splitting for better chunk loading',
        'Implement service worker for background processing',
        'Defer non-critical JavaScript',
        'Optimize third-party scripts'
      ],
      cls: [
        'Add size attributes to images and videos',
        'Reserve space for dynamic content',
        'Avoid inserting new content above existing content',
        'Use transform animations instead of changing layout properties'
      ],
      fcp: [
        'Inline critical CSS',
        'Minimize render-blocking resources',
        'Optimize web fonts loading',
        'Use efficient image formats'
      ],
      ttfb: [
        'Optimize server performance',
        'Use CDN for static assets',
        'Implement proper caching headers',
        'Optimize database queries'
      ]
    }

    console.log(`💡 Optimization suggestions for ${metric}:`)
    suggestions[metric]?.forEach((suggestion, index) => {
      console.log(`   ${index + 1}. ${suggestion}`)
    })
  }

  // Setup image lazy loading with Intersection Observer
  private setupImageLazyLoading(): void {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement
          this.loadImage(img)
          this.observer?.unobserve(img)
        }
      })
    }, {
      rootMargin: '50px 0px', // Load images 50px before they enter viewport
      threshold: 0.01
    })

    // Observe all lazy images
    document.querySelectorAll('img[data-src]').forEach((img) => {
      this.observer?.observe(img)
    })
  }

  // Load image with optimization
  private loadImage(img: HTMLImageElement): void {
    const src = img.dataset.src
    const srcset = img.dataset.srcset
    
    if (src) {
      // Create optimized image URL
      const optimizedSrc = this.getOptimizedImageUrl(src, {
        quality: 85,
        format: this.supportsWebP() ? 'webp' : 'jpg'
      })

      img.src = optimizedSrc
      if (srcset) {
        img.srcset = srcset
      }
      
      img.classList.remove('lazy')
      img.classList.add('loaded')

      // Remove data attributes
      delete img.dataset.src
      delete img.dataset.srcset
    }
  }

  // Generate optimized image URL
  public getOptimizedImageUrl(src: string, options: ImageOptimizationOptions = {}): string {
    const {
      quality = 85,
      format = 'webp',
      sizes = '100vw'
    } = options

    // For Colombian market, prioritize compression and modern formats
    if (src.includes('cdn.compuoptica.co')) {
      const url = new URL(src)
      url.searchParams.set('quality', quality.toString())
      url.searchParams.set('format', format)
      url.searchParams.set('auto', 'compress')
      return url.toString()
    }

    return src
  }

  // Check WebP support
  private supportsWebP(): boolean {
    if (typeof window === 'undefined') return false
    
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0
  }

  // Preload critical resources
  private preloadCriticalResources(): void {
    if (typeof window === 'undefined') return

    const criticalResources = [
      { href: '/fonts/inter-var.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
      { href: '/images/logo.webp', as: 'image' },
      // Add more critical resources
    ]

    criticalResources.forEach(async (resource) => {
      try {
        // Check if resource exists before preloading
        const response = await fetch(resource.href, { method: 'HEAD' })
        if (response.ok) {
          const link = document.createElement('link')
          link.rel = 'preload'
          link.href = resource.href
          link.as = resource.as
          if (resource.type) link.type = resource.type
          if (resource.crossorigin) link.crossOrigin = resource.crossorigin
          document.head.appendChild(link)
          
          console.log(`✅ Preloaded critical resource: ${resource.href}`)
        } else {
          console.warn(`⚠️ Critical resource not found, skipping preload: ${resource.href}`)
        }
      } catch (error) {
        console.warn(`⚠️ Could not check resource availability: ${resource.href}`, error)
      }
    })
  }

  // Cache management with Service Worker - TEMPORARILY DISABLED FOR DEBUGGING
  public async setupCaching(): Promise<void> {
    console.log('🔧 setupCaching() temporarily disabled for debugging - Service Worker not registered')
    return
    
    /* DISABLED FOR DEBUGGING
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

    try {
      const registration = await navigator.serviceWorker.register('/sw.js')
      console.log('✅ Service Worker registered:', registration)

      // Update cache version if needed
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('🔄 New version available - refresh to update')
              // Show update notification to user
              this.showUpdateNotification()
            }
          })
        }
      })
    } catch (error) {
      console.warn('Service Worker registration failed:', error)
    }
    */
  }

  // Show update notification - TEMPORARILY DISABLED FOR DEBUGGING
  private showUpdateNotification(): void {
    console.log('🔧 showUpdateNotification() temporarily disabled for debugging - no auto-reload')
    return
    
    /* DISABLED FOR DEBUGGING
    // In real implementation, show a toast or modal
    if (confirm('Nueva versión disponible. ¿Actualizar ahora?')) {
      window.location.reload()
    }
    */
  }

  // Bundle analysis and optimization suggestions
  public analyzeBundleSize(): void {
    if (typeof window === 'undefined') {
      return
    }

    try {
      const scripts = Array.from(document.querySelectorAll('script[src]'))
      const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))

      console.log('📦 Bundle Analysis:')
      
      scripts.forEach(script => {
        const src = (script as HTMLScriptElement).src
        if (src && !src.includes('/@vite/') && !src.includes('/node_modules/')) {
          this.analyzeResourceSize(src, 'script')
        }
      })

      stylesheets.forEach(link => {
        const href = (link as HTMLLinkElement).href
        if (href && !href.includes('/@vite/') && !href.includes('/node_modules/')) {
          this.analyzeResourceSize(href, 'stylesheet')
        }
      })
    } catch (error) {
      console.error('Bundle analysis failed:', error)
    }
  }

  // Analyze resource size and suggest optimizations
  private async analyzeResourceSize(url: string, type: 'script' | 'stylesheet'): Promise<void> {
    try {
      // Skip analysis for development server URLs
      if (url.includes('localhost') || url.includes('127.0.0.1') || url.includes('/@vite/')) {
        return
      }
      
      const response = await fetch(url, { method: 'HEAD' })
      const size = parseInt(response.headers.get('content-length') || '0')
      
      if (size > 0) {
        const sizeKB = Math.round(size / 1024)
        console.log(`${type === 'script' ? '📜' : '🎨'} ${url.split('/').pop()}: ${sizeKB}KB`)
        
        // Warn about large resources
        if (sizeKB > 100) {
          console.warn(`⚠️ Large ${type} detected: ${sizeKB}KB`)
          if (type === 'script') {
            console.log('💡 Consider code splitting or dynamic imports')
          } else {
            console.log('💡 Consider CSS minification and critical CSS extraction')
          }
        }
      }
    } catch (error) {
      // Silently handle CORS errors and development server issues
      if (!error.message?.includes('HEAD')) {
        console.debug('Could not analyze resource size for:', url)
      }
    }
  }

  // Get performance summary
  public getPerformanceSummary(): any {
    const latest = this.performanceMetrics[this.performanceMetrics.length - 1]
    if (!latest) return null

    const summary = {
      fcp: Math.round(latest.fcp || 0),
      lcp: Math.round(latest.lcp || 0),
      fid: Math.round(latest.fid || 0),
      cls: Math.round((latest.cls || 0) * 1000) / 1000,
      ttfb: Math.round(latest.ttfb || 0),
      score: this.calculatePerformanceScore(latest),
      recommendations: this.getRecommendations(latest)
    }

    return summary
  }

  // Calculate overall performance score (0-100)
  private calculatePerformanceScore(metrics: PerformanceMetrics): number {
    let score = 100

    // LCP scoring (0-40 points)
    if (metrics.lcp > 4000) score -= 40
    else if (metrics.lcp > 2500) score -= 20
    else if (metrics.lcp > 1200) score -= 10

    // FID scoring (0-30 points)
    if (metrics.fid > 300) score -= 30
    else if (metrics.fid > 100) score -= 15

    // CLS scoring (0-30 points)
    if (metrics.cls > 0.25) score -= 30
    else if (metrics.cls > 0.1) score -= 15

    return Math.max(0, Math.round(score))
  }

  // Get performance recommendations
  private getRecommendations(metrics: PerformanceMetrics): string[] {
    const recommendations: string[] = []

    if (metrics.lcp > 2500) {
      recommendations.push('Optimize images and use modern formats (WebP/AVIF)')
      recommendations.push('Implement proper caching strategies')
    }

    if (metrics.fid > 100) {
      recommendations.push('Use code splitting to reduce JavaScript bundle size')
      recommendations.push('Defer non-critical JavaScript execution')
    }

    if (metrics.cls > 0.1) {
      recommendations.push('Add size attributes to images and videos')
      recommendations.push('Reserve space for dynamic content')
    }

    if (metrics.ttfb > 800) {
      recommendations.push('Optimize server response time')
      recommendations.push('Use CDN for better global performance')
    }

    return recommendations
  }

  // Public method to force enable performance monitoring (for debugging)
  public enablePerformanceMonitoring(): void {
    if (!this.isInitialized) {
      this.initializePerformanceMonitoring()
      this.setupImageLazyLoading()
      this.preloadCriticalResources()
      this.isInitialized = true
    }
  }

  // Colombian market specific optimizations
  public applyColombianOptimizations(): void {
    try {
      console.log('🇨🇴 Applying Colombian market optimizations...')

      // Optimize for mobile-first (high mobile usage in Colombia)
      this.optimizeForMobile()

      // Optimize for slower connections
      this.optimizeForSlowConnections()

      // Implement progressive loading
      this.setupProgressiveLoading()

      // Optimize images for Colombian market
      this.optimizeImagesForColombia()
    } catch (error) {
      console.error('Colombian optimizations failed:', error)
    }
  }

  // Mobile-first optimizations
  private optimizeForMobile(): void {
    // Reduce image quality on mobile
    if (window.innerWidth < 768) {
      const images = document.querySelectorAll('img')
      images.forEach(img => {
        if (img.src && !img.dataset.optimized) {
          const optimizedSrc = this.getOptimizedImageUrl(img.src, {
            quality: 70, // Lower quality for mobile
            format: 'webp'
          })
          img.src = optimizedSrc
          img.dataset.optimized = 'true'
        }
      })
    }
  }

  // Optimize for slower connections
  private optimizeForSlowConnections(): void {
    if ('connection' in navigator) {
      const connection = (navigator as any).connection
      if (connection && (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g')) {
        console.log('🐌 Slow connection detected - applying optimizations')
        
        // Disable non-critical animations
        document.body.style.setProperty('--animation-duration', '0s')
        
        // Load lower quality images
        this.loadLowQualityImages()
      }
    }
  }

  // Load lower quality images for slow connections
  private loadLowQualityImages(): void {
    const images = document.querySelectorAll('img')
    images.forEach(img => {
      if (img.src && !img.dataset.lowQuality) {
        const lowQualitySrc = this.getOptimizedImageUrl(img.src, {
          quality: 50,
          format: 'jpg' // JPG for better compression on slow connections
        })
        img.src = lowQualitySrc
        img.dataset.lowQuality = 'true'
      }
    })
  }

  // Setup progressive loading
  private setupProgressiveLoading(): void {
    // Progressive enhancement for images
    const images = document.querySelectorAll('img')
    images.forEach(img => {
      // Load low-res placeholder first
      if (img.dataset.placeholder) {
        img.src = img.dataset.placeholder
        img.style.filter = 'blur(5px)'
        
        // Load high-res version when ready
        const highRes = new Image()
        highRes.onload = () => {
          img.src = highRes.src
          img.style.filter = 'none'
          img.style.transition = 'filter 0.3s ease'
        }
        highRes.src = img.dataset.src || img.src
      }
    })
  }

  // Optimize images specifically for Colombian market
  private optimizeImagesForColombia(): void {
    // Colombian market insights:
    // - High mobile usage (70%+)
    // - Variable connection speeds
    // - Data cost consciousness

    const images = document.querySelectorAll('img')
    images.forEach(img => {
      if (img.src && !img.dataset.colombianOptimized) {
        // Apply aggressive compression for Colombian market
        const optimizedSrc = this.getOptimizedImageUrl(img.src, {
          quality: 75, // Balance between quality and size
          format: this.supportsWebP() ? 'webp' : 'jpg'
        })
        
        img.src = optimizedSrc
        img.dataset.colombianOptimized = 'true'
        
        // Add loading animation
        img.style.background = 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)'
        img.style.backgroundSize = '200% 100%'
      }
    })
  }
}

// Export singleton instance
export const performanceOptimizer = new PerformanceOptimizer()

// Export utility functions
export const optimizeImage = (src: string, options?: ImageOptimizationOptions) => 
  performanceOptimizer.getOptimizedImageUrl(src, options)

export const getPerformanceScore = () => 
  performanceOptimizer.getPerformanceSummary()

// Public method to initialize performance monitoring
export const initializePerformanceOptimization = () => {
  try {
    console.log('🚀 Initializing performance optimization...')
    
    if (!performanceOptimizer['isInitialized']) {
      performanceOptimizer['initializePerformanceMonitoring']()
      performanceOptimizer['setupImageLazyLoading']()
      performanceOptimizer['preloadCriticalResources']()
      performanceOptimizer['isInitialized'] = true
    }
    
    performanceOptimizer.applyColombianOptimizations()
    performanceOptimizer.setupCaching()
    performanceOptimizer.analyzeBundleSize()
  } catch (error) {
    console.error('Performance optimization initialization failed:', error)
  }
}

export default performanceOptimizer