// Template Rendering Engine
// Centralized formatting utilities and content generation

export interface TemplateVariables {
  [key: string]: any
}

export interface RenderContext {
  variables: TemplateVariables
  locale?: string
  currency?: string
  timezone?: string
}

export class TemplateRenderer {
  private static readonly DEFAULT_LOCALE = 'es-CO'
  private static readonly DEFAULT_CURRENCY = 'COP'
  private static readonly DEFAULT_TIMEZONE = 'America/Bogota'

  /**
   * Format currency for Colombian market
   */
  static formatCurrency(
    amount: number, 
    locale = this.DEFAULT_LOCALE, 
    currency = this.DEFAULT_CURRENCY
  ): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount))
  }

  /**
   * Format date for Colombian market
   */
  static formatDate(
    date: string | Date,
    locale = this.DEFAULT_LOCALE,
    options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }
  ): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return dateObj.toLocaleDateString(locale, options)
  }

  /**
   * Format time for Colombian market
   */
  static formatTime(
    date: string | Date,
    locale = this.DEFAULT_LOCALE,
    options: Intl.DateTimeFormatOptions = {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }
  ): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return dateObj.toLocaleTimeString(locale, options)
  }

  /**
   * Format number with Colombian locale
   */
  static formatNumber(
    value: number,
    locale = this.DEFAULT_LOCALE,
    options: Intl.NumberFormatOptions = {}
  ): string {
    return new Intl.NumberFormat(locale, options).format(value)
  }

  /**
   * Render template with variable substitution
   */
  static renderTemplate(template: string, context: RenderContext): string {
    let rendered = template

    // Replace variables with {{variableName}} syntax
    for (const [key, value] of Object.entries(context.variables)) {
      const placeholder = new RegExp(`{{\\s*${key}\\s*}}`, 'g')
      const formattedValue = this.formatValue(value, key, context)
      rendered = rendered.replace(placeholder, formattedValue)
    }

    // Handle conditional blocks {{#if condition}}...{{/if}}
    rendered = this.processConditionals(rendered, context)

    // Handle loops {{#each items}}...{{/each}}
    rendered = this.processLoops(rendered, context)

    return rendered
  }

  /**
   * Format value based on its type and context
   */
  private static formatValue(value: any, key: string, context: RenderContext): string {
    if (value === null || value === undefined) {
      return ''
    }

    // Currency formatting for price-related fields
    if (typeof value === 'number' && this.isPriceField(key)) {
      return this.formatCurrency(value, context.locale, context.currency)
    }

    // Date formatting for date-related fields
    if ((typeof value === 'string' || value instanceof Date) && this.isDateField(key)) {
      return this.formatDate(value, context.locale)
    }

    // Number formatting
    if (typeof value === 'number') {
      return this.formatNumber(value, context.locale)
    }

    // Default string conversion
    return String(value)
  }

  /**
   * Check if field name indicates a price/currency value
   */
  private static isPriceField(fieldName: string): boolean {
    const priceFields = [
      'price', 'total', 'subtotal', 'tax', 'shipping', 'discount',
      'amount', 'cost', 'fee', 'saleprice', 'originalprice'
    ]
    
    return priceFields.some(field => 
      fieldName.toLowerCase().includes(field.toLowerCase())
    )
  }

  /**
   * Check if field name indicates a date value
   */
  private static isDateField(fieldName: string): boolean {
    const dateFields = [
      'date', 'createdat', 'updatedat', 'sentat', 'deliveredat',
      'scheduledat', 'estimateddelivery', 'deliverydate', 'orderdate'
    ]
    
    return dateFields.some(field => 
      fieldName.toLowerCase().includes(field.toLowerCase())
    )
  }

  /**
   * Process conditional blocks in template
   */
  private static processConditionals(template: string, context: RenderContext): string {
    const conditionalRegex = /{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g
    
    return template.replace(conditionalRegex, (match, condition, content) => {
      const value = context.variables[condition]
      return value ? content : ''
    })
  }

  /**
   * Process loop blocks in template
   */
  private static processLoops(template: string, context: RenderContext): string {
    const loopRegex = /{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g
    
    return template.replace(loopRegex, (match, arrayName, itemTemplate) => {
      const array = context.variables[arrayName]
      
      if (!Array.isArray(array)) {
        return ''
      }

      return array.map((item, index) => {
        // Create context for each item
        const itemContext: RenderContext = {
          variables: {
            ...context.variables,
            ...item,
            '@index': index,
            '@first': index === 0,
            '@last': index === array.length - 1
          },
          locale: context.locale,
          currency: context.currency,
          timezone: context.timezone
        }

        return this.renderTemplate(itemTemplate, itemContext)
      }).join('')
    })
  }

  /**
   * Generate responsive email CSS
   */
  static generateEmailCSS(): string {
    return `
      <style>
        /* Reset styles */
        body, table, td, p, a, li, blockquote {
          -webkit-text-size-adjust: 100%;
          -ms-text-size-adjust: 100%;
        }
        table, td {
          mso-table-lspace: 0pt;
          mso-table-rspace: 0pt;
        }
        img {
          -ms-interpolation-mode: bicubic;
          border: 0;
          height: auto;
          line-height: 100%;
          outline: none;
          text-decoration: none;
        }

        /* Base styles */
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333333;
          margin: 0;
          padding: 0;
          width: 100%;
          background-color: #f8fafc;
        }

        .email-container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .email-header {
          background: linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%);
          color: white;
          padding: 30px 20px;
          text-align: center;
        }

        .email-content {
          padding: 30px 20px;
        }

        .email-footer {
          background-color: #f8fafc;
          padding: 20px;
          text-align: center;
          font-size: 14px;
          color: #6b7280;
          border-top: 1px solid #e5e7eb;
        }

        /* Typography */
        h1 { font-size: 28px; margin: 0 0 10px 0; font-weight: 600; }
        h2 { font-size: 24px; margin: 30px 0 15px 0; color: #1f2937; }
        h3 { font-size: 20px; margin: 25px 0 12px 0; color: #374151; }
        h4 { font-size: 18px; margin: 20px 0 10px 0; color: #4b5563; }
        p { margin: 0 0 15px 0; }

        /* Components */
        .btn {
          display: inline-block;
          background: #0ea5e9;
          color: white !important;
          padding: 14px 28px;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
          margin: 15px 5px;
          transition: background-color 0.3s ease;
        }

        .btn-secondary {
          background: #6b7280;
        }

        .btn-success {
          background: #10b981;
        }

        .btn-warning {
          background: #f59e0b;
        }

        .card {
          background: #f8fafc;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }

        .highlight-box {
          background: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 15px 20px;
          margin: 20px 0;
        }

        .success-box {
          background: #f0fdf4;
          border-left: 4px solid #10b981;
          padding: 15px 20px;
          margin: 20px 0;
        }

        .info-box {
          background: #f0f9ff;
          border-left: 4px solid #0ea5e9;
          padding: 15px 20px;
          margin: 20px 0;
        }

        /* Tables */
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }

        .data-table th,
        .data-table td {
          padding: 12px 15px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }

        .data-table th {
          background-color: #f8fafc;
          font-weight: 600;
          color: #374151;
        }

        .total-row {
          font-weight: bold;
          font-size: 18px;
          color: #0ea5e9;
          border-top: 2px solid #e5e7eb;
        }

        /* Responsive */
        @media only screen and (max-width: 600px) {
          .email-container {
            margin: 0 10px;
          }
          
          .email-header,
          .email-content {
            padding: 20px 15px;
          }
          
          h1 { font-size: 24px; }
          h2 { font-size: 20px; }
          
          .btn {
            display: block;
            text-align: center;
            margin: 10px 0;
          }

          .data-table {
            font-size: 14px;
          }

          .data-table th,
          .data-table td {
            padding: 8px 10px;
          }
        }
      </style>
    `
  }

  /**
   * Generate email wrapper template
   */
  static generateEmailWrapper(content: string, title: string): string {
    return `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title} - CompuÓptica</title>
        ${this.generateEmailCSS()}
      </head>
      <body>
        <div class="email-container">
          ${content}
        </div>
      </body>
      </html>
    `
  }
}