// Order Confirmation Email Template Generator
// Optimized template generation for order confirmation emails

import { TemplateRenderer } from '../TemplateRenderer'
import type { RenderContext } from '../TemplateRenderer'

export interface OrderConfirmationData {
  customerEmail: string
  customerName: string
  orderNumber: string
  orderDate: string
  items: Array<{
    name: string
    brand: string
    quantity: number
    price: number
    image: string
  }>
  subtotal: number
  shipping: number
  tax: number
  total: number
  shippingAddress: {
    street: string
    city: string
    department: string
    zipCode: string
  }
  paymentMethod: string
  estimatedDelivery?: string
}

export class OrderConfirmationTemplate {
  /**
   * Generate HTML content for order confirmation email
   */
  static generateHTML(data: OrderConfirmationData): string {
    const context: RenderContext = {
      variables: {
        ...data,
        companyName: 'CompuÓptica',
        supportEmail: 'soporte@compuoptica.co',
        supportPhone: '+57 1 234 5678',
        websiteUrl: 'https://compuoptica.co',
        accountUrl: 'https://compuoptica.co/account/orders'
      }
    }

    const headerTemplate = `
      <div class="email-header">
        <h1>¡Gracias por tu compra!</h1>
        <p>Hemos recibido tu pedido correctamente</p>
      </div>
    `

    const contentTemplate = `
      <div class="email-content">
        <h2>Hola {{customerName}},</h2>
        <p>Hemos recibido tu pedido <strong>{{orderNumber}}</strong> y lo estamos preparando para envío.</p>
        
        <div class="card">
          <h3>📋 Resumen del Pedido</h3>
          <table class="data-table">
            <tr>
              <td><strong>Número de Pedido:</strong></td>
              <td>{{orderNumber}}</td>
            </tr>
            <tr>
              <td><strong>Fecha:</strong></td>
              <td>{{orderDate}}</td>
            </tr>
            {{#if estimatedDelivery}}
            <tr>
              <td><strong>Entrega Estimada:</strong></td>
              <td>{{estimatedDelivery}}</td>
            </tr>
            {{/if}}
          </table>
        </div>

        <h3>🛍️ Productos Pedidos</h3>
        <table class="data-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Precio</th>
            </tr>
          </thead>
          <tbody>
            {{#each items}}
            <tr>
              <td>
                <strong>{{name}}</strong><br>
                <small style="color: #6b7280;">{{brand}}</small>
              </td>
              <td>{{quantity}}</td>
              <td>{{price}}</td>
            </tr>
            {{/each}}
          </tbody>
        </table>

        <table class="data-table" style="margin-top: 20px;">
          <tr>
            <td><strong>Subtotal</strong></td>
            <td><strong>{{subtotal}}</strong></td>
          </tr>
          <tr>
            <td><strong>Envío</strong></td>
            <td><strong>{{shipping}}</strong></td>
          </tr>
          <tr>
            <td><strong>IVA (19%)</strong></td>
            <td><strong>{{tax}}</strong></td>
          </tr>
          <tr class="total-row">
            <td><strong>TOTAL</strong></td>
            <td><strong>{{total}}</strong></td>
          </tr>
        </table>

        <div class="info-box">
          <h3>📍 Dirección de Envío</h3>
          <p>
            {{shippingAddress.street}}<br>
            {{shippingAddress.city}}, {{shippingAddress.department}}<br>
            {{shippingAddress.zipCode}}
          </p>
        </div>

        <div class="highlight-box">
          <h3>💳 Método de Pago</h3>
          <p>{{paymentMethod}}</p>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="{{accountUrl}}" class="btn">Ver Estado del Pedido</a>
        </div>

        <h3>❓ ¿Qué sigue?</h3>
        <ul>
          <li>Procesaremos tu pedido en las próximas 24 horas</li>
          <li>Te enviaremos una confirmación cuando sea despachado</li>
          <li>Recibirás actualizaciones sobre el estado de tu envío</li>
        </ul>
      </div>
    `

    const footerTemplate = `
      <div class="email-footer">
        <p><strong>{{companyName}}</strong> - Tu óptica de confianza</p>
        <p>Bogotá, Colombia • {{supportPhone}} • {{supportEmail}}</p>
        <p><small>Este es un email automático, por favor no responder directamente.</small></p>
      </div>
    `

    const fullContent = headerTemplate + contentTemplate + footerTemplate
    const renderedContent = TemplateRenderer.renderTemplate(fullContent, context)
    
    return TemplateRenderer.generateEmailWrapper(renderedContent, 'Confirmación de Pedido')
  }

  /**
   * Generate plain text content for order confirmation email
   */
  static generateText(data: OrderConfirmationData): string {
    const context: RenderContext = {
      variables: {
        ...data,
        companyName: 'CompuÓptica',
        supportEmail: 'soporte@compuoptica.co',
        supportPhone: '+57 1 234 5678',
        accountUrl: 'https://compuoptica.co/account/orders'
      }
    }

    const template = `
{{companyName}} - CONFIRMACIÓN DE PEDIDO

Hola {{customerName}},

Hemos recibido tu pedido {{orderNumber}} y lo estamos preparando para envío.

RESUMEN DEL PEDIDO:
- Número: {{orderNumber}}
- Fecha: {{orderDate}}
{{#if estimatedDelivery}}- Entrega Estimada: {{estimatedDelivery}}{{/if}}

PRODUCTOS:
{{#each items}}- {{name}} ({{brand}}) x{{quantity}}: {{price}}
{{/each}}

TOTALES:
Subtotal: {{subtotal}}
Envío: {{shipping}}
IVA (19%): {{tax}}
TOTAL: {{total}}

DIRECCIÓN DE ENVÍO:
{{shippingAddress.street}}
{{shippingAddress.city}}, {{shippingAddress.department}}
{{shippingAddress.zipCode}}

MÉTODO DE PAGO:
{{paymentMethod}}

¿QUÉ SIGUE?
- Procesaremos tu pedido en las próximas 24 horas
- Te enviaremos una confirmación cuando sea despachado
- Recibirás actualizaciones sobre el estado de tu envío

Ver estado del pedido: {{accountUrl}}

{{companyName}} - Tu óptica de confianza
Bogotá, Colombia • {{supportPhone}} • {{supportEmail}}
Este es un email automático, por favor no responder directamente.
    `

    return TemplateRenderer.renderTemplate(template, context)
  }

  /**
   * Generate email subject
   */
  static generateSubject(data: OrderConfirmationData): string {
    return `Confirmación de Pedido ${data.orderNumber} - CompuÓptica`
  }
}