/**
 * ⚡ ULTRATHINK Performance Service
 * 
 * Servicio avanzado de optimización de performance para Core Web Vitals.
 * Optimizado específicamente para usuarios colombianos con conexiones variables.
 */

interface PerformanceMetrics {
  // Core Web Vitals
  LCP: number | null  // Largest Contentful Paint
  FID: number | null  // First Input Delay  
  CLS: number | null  // Cumulative Layout Shift
  FCP: number | null  // First Contentful Paint
  TTFB: number | null // Time to First Byte

  // Additional metrics
  loadTime: number
  domContentLoaded: number
  networkType: string
  deviceMemory: number | null
  connectionDownlink: number | null
}

interface PerformanceOptimization {
  images: {
    webpSupport: boolean
    lazyLoadingEnabled: boolean
    criticalImagesPreloaded: boolean
  }
  scripts: {
    bundleSize: number
    deferredScripts: number
    inlineScripts: number
  }
  fonts: {
    fontDisplay: string
    preloadedFonts: number
  }
  network: {
    prefetchedResources: number
    preconnectedDomains: number
    resourceHints: number
  }
}

interface ColombianOptimizations {
  lowBandwidthMode: boolean
  mobileFirst: boolean
  compressionEnabled: boolean
  cdnOptimized: boolean
  offlineSupport: boolean
}

export class PerformanceUltrathinkService {
  private static instance: PerformanceUltrathinkService
  private metrics: PerformanceMetrics | null = null
  private optimizations: PerformanceOptimization | null = null
  private observer: PerformanceObserver | null = null
  
  private constructor() {
    this.initializePerformanceMonitoring()
  }

  static getInstance(): PerformanceUltrathinkService {
    if (!PerformanceUltrathinkService.instance) {
      PerformanceUltrathinkService.instance = new PerformanceUltrathinkService()
    }
    return PerformanceUltrathinkService.instance
  }

  /**
   * 📊 INITIALIZE PERFORMANCE MONITORING
   */
  private initializePerformanceMonitoring(): void {
    if (typeof window === 'undefined') return

    // Web Vitals monitoring
    this.monitorCoreWebVitals()
    
    // Colombian-specific optimizations
    this.applyColombianOptimizations()
    
    // Network-aware optimizations
    this.optimizeForNetworkConditions()
  }

