/**
 * 🗺️ ULTRATHINK Sitemap Generator
 * 
 * Generador dinámico de sitemap optimizado para SEO colombiano.
 * Integra productos de SIIGO, páginas locales y contenido AEO.
 */

import { SiigoDirectServiceUltrathink } from '../services/siigoDirectServiceUltrathink'

interface SitemapEntry {
  url: string
  lastmod: string
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
  priority: number
  images?: Array<{
    url: string
    caption?: string
    title?: string
  }>
  alternates?: Array<{
    hreflang: string
    href: string
  }>
}

interface SitemapConfig {
  baseUrl: string
  includeImages: boolean
  includeAlternates: boolean
  includeLocalPages: boolean
  maxUrls: number
  colombianCities: string[]
}

export class SitemapUltrathinkGenerator {
  private static instance: SitemapUltrathinkGenerator
  private config: SitemapConfig
  private siigoService: SiigoDirectServiceUltrathink

  private constructor() {
    this.config = {
      baseUrl: 'https://compuoptica.co',
      includeImages: true,
      includeAlternates: false, // Can be enabled for multi-language support
      includeLocalPages: true,
      maxUrls: 50000, // Google's limit
      colombianCities: [
        'bogota', 'medellin', 'cali', 'barranquilla', 'cartagena',
        'cucuta', 'bucaramanga', 'pereira', 'santa-marta', 'ibague',
        'pasto', 'manizales', 'neiva', 'armenia', 'villavicencio'
      ]
    }
    this.siigoService = SiigoDirectServiceUltrathink.getInstance()
  }

  static getInstance(): SitemapUltrathinkGenerator {
    if (!SitemapUltrathinkGenerator.instance) {
      SitemapUltrathinkGenerator.instance = new SitemapUltrathinkGenerator()
    }
    return SitemapUltrathinkGenerator.instance
  }

  /**
   * 🎯 GENERATE COMPLETE SITEMAP
   */
  async generateSitemap(): Promise<string> {
    const entries: SitemapEntry[] = []

    try {
      // 1. Static pages (highest priority)
      entries.push(...this.generateStaticPages())

      // 2. Product pages from SIIGO
      const productEntries = await this.generateProductPages()
      entries.push(...productEntries)

      // 3. Category and brand pages
      entries.push(...this.generateCategoryPages())
      entries.push(...this.generateBrandPages())

      // 4. Colombian local pages
      if (this.config.includeLocalPages) {
        entries.push(...this.generateLocalPages())
      }

      // 5. Blog/content pages (if available)
      entries.push(...this.generateContentPages())

      // 6. Sort by priority and limit
      const sortedEntries = entries
        .sort((a, b) => b.priority - a.priority)
        .slice(0, this.config.maxUrls)

      // 7. Generate XML
      return this.generateSitemapXML(sortedEntries)

    } catch (error) {
      console.error('Sitemap generation failed:', error)
      // Return basic sitemap on error
      return this.generateBasicSitemap()
    }
  }

  /**
   * 📄 GENERATE STATIC PAGES
   */
  private generateStaticPages(): SitemapEntry[] {
    const staticPages = [
      {
        path: '',
        priority: 1.0,
        changefreq: 'daily' as const,
        title: 'CompuÓptica - Monturas y Lentes Oftálmicos Colombia'
      },
      {
        path: '/catalogo',
        priority: 0.9,
        changefreq: 'hourly' as const,
        title: 'Catálogo de Monturas - CompuÓptica'
      },
      {
        path: '/nosotros',
        priority: 0.6,
        changefreq: 'monthly' as const,
        title: 'Sobre Nosotros - CompuÓptica'
      },
      {
        path: '/contacto',
        priority: 0.7,
        changefreq: 'monthly' as const,
        title: 'Contacto - CompuÓptica Colombia'
      },
      {
        path: '/ayuda',
        priority: 0.5,
        changefreq: 'weekly' as const,
        title: 'Ayuda y Soporte - CompuÓptica'
      },
      {
        path: '/politica-privacidad',
        priority: 0.3,
        changefreq: 'yearly' as const,
        title: 'Política de Privacidad - CompuÓptica'
      },
      {
        path: '/terminos-condiciones',
        priority: 0.3,
        changefreq: 'yearly' as const,
        title: 'Términos y Condiciones - CompuÓptica'
      },
      {
        path: '/guia-compras',
        priority: 0.6,
        changefreq: 'monthly' as const,
        title: 'Guía de Compras - Cómo Elegir Monturas'
      },
      {
        path: '/garantia',
        priority: 0.5,
        changefreq: 'monthly' as const,
        title: 'Garantía y Devoluciones - CompuÓptica'
      }
    ]

    return staticPages.map(page => ({
      url: `${this.config.baseUrl}${page.path}`,
      lastmod: new Date().toISOString().split('T')[0],
      changefreq: page.changefreq,
      priority: page.priority
    }))
  }

