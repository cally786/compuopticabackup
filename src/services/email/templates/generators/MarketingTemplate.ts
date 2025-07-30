// Marketing Email Template Generator
// Optimized template generation for marketing and promotional emails

import { TemplateRenderer } from '../TemplateRenderer'
import type { RenderContext } from '../TemplateRenderer'

export interface MarketingCampaignData {
  id: string
  name: string
  type: 'newsletter' | 'promotion' | 'new_arrivals' | 'sale'
  content: string
  products?: Array<{
    id: string
    name: string
    brand: string
    price: number
    salePrice?: number
    image: string
    url: string
  }>
  promoCode?: string
  validUntil?: string
}

export interface MarketingRecipient {
  email: string
  name: string
  preferences?: Record<string, any>
}

export class MarketingTemplate {
  /**
   * Generate HTML content for marketing email
   */
  static generateHTML(campaign: MarketingCampaignData, recipient: MarketingRecipient): string {
    const context: RenderContext = {
      variables: {
        ...campaign,
        recipientName: recipient.name,
        recipientEmail: recipient.email,
        companyName: 'CompuÓptica',
        websiteUrl: 'https://compuoptica.co',
        catalogUrl: 'https://compuoptica.co/catalog',
        unsubscribeUrl: `https://compuoptica.co/unsubscribe?email=${encodeURIComponent(recipient.email)}`,
        socialInstagram: 'https://instagram.com/compuoptica',
        socialFacebook: 'https://facebook.com/compuoptica',
        supportEmail: 'soporte@compuoptica.co'
      }
    }

    const headerTemplate = this.getHeaderTemplate(campaign.type)
    const contentTemplate = this.getContentTemplate(campaign.type)
    const footerTemplate = this.getFooterTemplate()

    const fullContent = headerTemplate + contentTemplate + footerTemplate
    const renderedContent = TemplateRenderer.renderTemplate(fullContent, context)
    
    return TemplateRenderer.generateEmailWrapper(renderedContent, campaign.name)
  }

  /**
   * Generate plain text content for marketing email
   */
  static generateText(campaign: MarketingCampaignData, recipient: MarketingRecipient): string {
    const context: RenderContext = {
      variables: {
        ...campaign,
        recipientName: recipient.name,
        companyName: 'CompuÓptica',
        catalogUrl: 'https://compuoptica.co/catalog',
        unsubscribeUrl: `https://compuoptica.co/unsubscribe?email=${encodeURIComponent(recipient.email)}`
      }
    }

    const template = `
{{companyName}} - {{name}}

Hola {{recipientName}},

{{content}}

{{#if promoCode}}
CÓDIGO DE DESCUENTO: {{promoCode}}
{{#if validUntil}}Válido hasta: {{validUntil}}{{/if}}
{{/if}}

{{#if products}}
PRODUCTOS DESTACADOS:
{{#each products}}- {{name}} ({{brand}}): {{#if salePrice}}{{salePrice}} (antes {{price}}){{else}}{{price}}{{/if}}
  Ver producto: {{url}}
{{/each}}
{{/if}}

Ver catálogo completo: {{catalogUrl}}

{{companyName}} - Tu óptica de confianza
¿No quieres recibir estos emails? {{unsubscribeUrl}}
    `

    return TemplateRenderer.renderTemplate(template, context)
  }

  /**
   * Get header template based on campaign type
   */
  private static getHeaderTemplate(type: string): string {
    const headers = {
      newsletter: `
        <div class="email-header" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);">
          <h1>📰 Newsletter CompuÓptica</h1>
          <p>Las últimas novedades y ofertas para ti</p>
        </div>
      `,
      promotion: `
        <div class="email-header" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);">
          <h1>🎯 {{name}}</h1>
          <p>¡No te pierdas esta oferta especial!</p>
        </div>
      `,
      new_arrivals: `
        <div class="email-header" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
          <h1>✨ {{name}}</h1>
          <p>Descubre las últimas tendencias en lentes</p>
        </div>
      `,
      sale: `
        <div class="email-header" style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);">
          <h1>🔥 {{name}}</h1>
          <p>¡Ofertas increíbles por tiempo limitado!</p>
        </div>
      `
    }

    return headers[type as keyof typeof headers] || headers.newsletter
  }

