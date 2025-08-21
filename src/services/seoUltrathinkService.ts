/**
 * 🧠 ULTRATHINK SEO Service
 * 
 * Servicio avanzado de SEO/AEO optimizado para el mercado colombiano de óptica.
 * Maneja casos edge, optimización dinámica y estrategias específicas para Colombia.
 */

import { Product } from '../types'

// Colombian departments and major cities for local SEO
export const COLOMBIAN_LOCATIONS = {
  departments: [
    'Cundinamarca', 'Antioquia', 'Valle del Cauca', 'Atlántico', 'Santander',
    'Bolívar', 'Norte de Santander', 'Córdoba', 'Meta', 'Cesar'
  ],
  cities: [
    'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Cúcuta',
    'Bucaramanga', 'Pereira', 'Santa Marta', 'Ibagué', 'Pasto', 'Manizales'
  ]
}

// Voice search and AEO query patterns in Colombia
export const COLOMBIA_VOICE_PATTERNS = {
  purchase: [
    '¿Dónde comprar monturas en Colombia?',
    '¿Cuánto cuestan los lentes oftálmicos?',
    'Mejor tienda de gafas en Bogotá',
    'Monturas baratas con envío gratis'
  ],
  comparison: [
    '¿Qué marca de monturas es mejor?',
    '¿Ray-Ban o Oakley para el sol?',
    'Diferencia entre monturas de titanio y acetato'
  ],
  local: [
    'Ópticas cerca de mí',
    'Monturas en el centro de Medellín',
    'Lentes con descuento en Cali'
  ]
}

interface SEOMetadata {
  title: string
  description: string
  keywords: string[]
  canonicalUrl: string
  openGraph: {
    title: string
    description: string
    image: string
    type: string
    url: string
  }
  twitter: {
    title: string
    description: string
    image: string
    card: string
  }
  structuredData: Record<string, any>[]
}

interface AEOContent {
  faqSchema: Record<string, any>
  howToSchema?: Record<string, any>
  voiceSearchOptimization: {
    naturalLanguageAnswers: string[]
    conversationalKeywords: string[]
  }
}

export class SEOUltrathinkService {
  private static instance: SEOUltrathinkService
  private readonly baseUrl = 'https://compuoptica.co'
  private readonly siteName = 'CompuÓptica'
  private readonly defaultImage = '/images/og-compuoptica.webp'

  private constructor() {}

  static getInstance(): SEOUltrathinkService {
    if (!SEOUltrathinkService.instance) {
      SEOUltrathinkService.instance = new SEOUltrathinkService()
    }
    return SEOUltrathinkService.instance
  }

  /**
   * 🏠 LANDING PAGE SEO ULTRATHINK
   * Optimización avanzada para página principal con contexto colombiano
   */
  generateLandingPageSEO(location?: string): SEOMetadata {
    const cityName = location && COLOMBIAN_LOCATIONS.cities.includes(location) 
      ? location 
      : 'Colombia'
    
    const title = cityName !== 'Colombia' 
      ? `Monturas y Lentes Oftálmicos en ${cityName} | CompuÓptica`
      : 'CompuÓptica - Monturas y Lentes Oftálmicos | Tienda Online Colombia'

    const description = cityName !== 'Colombia'
      ? `Encuentra las mejores monturas y lentes oftálmicos en ${cityName}. Envío gratis, marcas reconocidas y precios desde $89.900. ¡Compra online ahora!`
      : 'Descubre la mejor selección de monturas y lentes oftálmicos en Colombia. Marcas reconocidas, precios competitivos y envío gratis. ¡Compra online ahora!'

    const keywords = [
      'monturas colombia', 'lentes oftalmicos', 'gafas online', 'marcos anteojos',
      'ray ban colombia', 'oakley monturas', 'lentes de vista', 'optica online',
      `monturas ${cityName.toLowerCase()}`, 'gafas baratas', 'lentes con descuento'
    ]

    return {
      title,
      description,
      keywords,
      canonicalUrl: `${this.baseUrl}${location ? `?ciudad=${encodeURIComponent(location)}` : ''}`,
      openGraph: {
        title,
        description,
        image: this.defaultImage,
        type: 'website',
        url: this.baseUrl
      },
      twitter: {
        title,
        description,
        image: this.defaultImage,
        card: 'summary_large_image'
      },
      structuredData: [
        this.generateOrganizationSchema(),
        this.generateWebsiteSchema(),
        this.generateLocalBusinessSchema(cityName),
        this.generateBreadcrumbSchema([
          { name: 'Inicio', url: this.baseUrl }
        ])
      ]
    }
  }