  /**
   * 🛍️ GENERATE PRODUCT PAGES FROM SIIGO
   */
  private async generateProductPages(): Promise<SitemapEntry[]> {
    const entries: SitemapEntry[] = []

    try {
      // This would call the SIIGO service to get product data
      // For now, we'll use a placeholder structure
      const products = await this.getProductsFromSIIGO()
      
      products.forEach(product => {
        entries.push({
          url: `${this.config.baseUrl}/producto/${product.slug}`,
          lastmod: product.lastModified || new Date().toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: 0.8,
          images: this.config.includeImages ? product.images?.map(img => ({
            url: img.url,
            caption: `${product.name} - ${typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}`,
            title: product.name
          })) : undefined
        })
      })

    } catch (error) {
      console.warn('Could not fetch products for sitemap:', error)
    }

    return entries
  }

  /**
   * 📂 GENERATE CATEGORY PAGES
   */
  private generateCategoryPages(): SitemapEntry[] {
    const categories = [
      { slug: 'monturas-hombre', name: 'Monturas para Hombre', priority: 0.8 },
      { slug: 'monturas-mujer', name: 'Monturas para Mujer', priority: 0.8 },
      { slug: 'lentes-sol', name: 'Lentes de Sol', priority: 0.7 },
      { slug: 'monturas-deportivas', name: 'Monturas Deportivas', priority: 0.6 },
      { slug: 'monturas-infantiles', name: 'Monturas Infantiles', priority: 0.6 },
      { slug: 'monturas-premium', name: 'Monturas Premium', priority: 0.7 },
      { slug: 'monturas-acetato', name: 'Monturas de Acetato', priority: 0.5 },
      { slug: 'monturas-titanio', name: 'Monturas de Titanio', priority: 0.5 },
      { slug: 'monturas-metal', name: 'Monturas de Metal', priority: 0.5 }
    ]

    return categories.map(category => ({
      url: `${this.config.baseUrl}/catalogo/categoria/${category.slug}`,
      lastmod: new Date().toISOString().split('T')[0],
      changefreq: 'daily' as const,
      priority: category.priority
    }))
  }

  /**
   * 🏷️ GENERATE BRAND PAGES
   */
  private generateBrandPages(): SitemapEntry[] {
    const brands = [
      { slug: 'ray-ban', name: 'Ray-Ban', priority: 0.9 },
      { slug: 'oakley', name: 'Oakley', priority: 0.8 },
      { slug: 'prada', name: 'Prada', priority: 0.7 },
      { slug: 'gucci', name: 'Gucci', priority: 0.7 },
      { slug: 'tom-ford', name: 'Tom Ford', priority: 0.6 },
      { slug: 'persol', name: 'Persol', priority: 0.6 },
      { slug: 'carrera', name: 'Carrera', priority: 0.5 },
      { slug: 'police', name: 'Police', priority: 0.5 },
      { slug: 'versace', name: 'Versace', priority: 0.6 },
      { slug: 'armani', name: 'Armani', priority: 0.6 }
    ]

    return brands.map(brand => ({
      url: `${this.config.baseUrl}/catalogo/marca/${brand.slug}`,
      lastmod: new Date().toISOString().split('T')[0],
      changefreq: 'daily' as const,
      priority: brand.priority
    }))
  }