  /**
   * Get content template based on campaign type
   */
  private static getContentTemplate(type: string): string {
    const baseContent = `
      <div class="email-content">
        <h2>Hola {{recipientName}},</h2>
        <div style="margin: 20px 0;">
          {{content}}
        </div>

        {{#if promoCode}}
        <div class="highlight-box">
          <h3>🎫 Código de Descuento Exclusivo</h3>
          <div style="text-align: center;">
            <div style="display: inline-block; background: #fbbf24; color: #92400e; padding: 15px 30px; border-radius: 8px; font-size: 24px; font-weight: bold; letter-spacing: 2px; margin: 10px 0;">
              {{promoCode}}
            </div>
            {{#if validUntil}}
            <p style="margin: 10px 0; color: #dc2626; font-weight: bold;">
              ⏰ Válido hasta: {{validUntil}}
            </p>
            {{/if}}
          </div>
        </div>
        {{/if}}

        {{#if products}}
        <h3>🛍️ Productos Destacados</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin: 20px 0;">
          {{#each products}}
          <div class="card" style="text-align: center;">
            <img src="{{image}}" alt="{{name}}" style="width: 100%; max-width: 200px; height: auto; border-radius: 6px; margin-bottom: 10px;">
            <h4 style="margin: 10px 0 5px 0;">{{name}}</h4>
            <p style="color: #6b7280; margin: 0 0 10px 0; font-size: 14px;">{{brand}}</p>
            <div style="margin: 10px 0;">
              {{#if salePrice}}
              <span style="color: #dc2626; font-weight: bold; font-size: 18px;">{{salePrice}}</span>
              <span style="text-decoration: line-through; color: #6b7280; margin-left: 8px;">{{price}}</span>
              {{else}}
              <span style="font-weight: bold; font-size: 18px;">{{price}}</span>
              {{/if}}
            </div>
            <a href="{{url}}" class="btn" style="font-size: 14px; padding: 10px 20px;">Ver Producto</a>
          </div>
          {{/each}}
        </div>
        {{/if}}

        <div style="text-align: center; margin: 40px 0;">
          <a href="{{catalogUrl}}" class="btn" style="font-size: 18px; padding: 15px 30px;">🔍 Ver Catálogo Completo</a>
        </div>
    `

    const typeSpecificContent = {
      newsletter: baseContent + `
        <div class="info-box">
          <h3>📅 Este Mes en CompuÓptica</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>Nuevas monturas de diseñador</li>
            <li>Promociones en lentes de contacto</li>
            <li>Servicio de optometría con cita previa</li>
            <li>Descuentos especiales para estudiantes</li>
          </ul>
        </div>
      `,
      promotion: baseContent + `
        <div class="highlight-box">
          <h3>⚡ ¡Oferta por Tiempo Limitado!</h3>
          <p style="text-align: center; font-size: 16px; margin: 15px 0;">
            Esta promoción es válida solo por unos días. ¡No dejes pasar la oportunidad de renovar tus lentes con los mejores precios!
          </p>
        </div>
      `,
      sale: baseContent + `
        <div style="background: linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%); padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
          <h3 style="color: #92400e; margin: 0 0 10px 0;">🏃‍♂️ ¡Últimas Horas!</h3>
          <p style="color: #92400e; margin: 0; font-size: 16px;">
            Esta venta especial termina pronto. Aprovecha estos precios únicos antes de que sea demasiado tarde.
          </p>
        </div>
      `,
      new_arrivals: baseContent + `
        <div class="success-box">
          <h3>🆕 Lo Más Nuevo</h3>
          <p>Estas monturas acaban de llegar a nuestra tienda. Sé el primero en estrenar las últimas tendencias en el mundo de la óptica.</p>
        </div>
      `
    }

    return (typeSpecificContent[type as keyof typeof typeSpecificContent] || typeSpecificContent.newsletter) + `
      </div>
    `
  }

  /**
   * Get footer template
   */
  private static getFooterTemplate(): string {
    return `
      <div class="email-footer">
        <div style="margin-bottom: 20px;">
          <h4 style="margin: 0 0 10px 0; color: #374151;">Síguenos en Redes Sociales</h4>
          <div>
            <a href="{{socialInstagram}}" style="display: inline-block; margin: 5px 10px; color: #6b7280; text-decoration: none;">📷 Instagram</a>
            <a href="{{socialFacebook}}" style="display: inline-block; margin: 5px 10px; color: #6b7280; text-decoration: none;">👍 Facebook</a>
          </div>
        </div>
        
        <p><strong>{{companyName}}</strong> - Tu óptica de confianza</p>
        <p>📧 {{supportEmail}} | 📍 Bogotá, Colombia</p>
        
        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="font-size: 12px; color: #9ca3af;">
            Recibes este email porque te suscribiste a nuestras comunicaciones.<br>
            <a href="{{unsubscribeUrl}}" style="color: #6b7280;">Cancelar suscripción</a> | 
            <a href="{{websiteUrl}}/privacy" style="color: #6b7280;">Política de Privacidad</a>
          </p>
        </div>
      </div>
    `
  }

  /**
   * Generate email subject based on campaign type
   */
  static generateSubject(campaign: MarketingCampaignData, recipient: MarketingRecipient): string {
    const subjectTemplates = {
      newsletter: `📰 Newsletter ${new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })} - CompuÓptica`,
      promotion: `🎯 ${campaign.name} - ¡Oferta Especial para ti!`,
      new_arrivals: `✨ ${campaign.name} - Nuevas Tendencias`,
      sale: `🔥 ${campaign.name} - ¡Solo por Tiempo Limitado!`
    }

    return subjectTemplates[campaign.type] || campaign.name
  }
}