  /**
   * 🛍️ PRODUCT PAGE SEO ULTRATHINK
   * Optimización específica por producto con datos de SIIGO
   */
  generateProductPageSEO(product: Product, location?: string): SEOMetadata {
    const cityContext = location ? ` en ${location}` : ' en Colombia'
    const brandName = product.brand?.name || ''
    const categoryName = product.category?.name || 'Monturas'
    
    // ULTRATHINK: Dynamic title based on product attributes
    const title = `${product.name} ${brandName}${cityContext} | CompuÓptica`
    
    // ULTRATHINK: Rich description with Colombian context
    const price = product.sale_price_cents || product.price_cents
    const formattedPrice = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(price / 100)

    const description = `${product.name} de ${brandName} desde ${formattedPrice}${cityContext}. ${categoryName} premium con envío gratis y garantía. Compra online en CompuÓptica.`
    
    const keywords = [
      product.name.toLowerCase(),
      brandName.toLowerCase(),
      categoryName.toLowerCase(),
      'monturas colombia',
      'lentes oftalmicos',
      `${brandName.toLowerCase()} colombia`,
      location ? `monturas ${location.toLowerCase()}` : 'gafas online',
      'envio gratis',
      'garantia monturas'
    ]

    // ULTRATHINK: Product images optimization - use active images only
    const productImage = product.product_images?.[0]?.image_url || this.defaultImage
    
    return {
      title,
      description,
      keywords,
      canonicalUrl: `${this.baseUrl}/producto/${product.slug}`,
      openGraph: {
        title,
        description,
        image: productImage,
        type: 'product',
        url: `${this.baseUrl}/producto/${product.slug}`
      },
      twitter: {
        title,
        description,
        image: productImage,
        card: 'summary_large_image'
      },
      structuredData: [
        this.generateProductSchema(product),
        this.generateOfferSchema(product),
        this.generateBreadcrumbSchema([
          { name: 'Inicio', url: this.baseUrl },
          { name: 'Catálogo', url: `${this.baseUrl}/catalogo` },
          { name: brandName, url: `${this.baseUrl}/catalogo?marca=${product.brand?.slug}` },
          { name: product.name, url: `${this.baseUrl}/producto/${product.slug}` }
        ])
      ]
    }
  }