  /**
   * 🇨🇴 GENERATE COLOMBIAN LOCAL PAGES
   */
  private generateLocalPages(): SitemapEntry[] {
    const entries: SitemapEntry[] = []

    // City-specific landing pages
    this.config.colombianCities.forEach(city => {
      const cityCapitalized = city.charAt(0).toUpperCase() + city.slice(1)
      
      entries.push({
        url: `${this.config.baseUrl}/ciudad/${city}`,
        lastmod: new Date().toISOString().split('T')[0],
        changefreq: 'weekly',
        priority: 0.6
      })

      // City + category combinations
      const mainCategories = ['monturas-hombre', 'monturas-mujer', 'lentes-sol']
      mainCategories.forEach(category => {
        entries.push({
          url: `${this.config.baseUrl}/ciudad/${city}/${category}`,
          lastmod: new Date().toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: 0.5
        })
      })

      // City + brand combinations (top brands only)
      const topBrands = ['ray-ban', 'oakley', 'prada']
      topBrands.forEach(brand => {
        entries.push({
          url: `${this.config.baseUrl}/ciudad/${city}/marca/${brand}`,
          lastmod: new Date().toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: 0.5
        })
      })
    })

    // Department pages
    const departments = [
      'cundinamarca', 'antioquia', 'valle-del-cauca', 'atlantico',
      'santander', 'bolivar', 'norte-santander', 'meta'
    ]

    departments.forEach(dept => {
      entries.push({
        url: `${this.config.baseUrl}/departamento/${dept}`,
        lastmod: new Date().toISOString().split('T')[0],
        changefreq: 'monthly',
        priority: 0.4
      })
    })

    return entries
  }

  /**
   * 📝 GENERATE CONTENT PAGES
   */
  private generateContentPages(): SitemapEntry[] {
    const contentPages = [
      {
        path: '/blog',
        priority: 0.6,
        changefreq: 'daily' as const,
        title: 'Blog - CompuÓptica'
      },
      {
        path: '/guias/como-elegir-monturas',
        priority: 0.7,
        changefreq: 'monthly' as const,
        title: 'Cómo Elegir Monturas Perfectas'
      },
      {
        path: '/guias/cuidado-monturas',
        priority: 0.6,
        changefreq: 'monthly' as const,
        title: 'Cuidado y Mantenimiento de Monturas'
      },
      {
        path: '/guias/tendencias-monturas-2025',
        priority: 0.6,
        changefreq: 'monthly' as const,
        title: 'Tendencias en Monturas 2025'
      },
      {
        path: '/preguntas-frecuentes',
        priority: 0.7,
        changefreq: 'weekly' as const,
        title: 'Preguntas Frecuentes - CompuÓptica'
      }
    ]

    return contentPages.map(page => ({
      url: `${this.config.baseUrl}${page.path}`,
      lastmod: new Date().toISOString().split('T')[0],
      changefreq: page.changefreq,
      priority: page.priority
    }))
  }

  /**
   * 📄 GENERATE SITEMAP XML
   */
  private generateSitemapXML(entries: SitemapEntry[]): string {
    const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>\n'
    const sitemapOpen = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
    const imageNamespace = this.config.includeImages ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''
    const alternateNamespace = this.config.includeAlternates ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''
    const sitemapClose = '>\n'

    let xml = xmlHeader + sitemapOpen + imageNamespace + alternateNamespace + sitemapClose

    entries.forEach(entry => {
      xml += '  <url>\n'
      xml += `    <loc>${this.escapeXml(entry.url)}</loc>\n`
      xml += `    <lastmod>${entry.lastmod}</lastmod>\n`
      xml += `    <changefreq>${entry.changefreq}</changefreq>\n`
      xml += `    <priority>${entry.priority}</priority>\n`

      // Add images if configured
      if (this.config.includeImages && entry.images) {
        entry.images.forEach(image => {
          xml += '    <image:image>\n'
          xml += `      <image:loc>${this.escapeXml(image.url)}</image:loc>\n`
          if (image.caption) {
            xml += `      <image:caption>${this.escapeXml(image.caption)}</image:caption>\n`
          }
          if (image.title) {
            xml += `      <image:title>${this.escapeXml(image.title)}</image:title>\n`
          }
          xml += '    </image:image>\n'
        })
      }

      // Add alternates if configured
      if (this.config.includeAlternates && entry.alternates) {
        entry.alternates.forEach(alternate => {
          xml += `    <xhtml:link rel="alternate" hreflang="${alternate.hreflang}" href="${this.escapeXml(alternate.href)}"/>\n`
        })
      }

      xml += '  </url>\n'
    })

    xml += '</urlset>'
    return xml
  }

