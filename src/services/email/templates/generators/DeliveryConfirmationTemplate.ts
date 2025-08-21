// Delivery Confirmation Email Template Generator
// Optimized template generation for delivery confirmation emails

import { TemplateRenderer } from '../TemplateRenderer'
import type { RenderContext } from '../TemplateRenderer'

export interface DeliveryConfirmationData {
  customerEmail: string
  customerName: string
  orderNumber: string
  deliveryDate: string
  items: Array<{
    name: string
    brand: string
    quantity: number
  }>
  reviewUrl: string
}

export class DeliveryConfirmationTemplate {
  /**
   * Generate HTML content for delivery confirmation email
   */
  static generateHTML(data: DeliveryConfirmationData): string {
    const context: RenderContext = {
      variables: {
        ...data,
        companyName: 'CompuÓptica',
        supportEmail: 'soporte@compuoptica.co',
        supportPhone: '+57 1 234 5678',
        supportWhatsApp: '+57 300 123 4567',
        websiteUrl: 'https://compuoptica.co',
        accountUrl: 'https://compuoptica.co/account/orders',
        socialInstagram: 'https://instagram.com/compuoptica',
        socialFacebook: 'https://facebook.com/compuoptica'
      }
    }

    const headerTemplate = `
      <div class="email-header" style="background: linear-gradient(135deg, #059669 0%, #047857 100%);">
        <h1>✅ ¡Pedido Entregado!</h1>
        <p>Tu pedido ha llegado exitosamente a su destino</p>
      </div>
    `

    const contentTemplate = `
      <div class="email-content">
        <h2>¡Hola {{customerName}}!</h2>
        <p>¡Genial! Tu pedido <strong>{{orderNumber}}</strong> ha sido entregado exitosamente. Esperamos que disfrutes tus nuevos lentes.</p>
        
        <div class="success-box">
          <h3>🎉 Entrega Completada</h3>
          <table class="data-table">
            <tr>
              <td><strong>Número de Pedido:</strong></td>
              <td>{{orderNumber}}</td>
            </tr>
            <tr>
              <td><strong>Fecha de Entrega:</strong></td>
              <td>{{deliveryDate}}</td>
            </tr>
          </table>
        </div>

        <h3>📦 Productos Entregados</h3>
        <div class="card">
          {{#each items}}
          <div style="padding: 12px 0; border-bottom: 1px solid #e5e7eb; display: flex; align-items: center;">
            <div style="margin-right: 10px; color: #10b981; font-size: 18px;">✓</div>
            <div>
              <strong>{{name}}</strong> <small style="color: #6b7280;">({{brand}})</small><br>
              <small>Cantidad: {{quantity}}</small>
            </div>
          </div>
          {{/each}}
        </div>

        <div class="highlight-box">
          <h3>⭐ ¿Cómo estuvo tu experiencia?</h3>
          <p>Tu opinión es muy importante para nosotros. Ayúdanos a mejorar dejando una reseña sobre tu compra y la calidad de nuestro servicio.</p>
          
          <div style="text-align: center; margin: 20px 0;">
            <a href="{{reviewUrl}}" class="btn btn-warning">⭐ Escribir Reseña</a>
          </div>
        </div>

        <div class="info-box">
          <h3>🎁 Beneficios para ti</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li><strong>Garantía:</strong> Todos nuestros productos tienen garantía de 12 meses</li>
            <li><strong>Descuentos:</strong> Como cliente frecuente, recibirás ofertas exclusivas</li>
            <li><strong>Soporte:</strong> Nuestro equipo está disponible para cualquier consulta</li>
            <li><strong>Cambios:</strong> Tienes 30 días para cambios por talla (aplican condiciones)</li>
          </ul>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="{{accountUrl}}" class="btn">Mi Historial de Pedidos</a>
          <a href="{{websiteUrl}}/catalog" class="btn btn-secondary">Ver Más Productos</a>
        </div>

        <div class="card">
          <h3>🆘 ¿Necesitas Ayuda?</h3>
          <p>Si tienes algún problema con tu pedido o necesitas asistencia, no dudes en contactarnos:</p>
          <ul style="margin: 10px 0; padding-left: 20px;">
            <li>📧 Email: {{supportEmail}}</li>
            <li>📱 WhatsApp: {{supportWhatsApp}}</li>
            <li>📞 Teléfono: {{supportPhone}}</li>
          </ul>
          <p><small>Horario de atención: Lunes a Viernes 8:00 AM - 6:00 PM, Sábados 9:00 AM - 4:00 PM</small></p>
        </div>

        <div style="text-align: center; margin: 30px 0; padding: 20px; background: #f8fafc; border-radius: 8px;">
          <h3>📱 Síguenos en Redes Sociales</h3>
          <p>¡No te pierdas nuestras ofertas exclusivas y novedades!</p>
          <div style="margin: 15px 0;">
            <a href="{{socialInstagram}}" style="display: inline-block; margin: 0 10px; padding: 10px 20px; background: #e1306c; color: white; text-decoration: none; border-radius: 25px;">📷 Instagram</a>
            <a href="{{socialFacebook}}" style="display: inline-block; margin: 0 10px; padding: 10px 20px; background: #1877f2; color: white; text-decoration: none; border-radius: 25px;">👍 Facebook</a>
          </div>
        </div>
      </div>
    `

    const footerTemplate = `
      <div class="email-footer">
        <p><strong>¡Gracias por elegir {{companyName}}!</strong></p>
        <p>Tu óptica de confianza en Colombia</p>
        <p>{{supportPhone}} • {{supportEmail}}</p>
        <p style="margin-top: 15px;"><small>¿No quieres recibir estos emails? <a href="#" style="color: #6b7280;">Cancelar suscripción</a></small></p>
      </div>
    `

    const fullContent = headerTemplate + contentTemplate + footerTemplate
    const renderedContent = TemplateRenderer.renderTemplate(fullContent, context)
    
    return TemplateRenderer.generateEmailWrapper(renderedContent, 'Pedido Entregado')
  }

