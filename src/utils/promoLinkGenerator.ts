/**
 * Utility para generar enlaces de páginas promocionales
 * Estilo landing pages de cursos con alta conversión
 */

export interface PromoLinkConfig {
  brand: string
  campaign: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
}

/**
 * Genera URL para página promocional
 */
export const generatePromoLink = (config: PromoLinkConfig): string => {
  const baseUrl = window.location.origin
  let url = `${baseUrl}/promo/${config.brand}/${config.campaign}`
  
  // Agregar parámetros UTM para tracking
  const params = new URLSearchParams()
  if (config.utm_source) params.append('utm_source', config.utm_source)
  if (config.utm_medium) params.append('utm_medium', config.utm_medium)
  if (config.utm_campaign) params.append('utm_campaign', config.utm_campaign)
  
  if (params.toString()) {
    url += `?${params.toString()}`
  }
  
  return url
}

/**
 * Campañas promocionales predefinidas
 */
export const PROMO_CAMPAIGNS = {
  // Ray-Ban Campaigns
  'ray-ban': {
    'verano-2025': {
      title: 'Ray-Ban Verano 2025',
      description: 'Protección UV Premium con descuentos hasta 30%',
      targetAudience: 'Jóvenes profesionales 25-45 años',
      seasonal: true,
      validUntil: '2025-03-31'
    },
    'aviator-clasico': {
      title: 'Ray-Ban Aviator Clásico',
      description: 'El icónico Aviator con envío gratis',
      targetAudience: 'Amantes del estilo clásico',
      seasonal: false,
      validUntil: '2025-12-31'
    }
  },
  
  // Oakley Campaigns
  'oakley': {
    'deportivo-2025': {
      title: 'Oakley Performance 2025',
      description: 'Tecnología PRIZM para atletas',
      targetAudience: 'Deportistas y atletas',
      seasonal: false,
      validUntil: '2025-12-31'
    },
    'ciclismo-pro': {
      title: 'Oakley Ciclismo Pro',
      description: 'Lentes especializados para ciclistas',
      targetAudience: 'Ciclistas profesionales y aficionados',
      seasonal: false,
      validUntil: '2025-12-31'
    }
  },
  
  // Polo Ralph Lauren Campaigns
  'polo-ralph-lauren': {
    'elegancia-urbana': {
      title: 'Polo Ralph Lauren Elegancia Urbana',
      description: 'Sofisticación y estilo premium',
      targetAudience: 'Ejecutivos y profesionales',
      seasonal: false,
      validUntil: '2025-12-31'
    }
  }
}

/**
 * Genera múltiples enlaces para una campaña (para diferentes canales)
 */
export const generateMultiChannelLinks = (brand: string, campaign: string) => {
  const baseConfig = { brand, campaign }
  
  return {
    // Redes sociales
    facebook: generatePromoLink({
      ...baseConfig,
      utm_source: 'facebook',
      utm_medium: 'social',
      utm_campaign: `${brand}-${campaign}-fb`
    }),
    
    instagram: generatePromoLink({
      ...baseConfig,
      utm_source: 'instagram',
      utm_medium: 'social',
      utm_campaign: `${brand}-${campaign}-ig`
    }),
    
    whatsapp: generatePromoLink({
      ...baseConfig,
      utm_source: 'whatsapp',
      utm_medium: 'messaging',
      utm_campaign: `${brand}-${campaign}-wa`
    }),
    
    // Email marketing
    email: generatePromoLink({
      ...baseConfig,
      utm_source: 'email',
      utm_medium: 'email',
      utm_campaign: `${brand}-${campaign}-newsletter`
    }),
    
    // Google Ads
    googleAds: generatePromoLink({
      ...baseConfig,
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: `${brand}-${campaign}-adwords`
    }),
    
    // Sin tracking (para compartir directo)
    direct: generatePromoLink(baseConfig)
  }
}

/**
 * Genera mensaje para WhatsApp con enlace promocional
 */
export const generateWhatsAppMessage = (brand: string, campaign: string): string => {
  const campaignInfo = PROMO_CAMPAIGNS[brand as keyof typeof PROMO_CAMPAIGNS]?.[campaign]
  const link = generatePromoLink({
    brand,
    campaign,
    utm_source: 'whatsapp',
    utm_medium: 'messaging'
  })
  
  if (!campaignInfo) {
    return `🕶️ ¡Oferta especial en CompuÓptica! Ver detalles: ${link}`
  }
  
  return `🕶️ *${campaignInfo.title}*
  
${campaignInfo.description}

✅ Envío GRATIS en 24-48h
✅ Garantía 30 días
✅ Descuentos exclusivos

¡Ver oferta ahora! 👇
${link}

*Oferta por tiempo limitado*`
}

/**
 * Genera contenido para redes sociales
 */
export const generateSocialContent = (brand: string, campaign: string) => {
  const campaignInfo = PROMO_CAMPAIGNS[brand as keyof typeof PROMO_CAMPAIGNS]?.[campaign]
  const links = generateMultiChannelLinks(brand, campaign)
  
  return {
    facebook: {
      text: `🕶️ ${campaignInfo?.title || 'Oferta Especial'}\n\n${campaignInfo?.description || 'Descuentos increíbles en lentes premium'}\n\n✅ Envío gratis\n✅ Garantía total\n✅ Precios especiales\n\n¡No te lo pierdas!`,
      link: links.facebook,
      hashtags: ['#CompuOptica', '#Lentes', '#Ofertas', `#${brand.replace('-', '')}`]
    },
    
    instagram: {
      text: `🕶️ ${campaignInfo?.title || 'Oferta Especial'}\n\n${campaignInfo?.description || 'Descuentos increíbles'}\n\nLink en bio 👆\n\n#CompuOptica #Lentes #${brand.replace('-', '')}`,
      link: links.instagram,
      storyText: '¡Swipe up para ver la oferta!'
    }
  }
}

/**
 * Ejemplos de URLs generadas (para documentación)
 */
export const EXAMPLE_URLS = {
  'Ray-Ban Verano 2025': '/promo/ray-ban/verano-2025',
  'Ray-Ban Aviator Clásico': '/promo/ray-ban/aviator-clasico',
  'Oakley Deportivo': '/promo/oakley/deportivo-2025',
  'Oakley Ciclismo': '/promo/oakley/ciclismo-pro',
  'Polo Ralph Lauren Elegancia': '/promo/polo-ralph-lauren/elegancia-urbana'
}

/**
 * Validador de campañas
 */
export const isValidCampaign = (brand: string, campaign: string): boolean => {
  return !!(PROMO_CAMPAIGNS[brand as keyof typeof PROMO_CAMPAIGNS]?.[campaign])
}

/**
 * Lista todas las campañas disponibles
 */
export const getAllCampaigns = () => {
  const campaigns: Array<{brand: string, campaign: string, config: any}> = []
  
  Object.entries(PROMO_CAMPAIGNS).forEach(([brand, brandCampaigns]) => {
    Object.entries(brandCampaigns).forEach(([campaign, config]) => {
      campaigns.push({ brand, campaign, config })
    })
  })
  
  return campaigns
}