  /**
   * 📄 CATALOG PAGE SEO ULTRATHINK
   * Optimización dinámica para catálogo con filtros
   */
  generateCatalogPageSEO(filters?: {
    brand?: string
    category?: string  
    gender?: string
    priceRange?: string
    location?: string
  }): SEOMetadata {
    let title = 'Catálogo de Monturas y Lentes'
    let description = 'Explora nuestro catálogo completo de monturas y lentes oftálmicos'
    const keywords: string[] = ['catalogo monturas', 'lentes colombia', 'gafas online']

    // ULTRATHINK: Dynamic SEO based on filters
    if (filters?.brand) {
      title = `Monturas ${filters.brand} - Catálogo CompuÓptica`
      description = `Descubre la colección completa de monturas ${filters.brand} en Colombia. Precios especiales y envío gratis.`
      keywords.push(`${filters.brand.toLowerCase()} colombia`, `monturas ${filters.brand.toLowerCase()}`)
    }

    if (filters?.category) {
      title = `${filters.category} - ${title}`
      description = `${filters.category} premium en Colombia. ${description}`
      keywords.push(filters.category.toLowerCase())
    }

    if (filters?.location) {
      title = `${title} en ${filters.location}`
      description = `${description} Con entrega rápida en ${filters.location}.`
      keywords.push(`monturas ${filters.location.toLowerCase()}`)
    }

    return {
      title: `${title} | CompuÓptica`,
      description,
      keywords,
      canonicalUrl: `${this.baseUrl}/catalogo${this.buildQueryString(filters)}`,
      openGraph: {
        title: `${title} | CompuÓptica`,
        description,
        image: this.defaultImage,
        type: 'website',
        url: `${this.baseUrl}/catalogo`
      },
      twitter: {
        title: `${title} | CompuÓptica`,
        description,
        image: this.defaultImage,
        card: 'summary_large_image'
      },
      structuredData: [
        this.generateCollectionPageSchema(filters),
        this.generateBreadcrumbSchema([
          { name: 'Inicio', url: this.baseUrl },
          { name: 'Catálogo', url: `${this.baseUrl}/catalogo` }
        ])
      ]
    }
  }

  /**
   * 🗣️ AEO OPTIMIZATION ULTRATHINK
   * Optimización para Answer Engine Optimization (voice search, AI)
   */
  generateAEOContent(context: 'landing' | 'product' | 'catalog', data?: any): AEOContent {
    switch (context) {
      case 'landing':
        return this.generateLandingAEO()
      case 'product':
        return this.generateProductAEO(data as Product)
      case 'catalog':
        return this.generateCatalogAEO(data)
      default:
        return this.generateDefaultAEO()
    }
  }

  // =================== PRIVATE METHODS ===================