  /**
   * Generate plain text content for delivery confirmation email
   */
  static generateText(data: DeliveryConfirmationData): string {
    const context: RenderContext = {
      variables: {
        ...data,
        companyName: 'CompuÓptica',
        supportEmail: 'soporte@compuoptica.co',
        supportPhone: '+57 1 234 5678',
        supportWhatsApp: '+57 300 123 4567',
        accountUrl: 'https://compuoptica.co/account/orders',
        catalogUrl: 'https://compuoptica.co/catalog'
      }
    }

    const template = `
{{companyName}} - PEDIDO ENTREGADO

¡Hola {{customerName}}!

¡Genial! Tu pedido {{orderNumber}} ha sido entregado exitosamente.

DETALLES DE LA ENTREGA:
- Número de Pedido: {{orderNumber}}
- Fecha de Entrega: {{deliveryDate}}

PRODUCTOS ENTREGADOS:
{{#each items}}✓ {{name}} ({{brand}}) x{{quantity}}
{{/each}}

¿CÓMO ESTUVO TU EXPERIENCIA?
Tu opinión es muy importante para nosotros. Ayúdanos a mejorar dejando una reseña:
{{reviewUrl}}

BENEFICIOS PARA TI:
- Garantía: Todos nuestros productos tienen garantía de 12 meses
- Descuentos: Como cliente frecuente, recibirás ofertas exclusivas
- Soporte: Nuestro equipo está disponible para cualquier consulta
- Cambios: Tienes 30 días para cambios por talla (aplican condiciones)

¿NECESITAS AYUDA?
Si tienes algún problema con tu pedido:
📧 {{supportEmail}}
📱 WhatsApp: {{supportWhatsApp}}
📞 {{supportPhone}}

Horario: Lunes a Viernes 8:00 AM - 6:00 PM, Sábados 9:00 AM - 4:00 PM

Mi cuenta: {{accountUrl}}
Ver más productos: {{catalogUrl}}

¡Gracias por elegir {{companyName}}!
Tu óptica de confianza en Colombia
    `

    return TemplateRenderer.renderTemplate(template, context)
  }

  /**
   * Generate email subject
   */
  static generateSubject(data: DeliveryConfirmationData): string {
    return `¡Tu pedido ${data.orderNumber} ha sido entregado! ✅`
  }
}