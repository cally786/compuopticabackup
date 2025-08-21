// Shipping Notification Email Template Generator
// Optimized template generation for shipping notification emails

import { TemplateRenderer } from '../TemplateRenderer'
import type { RenderContext } from '../TemplateRenderer'

export interface ShippingNotificationData {
  customerEmail: string
  customerName: string
  orderNumber: string
  trackingNumber: string
  carrier: string
  estimatedDelivery: string
  trackingUrl: string
  items: Array<{
    name: string
    brand: string
    quantity: number
  }>
}

export class ShippingNotificationTemplate {
  /**
   * Generate HTML content for shipping notification email
   */
  static generateHTML(data: ShippingNotificationData): string {
    const context: RenderContext = {
      variables: {
        ...data,
        companyName: 'CompuÓptica',
        supportEmail: 'soporte@compuoptica.co',
        supportWhatsApp: '+57 300 123 4567',
        websiteUrl: 'https://compuoptica.co'
      }
    }

    const headerTemplate = `
      <div class="email-header" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
        <h1>📦 ¡Tu pedido está en camino!</h1>
        <p>Tu pedido ha sido enviado y pronto llegará a tu puerta</p>
      </div>
    `

    const contentTemplate = `
      <div class="email-content">
        <h2>¡Hola {{customerName}}!</h2>
        <p>¡Excelentes noticias! Tu pedido <strong>{{orderNumber}}</strong> ha sido enviado y está en camino hacia ti.</p>
        
        <div class="success-box">
          <h3>🚚 Información de Envío</h3>
          <table class="data-table">
            <tr>
              <td><strong>Transportadora:</strong></td>
              <td>{{carrier}}</td>
            </tr>
            <tr>
              <td><strong>Número de Rastreo:</strong></td>
              <td style="font-family: monospace; font-size: 18px; font-weight: bold; color: #0ea5e9;">{{trackingNumber}}</td>
            </tr>
            <tr>
              <td><strong>Entrega Estimada:</strong></td>
              <td>{{estimatedDelivery}}</td>
            </tr>
          </table>
          
          <div style="text-align: center; margin: 20px 0;">
            <a href="{{trackingUrl}}" class="btn btn-success">🔍 Rastrear Pedido</a>
          </div>
        </div>

        <h3>📦 Productos en tu Pedido</h3>
        <div class="card">
          {{#each items}}
          <div style="padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
            <strong>{{name}}</strong> <small style="color: #6b7280;">({{brand}})</small><br>
            <small>Cantidad: {{quantity}}</small>
          </div>
          {{/each}}
        </div>

        <div class="info-box">
          <h3>📋 ¿Qué sigue?</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>Recibirás actualizaciones automáticas sobre el estado de tu envío</li>
            <li>El paquete será entregado en la dirección que proporcionaste</li>
            <li>Una vez entregado, te enviaremos una confirmación</li>
            <li>Si no estás en casa, el transportista dejará un aviso de entrega</li>
          </ul>
        </div>

        <div class="highlight-box">
          <h3>💡 Consejos para la Entrega</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>Mantén tu teléfono disponible - el transportista puede contactarte</li>
            <li>Ten tu cédula lista para recibir el paquete</li>
            <li>Si no puedes estar presente, designa a alguien de confianza</li>
          </ul>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="{{trackingUrl}}" class="btn">Ver Estado del Envío</a>
          <a href="{{websiteUrl}}/account/orders" class="btn btn-secondary">Mi Cuenta</a>
        </div>
      </div>
    `

    const footerTemplate = `
      <div class="email-footer">
        <p><strong>{{companyName}}</strong> - Tu óptica de confianza</p>
        <p>¿Necesitas ayuda? Contáctanos:</p>
        <p>📧 {{supportEmail}} • 📱 WhatsApp: {{supportWhatsApp}}</p>
        <p><small>Horario de atención: Lunes a Viernes 8:00 AM - 6:00 PM</small></p>
      </div>
    `

    const fullContent = headerTemplate + contentTemplate + footerTemplate
    const renderedContent = TemplateRenderer.renderTemplate(fullContent, context)
    
    return TemplateRenderer.generateEmailWrapper(renderedContent, 'Pedido Enviado')
  }

  /**
   * Generate plain text content for shipping notification email
   */
  static generateText(data: ShippingNotificationData): string {
    const context: RenderContext = {
      variables: {
        ...data,
        companyName: 'CompuÓptica',
        supportEmail: 'soporte@compuoptica.co',
        supportWhatsApp: '+57 300 123 4567'
      }
    }

    const template = `
{{companyName}} - TU PEDIDO ESTÁ EN CAMINO

¡Hola {{customerName}}!

¡Excelentes noticias! Tu pedido {{orderNumber}} ha sido enviado y está en camino hacia ti.

INFORMACIÓN DE ENVÍO:
- Transportadora: {{carrier}}
- Número de Rastreo: {{trackingNumber}}
- Entrega Estimada: {{estimatedDelivery}}

PRODUCTOS EN TU PEDIDO:
{{#each items}}- {{name}} ({{brand}}) x{{quantity}}
{{/each}}

¿QUÉ SIGUE?
- Recibirás actualizaciones automáticas sobre el estado de tu envío
- El paquete será entregado en la dirección que proporcionaste
- Una vez entregado, te enviaremos una confirmación
- Si no estás en casa, el transportista dejará un aviso de entrega

CONSEJOS PARA LA ENTREGA:
- Mantén tu teléfono disponible - el transportista puede contactarte
- Ten tu cédula lista para recibir el paquete
- Si no puedes estar presente, designa a alguien de confianza

Rastrear pedido: {{trackingUrl}}

¿Necesitas ayuda?
📧 {{supportEmail}}
📱 WhatsApp: {{supportWhatsApp}}

{{companyName}} - Tu óptica de confianza
Horario de atención: Lunes a Viernes 8:00 AM - 6:00 PM
    `

    return TemplateRenderer.renderTemplate(template, context)
  }

  /**
   * Generate email subject
   */
  static generateSubject(data: ShippingNotificationData): string {
    return `¡Tu pedido ${data.orderNumber} está en camino! 📦`
  }
}