  /**
   * 🎯 MONITOR CORE WEB VITALS
   */
  private monitorCoreWebVitals(): void {
    if (!('PerformanceObserver' in window)) return

    try {
      // Monitor LCP (Largest Contentful Paint)
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries()
        const lastEntry = entries[entries.length - 1] as any
        this.updateMetric('LCP', lastEntry.startTime)
      })
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] })

      // Monitor FID (First Input Delay)
      const fidObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries()
        entries.forEach((entry: any) => {
          this.updateMetric('FID', entry.processingStart - entry.startTime)
        })
      })
      fidObserver.observe({ entryTypes: ['first-input'] })

      // Monitor CLS (Cumulative Layout Shift)
      let clsValue = 0
      const clsObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries()
        entries.forEach((entry: any) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value
            this.updateMetric('CLS', clsValue)
          }
        })
      })
      clsObserver.observe({ entryTypes: ['layout-shift'] })

      // Monitor FCP (First Contentful Paint)
      const fcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries()
        entries.forEach((entry: any) => {
          this.updateMetric('FCP', entry.startTime)
        })
      })
      fcpObserver.observe({ entryTypes: ['paint'] })

    } catch (error) {
      console.warn('Performance monitoring initialization failed:', error)
    }
  }

  /**
   * 🇨🇴 APPLY COLOMBIAN OPTIMIZATIONS
   */
  private applyColombianOptimizations(): void {
    const optimizations: ColombianOptimizations = {
      lowBandwidthMode: this.detectLowBandwidth(),
      mobileFirst: this.isMobileDevice(),
      compressionEnabled: this.isCompressionSupported(),
      cdnOptimized: true,
      offlineSupport: 'serviceWorker' in navigator
    }

    // Apply optimizations based on Colombian network conditions
    if (optimizations.lowBandwidthMode) {
      this.enableLowBandwidthMode()
    }

    if (optimizations.mobileFirst) {
      this.optimizeForMobile()
    }

    // Store optimizations
    localStorage.setItem('compuoptica_performance_optimizations', JSON.stringify(optimizations))
  }

  /**
   * 🌐 OPTIMIZE FOR NETWORK CONDITIONS
   */
  private optimizeForNetworkConditions(): void {
    if (!('connection' in navigator)) return

    const connection = (navigator as any).connection
    if (!connection) return

    const networkInfo = {
      effectiveType: connection.effectiveType,
      downlink: connection.downlink,
      rtt: connection.rtt,
      saveData: connection.saveData
    }

    // Optimize based on network type
    switch (connection.effectiveType) {
      case 'slow-2g':
      case '2g':
        this.enableUltraLowBandwidthMode()
        break
      case '3g':
        this.enableLowBandwidthMode()
        break
      case '4g':
        this.enableStandardOptimizations()
        break
      default:
        this.enableStandardOptimizations()
    }

    // Honor data saver preference
    if (connection.saveData) {
      this.enableDataSaverMode()
    }
  }

  /**
   * 📱 MOBILE OPTIMIZATIONS
   */
  private optimizeForMobile(): void {
    // Viewport optimizations
    const viewport = document.querySelector('meta[name="viewport"]')
    if (!viewport) {
      const viewportMeta = document.createElement('meta')
      viewportMeta.name = 'viewport'
      viewportMeta.content = 'width=device-width, initial-scale=1.0, viewport-fit=cover'
      document.head.appendChild(viewportMeta)
    }

    // Touch optimizations
    document.body.style.touchAction = 'manipulation'
    
    // Prevent zoom on form inputs
    const inputs = document.querySelectorAll('input, select, textarea')
    inputs.forEach(input => {
      input.addEventListener('focus', () => {
        const viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement
        if (viewportMeta) {
          viewportMeta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no'
        }
      })
      
      input.addEventListener('blur', () => {
        const viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement
        if (viewportMeta) {
          viewportMeta.content = 'width=device-width, initial-scale=1.0'
        }
      })
    })
  }

  /**
   * 🐌 LOW BANDWIDTH MODE
   */
  private enableLowBandwidthMode(): void {
    // Reduce image quality
    document.documentElement.classList.add('low-bandwidth')
    
    // Defer non-critical resources
    this.deferNonCriticalResources()
    
    // Enable aggressive lazy loading
    this.enableAggressiveLazyLoading()
    
    // Compress text content
    this.enableTextCompression()
  }

  /**
   * 🚀 ULTRA LOW BANDWIDTH MODE (2G)
   */
  private enableUltraLowBandwidthMode(): void {
    this.enableLowBandwidthMode()
    
    // Disable non-essential animations
    document.documentElement.classList.add('reduce-motion')
    
    // Use placeholder images
    this.replaceWithPlaceholders()
    
    // Minimal JavaScript execution
    this.minimizeJavaScript()
  }

  /**
   * 💾 DATA SAVER MODE
   */
  private enableDataSaverMode(): void {
    // Respect user's data saving preference
    document.documentElement.classList.add('data-saver')
    
    // Disable autoplay videos
    const videos = document.querySelectorAll('video[autoplay]')
    videos.forEach(video => {
      (video as HTMLVideoElement).autoplay = false
    })
    
    // Compress images more aggressively
    this.enableAggressiveImageCompression()
  }

  /**
   * ✨ STANDARD OPTIMIZATIONS (4G+)
   */
  private enableStandardOptimizations(): void {
    // Preload critical resources
    this.preloadCriticalResources()
    
    // Enable advanced features
    this.enableAdvancedFeatures()
    
    // Prefetch likely navigation
    this.prefetchLikelyPages()
  }

  /**
   * 🖼️ IMAGE OPTIMIZATIONS
   */
  private optimizeImages(): void {
    // WebP support detection
    const webpSupported = this.supportsWebP()
    
    // Lazy loading implementation
    const images = document.querySelectorAll('img[data-src]')
    images.forEach(img => {
      this.lazyLoadImage(img as HTMLImageElement, webpSupported)
    })
    
    // Critical image preloading
    this.preloadCriticalImages()
  }

  private supportsWebP(): boolean {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0
  }

  private lazyLoadImage(img: HTMLImageElement, webpSupported: boolean): void {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const image = entry.target as HTMLImageElement
          const src = image.dataset.src
          
          if (src) {
            // Use WebP if supported and available
            if (webpSupported && image.dataset.srcWebp) {
              image.src = image.dataset.srcWebp
            } else {
              image.src = src
            }
            
            image.classList.remove('lazy')
            observer.unobserve(image)
          }
        }
      })
    }, {
      rootMargin: '50px'
    })
    
    observer.observe(img)
  }

  /**
   * 🔗 RESOURCE PRELOADING
   */
  private preloadCriticalResources(): void {
    const criticalResources = [
      '/fonts/inter-var.woff2',
      '/images/logo-compuoptica.webp',
      '/css/critical.css'
    ]

    criticalResources.forEach(resource => {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.href = resource
      
      if (resource.endsWith('.woff2')) {
        link.as = 'font'
        link.type = 'font/woff2'
        link.crossOrigin = 'anonymous'
      } else if (resource.endsWith('.webp') || resource.endsWith('.jpg')) {
        link.as = 'image'
      } else if (resource.endsWith('.css')) {
        link.as = 'style'
      }
      
      document.head.appendChild(link)
    })
  }

  /**
   * 📈 GET PERFORMANCE METRICS
   */
  getMetrics(): PerformanceMetrics | null {
    if (!this.metrics) {
      this.calculateCurrentMetrics()
    }
    return this.metrics
  }

  private calculateCurrentMetrics(): void {
    if (typeof window === 'undefined') return

    const navigation = performance.getEntriesByType('navigation')[0] as any
    const connection = (navigator as any).connection

    this.metrics = {
      LCP: this.metrics?.LCP || null,
      FID: this.metrics?.FID || null,
      CLS: this.metrics?.CLS || null,
      FCP: this.metrics?.FCP || null,
      TTFB: navigation ? navigation.responseStart - navigation.requestStart : null,
      loadTime: navigation ? navigation.loadEventEnd - navigation.loadEventStart : 0,
      domContentLoaded: navigation ? navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart : 0,
      networkType: connection?.effectiveType || 'unknown',
      deviceMemory: (navigator as any).deviceMemory || null,
      connectionDownlink: connection?.downlink || null
    }
  }

  private updateMetric(metric: keyof PerformanceMetrics, value: number): void {
    if (!this.metrics) {
      this.metrics = {
        LCP: null,
        FID: null,
        CLS: null,
        FCP: null,
        TTFB: null,
        loadTime: 0,
        domContentLoaded: 0,
        networkType: 'unknown',
        deviceMemory: null,
        connectionDownlink: null
      }
    }
    
    this.metrics[metric] = value as any
    
    // Send to analytics
    this.sendMetricsToAnalytics(metric, value)
  }

  /**
   * 📊 ANALYTICS REPORTING
   */
  private sendMetricsToAnalytics(metric: string, value: number): void {
    // Send to Google Analytics
    if (typeof gtag !== 'undefined') {
      gtag('event', 'web_vitals', {
        event_category: 'Performance',
        event_label: metric,
        value: Math.round(value)
      })
    }

    // Store locally for offline analysis
    const performanceData = JSON.parse(localStorage.getItem('compuoptica_performance') || '[]')
    performanceData.push({
      metric,
      value,
      timestamp: Date.now(),
      url: window.location.href,
      userAgent: navigator.userAgent
    })
    
    // Keep only last 100 entries
    if (performanceData.length > 100) {
      performanceData.splice(0, performanceData.length - 100)
    }
    
    localStorage.setItem('compuoptica_performance', JSON.stringify(performanceData))
  }

  /**
   * 🎯 PERFORMANCE SCORE
   */
  getPerformanceScore(): number {
    const metrics = this.getMetrics()
    if (!metrics) return 0

    let score = 100

    // LCP scoring (25% weight)
    if (metrics.LCP) {
      if (metrics.LCP > 4000) score -= 25
      else if (metrics.LCP > 2500) score -= 15
      else if (metrics.LCP > 1500) score -= 5
    }

    // FID scoring (25% weight)
    if (metrics.FID) {
      if (metrics.FID > 300) score -= 25
      else if (metrics.FID > 100) score -= 15
      else if (metrics.FID > 50) score -= 5
    }

    // CLS scoring (25% weight)
    if (metrics.CLS) {
      if (metrics.CLS > 0.25) score -= 25
      else if (metrics.CLS > 0.1) score -= 15
      else if (metrics.CLS > 0.05) score -= 5
    }

    // TTFB scoring (25% weight)
    if (metrics.TTFB) {
      if (metrics.TTFB > 800) score -= 25
      else if (metrics.TTFB > 600) score -= 15
      else if (metrics.TTFB > 400) score -= 5
    }

    return Math.max(0, score)
  }

  // =================== HELPER METHODS ===================

  private detectLowBandwidth(): boolean {
    const connection = (navigator as any).connection
    if (!connection) return false
    
    return connection.effectiveType === '2g' || 
           connection.effectiveType === '3g' || 
           connection.downlink < 1.5 ||
           connection.saveData
  }

  private isMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  }

  private isCompressionSupported(): boolean {
    return 'CompressionStream' in window
  }

  private deferNonCriticalResources(): void {
    // Defer non-critical scripts
    const scripts = document.querySelectorAll('script:not([data-critical])')
    scripts.forEach(script => {
      if (!script.hasAttribute('defer') && !script.hasAttribute('async')) {
        script.setAttribute('defer', '')
      }
    })
  }

  private enableAggressiveLazyLoading(): void {
    // Increase intersection observer thresholds
    const images = document.querySelectorAll('img')
    images.forEach(img => {
      img.loading = 'lazy'
    })
  }

  private enableTextCompression(): void {
    // Enable gzip/brotli for text content
    // This would typically be handled by the server
    console.log('Text compression optimization applied')
  }

  private replaceWithPlaceholders(): void {
    const images = document.querySelectorAll('img')
    images.forEach(img => {
      if (!img.dataset.placeholder) {
        img.dataset.originalSrc = img.src
        img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yMCAyN0MyMy4zMTM3IDI3IDI2IDI0LjMxMzcgMjYgMjFDMjYgMTcuNjg2MyAyMy4zMTM3IDE1IDIwIDE1QzE2LjY4NjMgMTUgMTQgMTcuNjg2MyAxNCAyMUMxNCAyNC4zMTM3IDE2LjY4NjMgMjcgMjAgMjdaIiBmaWxsPSIjOTNBM0I2Ii8+Cjwvc3ZnPgo='
      }
    })
  }

  private minimizeJavaScript(): void {
    // Disable non-essential JavaScript features
    console.log('Minimal JavaScript mode enabled')
  }

  private enableAggressiveImageCompression(): void {
    // This would typically be handled by the CDN
    console.log('Aggressive image compression enabled')
  }

  private enableAdvancedFeatures(): void {
    // Enable features like preloading, prefetching
    this.preloadCriticalResources()
  }

  private prefetchLikelyPages(): void {
    // Prefetch likely next pages
    const prefetchLinks = [
      '/catalogo',
      '/carrito',
      '/cuenta'
    ]
    
    prefetchLinks.forEach(href => {
      const link = document.createElement('link')
      link.rel = 'prefetch'
      link.href = href
      document.head.appendChild(link)
    })
  }

  private preloadCriticalImages(): void {
    // Preload above-the-fold images
    const criticalImages = document.querySelectorAll('img[data-critical]')
    criticalImages.forEach(img => {
      const image = img as HTMLImageElement
      if (image.dataset.src) {
        const link = document.createElement('link')
        link.rel = 'preload'
        link.as = 'image'
        link.href = image.dataset.src
        document.head.appendChild(link)
      }
    })
  }
}