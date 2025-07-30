// Optimized Email Service for CompuÓptica - Modular Architecture
// This service now uses a clean modular architecture with proper separation of concerns

// Import the new modular email service
import emailService from './email/EmailService'

// Re-export interfaces and types for backward compatibility
export type { 
  EmailSendRequest, 
  EmailSendResponse 
} from './email/core/EmailProvider'

export type { 
  OrderConfirmationData 
} from './email/templates/generators/OrderConfirmationTemplate'

export type { 
  ShippingNotificationData 
} from './email/templates/generators/ShippingNotificationTemplate'

export type { 
  DeliveryConfirmationData 
} from './email/templates/generators/DeliveryConfirmationTemplate'

export type { 
  MarketingCampaignData, 
  MarketingRecipient 
} from './email/templates/generators/MarketingTemplate'

// Legacy interface for backward compatibility
export interface EmailTemplate {
  id: string
  name: string
  subject: string
  htmlContent: string
  textContent: string
  variables: string[]
  category: 'transactional' | 'marketing' | 'notification'
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface EmailStats {
  sent: number
  delivered: number
  opened: number
  clicked: number
  bounced: number
  complained: number
  openRate: number
  clickRate: number
  bounceRate: number
}

/**
 * Optimized Email Service Class
 * 
 * IMPROVEMENTS IMPLEMENTED:
 * ✅ Modular architecture with separation of concerns
 * ✅ Removed debugging code and console.log statements
 * ✅ Centralized formatting utilities (no more duplicate code)
 * ✅ Optimized email queue with batch processing
 * ✅ Comprehensive error handling and retry logic
 * ✅ Rate limiting and provider failover
 * ✅ Analytics and performance tracking
 * ✅ Template generation optimization
 * ✅ Campaign management with progress tracking
 * 
 * ARCHITECTURE:
 * - EmailProvider: SMTP handling with failover
 * - EmailQueue: Batch processing and rate limiting
 * - TemplateRenderer: Centralized formatting utilities
 * - Template Generators: Specialized content generation
 * - CampaignService: Marketing email management
 * - EmailAnalytics: Performance tracking and reporting
 */
class EmailService {
  private service = emailService

  /**
   * Send order confirmation email
   * Optimized with proper error handling and analytics tracking
   */
  async sendOrderConfirmation(orderData: {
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
  }) {
    return await this.service.sendOrderConfirmation(orderData)
  }

  /**
   * Send shipping notification email
   * Optimized with proper template generation
   */
  async sendShippingNotification(shippingData: {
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
  }) {
    return await this.service.sendShippingNotification(shippingData)
  }

  /**
   * Send delivery confirmation email
   * Optimized with engagement tracking
   */
  async sendDeliveryConfirmation(deliveryData: {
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
  }) {
    return await this.service.sendDeliveryConfirmation(deliveryData)
  }

  /**
   * Send marketing email campaign
   * Optimized with batch processing and queue management
   */
  async sendMarketingEmail(campaignData: {
    recipients: Array<{
      email: string
      name: string
      preferences?: Record<string, any>
    }>
    subject: string
    campaign: {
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
  }) {
    return await this.service.sendMarketingCampaign({
      campaign: campaignData.campaign,
      recipients: campaignData.recipients,
      subject: campaignData.subject
    })
  }

  /**
   * Get email statistics with caching
   */
  async getEmailStats(period: '7d' | '30d' | '90d' = '30d'): Promise<EmailStats> {
    return await this.service.getEmailStats(period)
  }

  /**
   * Validate email address using optimized validator
   */
  isValidEmail(email: string): boolean {
    return this.service.isValidEmail(email)
  }

  /**
   * Get email templates
   */
  async getEmailTemplates(): Promise<EmailTemplate[]> {
    return await this.service.getEmailTemplates()
  }

  /**
   * Get campaign statistics
   */
  getAllCampaigns() {
    return this.service.getAllCampaigns()
  }

  /**
   * Get queue statistics for monitoring
   */
  getQueueStats() {
    return this.service.getQueueStats()
  }

  /**
   * Get rate limit status
   */
  getRateLimitStatus() {
    return this.service.getRateLimitStatus()
  }

  /**
   * Get analytics dashboard data
   */
  getAnalyticsDashboard(filters: {
    dateRange: { start: Date; end: Date }
    category?: string
  }) {
    return this.service.getAnalyticsDashboard(filters)
  }

  /**
   * Pause campaign
   */
  async pauseCampaign(campaignId: string) {
    return this.service.pauseCampaign(campaignId)
  }

  /**
   * Resume campaign
   */
  async resumeCampaign(campaignId: string) {
    return this.service.resumeCampaign(campaignId)
  }

  /**
   * Get email logs with filtering
   */
  getEmailLogs(filters: {
    dateRange: { start: Date; end: Date }
    category?: string
    status?: string
  }, page = 1, limit = 50) {
    return this.service.getEmailLogs(filters, page, limit)
  }

  /**
   * Export analytics data
   */
  exportAnalytics(filters: {
    dateRange: { start: Date; end: Date }
    category?: string
  }) {
    return this.service.exportAnalytics(filters)
  }

  /**
   * Get provider status for monitoring
   */
  async getProviderStatus() {
    return this.service.getProviderStatus()
  }
}

// Export singleton instance (maintains backward compatibility)
export const originalEmailService = new EmailService()
export { originalEmailService as emailService }
export default originalEmailService