  private generateLandingAEO(): AEOContent {
    return {
      faqSchema: {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "¿Dónde puedo comprar monturas oftálmicas en Colombia?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "En CompuÓptica puedes comprar monturas oftálmicas online con envío gratis a toda Colombia. Tenemos marcas reconocidas como Ray-Ban, Oakley y más, con precios desde $89.900 COP."
            }
          },
          {
            "@type": "Question", 
            "name": "¿Cuánto cuestan las monturas oftálmicas en Colombia?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Los precios de monturas en CompuÓptica van desde $89.900 COP hasta $890.000 COP. Ofrecemos opciones para todos los presupuestos con financiación disponible."
            }
          },
          {
            "@type": "Question",
            "name": "¿Hacen envíos gratis en Colombia?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Sí, CompuÓptica ofrece envío gratis a todas las ciudades principales de Colombia: Bogotá, Medellín, Cali, Barranquilla, Cartagena y más. Entregas en 2-5 días hábiles."
            }
          }
        ]
      },
      voiceSearchOptimization: {
        naturalLanguageAnswers: [
          "CompuÓptica es la mejor tienda online de monturas en Colombia",
          "Tenemos envío gratis a toda Colombia en 2 a 5 días hábiles",
          "Nuestros precios van desde ochenta y nueve mil novecientos pesos colombianos",
          "Aceptamos todas las tarjetas de crédito y débito colombianas"
        ],
        conversationalKeywords: [
          "mejor tienda de monturas colombia",
          "monturas baratas con envio gratis",
          "donde comprar lentes oftalmicos",
          "optica online confiable colombia"
        ]
      }
    }
  }

  private generateProductAEO(product: Product): AEOContent {
    const price = product.sale_price_cents || product.price_cents
    const formattedPrice = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(price / 100)

    return {
      faqSchema: {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": `¿Cuánto cuesta ${product.name}?`,
            "acceptedAnswer": {
              "@type": "Answer", 
              "text": `${product.name} de ${product.brand?.name || ''} tiene un precio de ${formattedPrice} con envío gratis incluido en Colombia.`
            }
          },
          {
            "@type": "Question",
            "name": `¿${product.name} tiene garantía?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": `Sí, todas las monturas ${product.brand?.name || ''} incluyendo ${product.name} tienen garantía de 12 meses por defectos de fabricación.`
            }
          }
        ]
      },
      voiceSearchOptimization: {
        naturalLanguageAnswers: [
          `${product.name} de ${product.brand?.name || ''} cuesta ${formattedPrice}`,
          `Está disponible con envío gratis a toda Colombia`,
          `Incluye garantía de doce meses por defectos de fabricación`,
          `Se puede pagar con tarjeta de crédito o débito`
        ],
        conversationalKeywords: [
          `${product.name.toLowerCase()} precio colombia`,
          `monturas ${product.brand?.name?.toLowerCase() || ''} baratas`,
          `${product.name.toLowerCase()} con envio gratis`,
          `comprar ${product.name.toLowerCase()} online`
        ]
      }
    }
  }

  private generateCatalogAEO(filters?: any): AEOContent {
    return {
      faqSchema: {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "¿Qué marcas de monturas tienen disponibles?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "En CompuÓptica tenemos las mejores marcas: Ray-Ban, Oakley, Prada, Gucci, Tom Ford, Persol y muchas más. Todas con garantía oficial en Colombia."
            }
          }
        ]
      },
      voiceSearchOptimization: {
        naturalLanguageAnswers: [
          "Tenemos más de 500 modelos de monturas diferentes",
          "Todas las marcas reconocidas están disponibles",
          "Precios desde ochenta y nueve mil novecientos pesos"
        ],
        conversationalKeywords: [
          "catalogo completo monturas colombia",
          "todas las marcas monturas",
          "mejor seleccion gafas online"
        ]
      }
    }
  }

  private generateDefaultAEO(): AEOContent {
    return {
      faqSchema: {
        "@type": "FAQPage",
        "mainEntity": []
      },
      voiceSearchOptimization: {
        naturalLanguageAnswers: [],
        conversationalKeywords: []
      }
    }
  }

  // =================== SCHEMA GENERATORS ===================

  private generateOrganizationSchema() {
    return {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": this.siteName,
      "url": this.baseUrl,
      "logo": `${this.baseUrl}/images/logo-compuoptica.webp`,
      "description": "Tienda online líder en monturas y lentes oftálmicos en Colombia",
      "telephone": "+57-1-234-5678",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Carrera 15 #93-47",
        "addressLocality": "Bogotá",
        "addressRegion": "Cundinamarca", 
        "postalCode": "110221",
        "addressCountry": "CO"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 4.6097,
        "longitude": -74.0817
      },
      "sameAs": [
        "https://www.instagram.com/compuoptica",
        "https://www.facebook.com/compuoptica",
        "https://twitter.com/compuoptica"
      ]
    }
  }

  private generateWebsiteSchema() {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": this.siteName,
      "url": this.baseUrl,
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${this.baseUrl}/catalogo?q={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    }
  }

  private generateLocalBusinessSchema(city: string) {
    return {
      "@context": "https://schema.org",
      "@type": "OnlineStore",
      "name": `${this.siteName} ${city !== 'Colombia' ? city : ''}`,
      "description": `Monturas y lentes oftálmicos en ${city}`,
      "url": this.baseUrl,
      "areaServed": city !== 'Colombia' ? city : "Colombia",
      "currenciesAccepted": "COP",
      "paymentAccepted": ["Credit Card", "Debit Card", "Bank Transfer"],
      "priceRange": "$89,900 - $890,000 COP",
      "openingHours": "Mo-Fr 08:00-18:00, Sa 09:00-17:00"
    }
  }

  private generateProductSchema(product: Product) {
    const price = product.sale_price_cents || product.price_cents
    const images = product.product_images?.map(img => img.image_url) || [this.defaultImage]
    
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": product.name,
      "description": product.description,
      "image": images,
      "brand": {
        "@type": "Brand",
        "name": product.brand?.name || ""
      },
      "sku": product.sku,
      "mpn": product.sku,
      "category": product.category?.name || "Monturas Oftálmicas",
      "offers": {
        "@type": "Offer",
        "price": (price / 100).toString(),
        "priceCurrency": "COP",
        "availability": product.stock_quantity && product.stock_quantity > 0 
          ? "https://schema.org/InStock" 
          : "https://schema.org/OutOfStock",
        "seller": {
          "@type": "Organization",
          "name": this.siteName
        },
        "url": `${this.baseUrl}/producto/${product.slug}`,
        "priceValidUntil": new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      }
    }
  }

  private generateOfferSchema(product: Product) {
    const price = product.sale_price_cents || product.price_cents
    
    return {
      "@context": "https://schema.org",
      "@type": "Offer",
      "itemOffered": {
        "@type": "Product",
        "name": product.name
      },
      "price": (price / 100).toString(),
      "priceCurrency": "COP",
      "availability": "https://schema.org/InStock",
      "validFrom": new Date().toISOString(),
      "seller": {
        "@type": "Organization", 
        "name": this.siteName
      }
    }
  }

  private generateCollectionPageSchema(filters?: any) {
    return {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": "Catálogo de Monturas",
      "description": "Explora nuestra colección completa de monturas y lentes oftálmicos",
      "url": `${this.baseUrl}/catalogo`,
      "mainEntity": {
        "@type": "ItemList",
        "numberOfItems": "500+",
        "itemListElement": []
      }
    }
  }

  private generateBreadcrumbSchema(breadcrumbs: Array<{name: string, url: string}>) {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "name": crumb.name,
        "item": crumb.url
      }))
    }
  }

  private buildQueryString(filters?: Record<string, any>): string {
    if (!filters) return ''
    
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value.toString())
    })
    
    const queryString = params.toString()
    return queryString ? `?${queryString}` : ''
  }

  /**
   * 🎯 ULTRATHINK: Update page metadata dynamically
   */
  updatePageMetadata(metadata: SEOMetadata): void {
    // Update title
    document.title = metadata.title

    // Update meta tags
    this.updateMetaTag('description', metadata.description)
    this.updateMetaTag('keywords', metadata.keywords.join(', '))
    
    // Update canonical URL
    this.updateLinkTag('canonical', metadata.canonicalUrl)
    
    // Update Open Graph tags
    this.updateMetaTag('og:title', metadata.openGraph.title, 'property')
    this.updateMetaTag('og:description', metadata.openGraph.description, 'property')
    this.updateMetaTag('og:image', metadata.openGraph.image, 'property')
    this.updateMetaTag('og:url', metadata.openGraph.url, 'property')
    
    // Update Twitter tags
    this.updateMetaTag('twitter:title', metadata.twitter.title)
    this.updateMetaTag('twitter:description', metadata.twitter.description)
    this.updateMetaTag('twitter:image', metadata.twitter.image)
    
    // Update structured data
    this.updateStructuredData(metadata.structuredData)
  }

  private updateMetaTag(name: string, content: string, attribute: string = 'name'): void {
    let element = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement
    
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(attribute, name)
      document.head.appendChild(element)
    }
    
    element.content = content
  }

  private updateLinkTag(rel: string, href: string): void {
    let element = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement
    
    if (!element) {
      element = document.createElement('link')
      element.rel = rel
      document.head.appendChild(element)
    }
    
    element.href = href
  }

  private updateStructuredData(schemas: Record<string, any>[]): void {
    // Remove existing structured data
    const existingScripts = document.querySelectorAll('script[type="application/ld+json"][data-dynamic="true"]')
    existingScripts.forEach(script => script.remove())
    
    // Add new structured data
    schemas.forEach(schema => {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-dynamic', 'true')
      script.textContent = JSON.stringify(schema)
      document.head.appendChild(script)
    })
  }
}