  /**
   * 🔗 GENERATE SITEMAP INDEX (for large sites)
   */
  async generateSitemapIndex(): Promise<string> {
    const sitemaps = [
      {
        url: `${this.config.baseUrl}/sitemap-main.xml`,
        lastmod: new Date().toISOString().split('T')[0]
      },
      {
        url: `${this.config.baseUrl}/sitemap-products.xml`,
        lastmod: new Date().toISOString().split('T')[0]
      },
      {
        url: `${this.config.baseUrl}/sitemap-categories.xml`,
        lastmod: new Date().toISOString().split('T')[0]
      },
      {
        url: `${this.config.baseUrl}/sitemap-local.xml`,
        lastmod: new Date().toISOString().split('T')[0]
      }
    ]

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml += '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'

    sitemaps.forEach(sitemap => {
      xml += '  <sitemap>\n'
      xml += `    <loc>${this.escapeXml(sitemap.url)}</loc>\n`
      xml += `    <lastmod>${sitemap.lastmod}</lastmod>\n`
      xml += '  </sitemap>\n'
    })

    xml += '</sitemapindex>'
    return xml
  }

  /**
   * 🎯 GENERATE BASIC SITEMAP (fallback)
   */
  private generateBasicSitemap(): string {
    const basicEntries = this.generateStaticPages()
    return this.generateSitemapXML(basicEntries)
  }

  /**
   * 🔄 GET PRODUCTS FROM SIIGO
   */
  private async getProductsFromSIIGO(): Promise<any[]> {
    try {
      // This would call the actual SIIGO service
      // For now, return placeholder data
      return [
        {
          slug: 'ray-ban-aviator-rb3025',
          name: 'Ray-Ban Aviator RB3025',
          brand: 'Ray-Ban',
          lastModified: '2025-01-26',
          images: [
            { url: `${this.config.baseUrl}/images/products/ray-ban-aviator-1.webp` },
            { url: `${this.config.baseUrl}/images/products/ray-ban-aviator-2.webp` }
          ]
        }
        // More products would be fetched from SIIGO
      ]
    } catch (error) {
      console.warn('SIIGO product fetch failed:', error)
      return []
    }
  }

  /**
   * 🛡️ ESCAPE XML CHARACTERS
   */
  private escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, (c) => {
      switch (c) {
        case '<': return '&lt;'
        case '>': return '&gt;'
        case '&': return '&amp;'
        case '\'': return '&apos;'
        case '"': return '&quot;'
        default: return c
      }
    })
  }

  /**
   * 💾 SAVE SITEMAP TO FILE
   */
  async saveSitemap(filename: string = 'sitemap.xml'): Promise<boolean> {
    try {
      const sitemapXML = await this.generateSitemap()
      
      // In a real implementation, this would save to the public directory
      // For now, we'll log it or store it in localStorage for demo
      if (typeof window !== 'undefined') {
        localStorage.setItem('compuoptica_sitemap', sitemapXML)
        console.log('Sitemap saved to localStorage')
      }
      
      return true
    } catch (error) {
      console.error('Failed to save sitemap:', error)
      return false
    }
  }

  /**
   * 📊 GET SITEMAP STATISTICS
   */
  async getSitemapStats(): Promise<{
    totalUrls: number
    staticPages: number
    productPages: number
    categoryPages: number
    brandPages: number
    localPages: number
    lastGenerated: string
  }> {
    try {
      const staticPages = this.generateStaticPages()
      const productPages = await this.generateProductPages()
      const categoryPages = this.generateCategoryPages()
      const brandPages = this.generateBrandPages()
      const localPages = this.generateLocalPages()

      return {
        totalUrls: staticPages.length + productPages.length + categoryPages.length + brandPages.length + localPages.length,
        staticPages: staticPages.length,
        productPages: productPages.length,
        categoryPages: categoryPages.length,
        brandPages: brandPages.length,
        localPages: localPages.length,
        lastGenerated: new Date().toISOString()
      }
    } catch (error) {
      console.error('Failed to get sitemap stats:', error)
      return {
        totalUrls: 0,
        staticPages: 0,
        productPages: 0,
        categoryPages: 0,
        brandPages: 0,
        localPages: 0,
        lastGenerated: new Date().toISOString()
      }
    }
  }
}