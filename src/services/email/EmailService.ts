// Main Email Service - Orchestrator
// Coordinates all email-related operations through modular services

import { EmailProvider } from './core/EmailProvider'
import type { EmailSendRequest, EmailSendResponse } from './core/EmailProvider'
import { EmailValidator } from './core/EmailValidator'
import { EmailQueue } from './core/EmailQueue'
import { CampaignService } from './campaigns/CampaignService'
import { EmailAnalytics } from './analytics/EmailAnalytics'

// Template generators
import { OrderConfirmationTemplate } from './templates/generators/OrderConfirmationTemplate'
import { ShippingNotificationTemplate } from './templates/generators/ShippingNotificationTemplate'
import { DeliveryConfirmationTemplate } from './templates/generators/DeliveryConfirmationTemplate'
import { MarketingTemplate } from './templates/generators/MarketingTemplate'

// Template types
import type { OrderConfirmationData } from './templates/generators/OrderConfirmationTemplate'
import type { ShippingNotificationData } from './templates/generators/ShippingNotificationTemplate'
import type { DeliveryConfirmationData } from './templates/generators/DeliveryConfirmationTemplate'
import type { MarketingCampaignData, MarketingRecipient } from './templates/generators/MarketingTemplate'

// Types
import type { EmailTemplate, EmailStats } from '../../types/email'

export class EmailService {
  private emailProvider: EmailProvider
  private emailQueue: EmailQueue
  private campaignService: CampaignService
  private analytics: EmailAnalytics

  constructor() {
    this.emailProvider = new EmailProvider()
    this.emailQueue = new EmailQueue(this.emailProvider)
    this.campaignService = new CampaignService()
    this.analytics = new EmailAnalytics()
  }

  // =================
  // TRANSACTIONAL EMAILS
  // =================

  /**
   * Send order confirmation email
   */
  async sendOrderConfirmation(orderData: OrderConfirmationData): Promise<EmailSendResponse> {
    try {
      if (!EmailValidator.isValidEmail(orderData.customerEmail)) {
        return { success: false, error: 'Invalid email address' }
      }

      const emailRequest: EmailSendRequest = {
        to: orderData.customerEmail,
        toName: orderData.customerName,
        subject: OrderConfirmationTemplate.generateSubject(orderData),
        htmlContent: OrderConfirmationTemplate.generateHTML(orderData),
        textContent: OrderConfirmationTemplate.generateText(orderData),
        category: 'order_confirmation',
        metadata: {
          orderNumber: orderData.orderNumber,
          orderTotal: orderData.total
        }
      }

      const result = await this.emailProvider.sendEmail(emailRequest)

      // Record analytics event
      this.analytics.recordEmailEvent({
        emailId: result.messageId || `order_${orderData.orderNumber}_${Date.now()}`,
        to: orderData.customerEmail,
        subject: emailRequest.subject,
        category: 'order_confirmation',
        status: result.success ? 'sent' : 'bounced',
        timestamp: new Date(),
        errorMessage: result.error,
        metadata: emailRequest.metadata
      })

      return result
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to send order confirmation' 
      }
    }
  }

  /**
   * Send shipping notification email
   */
  async sendShippingNotification(shippingData: ShippingNotificationData): Promise<EmailSendResponse> {
    try {
      if (!EmailValidator.isValidEmail(shippingData.customerEmail)) {
        return { success: false, error: 'Invalid email address' }
      }

      const emailRequest: EmailSendRequest = {
        to: shippingData.customerEmail,
        toName: shippingData.customerName,
        subject: ShippingNotificationTemplate.generateSubject(shippingData),
        htmlContent: ShippingNotificationTemplate.generateHTML(shippingData),
        textContent: ShippingNotificationTemplate.generateText(shippingData),
        category: 'shipping_notification',
        metadata: {
          orderNumber: shippingData.orderNumber,
          trackingNumber: shippingData.trackingNumber,
          carrier: shippingData.carrier
        }
      }

      const result = await this.emailProvider.sendEmail(emailRequest)

      // Record analytics event
      this.analytics.recordEmailEvent({
        emailId: result.messageId || `shipping_${shippingData.orderNumber}_${Date.now()}`,
        to: shippingData.customerEmail,
        subject: emailRequest.subject,
        category: 'shipping_notification',
        status: result.success ? 'sent' : 'bounced',
        timestamp: new Date(),
        errorMessage: result.error,
        metadata: emailRequest.metadata
      })

      return result
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to send shipping notification' 
      }
    }
  }

  /**
   * Send delivery confirmation email
   */
  async sendDeliveryConfirmation(deliveryData: DeliveryConfirmationData): Promise<EmailSendResponse> {
    try {
      if (!EmailValidator.isValidEmail(deliveryData.customerEmail)) {
        return { success: false, error: 'Invalid email address' }
      }

      const emailRequest: EmailSendRequest = {
        to: deliveryData.customerEmail,
        toName: deliveryData.customerName,
        subject: DeliveryConfirmationTemplate.generateSubject(deliveryData),
        htmlContent: DeliveryConfirmationTemplate.generateHTML(deliveryData),
        textContent: DeliveryConfirmationTemplate.generateText(deliveryData),
        category: 'delivery_confirmation',
        metadata: {
          orderNumber: deliveryData.orderNumber,
          deliveryDate: deliveryData.deliveryDate
        }
      }

      const result = await this.emailProvider.sendEmail(emailRequest)

      // Record analytics event
      this.analytics.recordEmailEvent({
        emailId: result.messageId || `delivery_${deliveryData.orderNumber}_${Date.now()}`,
        to: deliveryData.customerEmail,
        subject: emailRequest.subject,
        category: 'delivery_confirmation',
        status: result.success ? 'sent' : 'bounced',
        timestamp: new Date(),
        errorMessage: result.error,
        metadata: emailRequest.metadata
      })

      return result
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to send delivery confirmation' 
      }
    }
  }

  // =================
  // MARKETING EMAILS
  // =================

  /**
   * Send marketing campaign
   */
  async sendMarketingCampaign(campaignData: {
    campaign: MarketingCampaignData
    recipients: MarketingRecipient[]
    subject: string
    scheduledAt?: Date
  }): Promise<string> {
    try {
      // Create campaign through campaign service
      const campaignId = await this.campaignService.createCampaign({
        name: campaignData.campaign.name,
        subject: campaignData.subject,
        type: campaignData.campaign.type,
        content: campaignData.campaign,
        recipients: campaignData.recipients.map(recipient => ({
          email: recipient.email,
          name: recipient.name,
          segments: [],
          preferences: recipient.preferences || {},
          isActive: true
        })),
        scheduledAt: campaignData.scheduledAt
      })

      // If not scheduled, send immediately
      if (!campaignData.scheduledAt) {
        await this.campaignService.sendCampaign(
          campaignId,
          campaignData.campaign,
          campaignData.recipients
        )
      }

      return campaignId
    } catch (error) {
      throw new Error(`Failed to send marketing campaign: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  // =================
  // UTILITY METHODS
  // =================

  /**
   * Validate email address
   */
  isValidEmail(email: string): boolean {
    return EmailValidator.isValidEmail(email)
  }

  /**
   * Validate batch of email addresses
   */
  validateEmailBatch(emails: string[]) {
    return EmailValidator.validateEmailBatch(emails)
  }

  /**
   * Get email statistics
   */
  async getEmailStats(period: '7d' | '30d' | '90d' = '30d'): Promise<EmailStats> {
    const now = new Date()
    const daysBack = period === '7d' ? 7 : period === '30d' ? 30 : 90
    const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)

    const analyticsStats = this.analytics.getEmailStats({
      dateRange: { start: startDate, end: now }
    })

    return {
      sent: analyticsStats.sent,
      delivered: analyticsStats.delivered,
      opened: analyticsStats.opened,
      clicked: analyticsStats.clicked,
      bounced: analyticsStats.bounced,
      complained: analyticsStats.complained,
      openRate: analyticsStats.openRate,
      clickRate: analyticsStats.clickRate,
      bounceRate: analyticsStats.bounceRate
    }
  }

  /**
   * Get analytics dashboard data
   */
  getAnalyticsDashboard(filters: {
    dateRange: { start: Date; end: Date }
    category?: string
  }) {
    return this.analytics.getDashboardSummary({
      dateRange: filters.dateRange,
      category: filters.category as any
    })
  }

  /**
   * Get email templates (mock implementation)
   */
  async getEmailTemplates(): Promise<EmailTemplate[]> {
    return [
      {
        id: 'order-confirmation-v3',
        name: 'Confirmación de Pedido v3',
        subject: 'Confirmación de Pedido {{orderNumber}} - CompuÓptica',
        content: 'Optimized order confirmation template',
        type: 'order_confirmation',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'shipping-notification-v3',
        name: 'Notificación de Envío v3',
        subject: 'Tu pedido {{orderNumber}} está en camino 📦',
        content: 'Optimized shipping notification template',
        type: 'shipping',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'delivery-confirmation-v3',
        name: 'Confirmación de Entrega v3',
        subject: '¡Tu pedido {{orderNumber}} ha sido entregado! ✅',
        content: 'Optimized delivery confirmation template',
        type: 'promotional',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'newsletter-v3',
        name: 'Newsletter v3',
        subject: '📰 Newsletter CompuÓptica - {{month}} {{year}}',
        content: 'Optimized newsletter template',
        type: 'promotional',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ]
  }

  // =================
  // CAMPAIGN MANAGEMENT
  // =================

  /**
   * Get all campaigns
   */
  getAllCampaigns() {
    return this.campaignService.getAllCampaigns()
  }

  /**
   * Get campaign progress
   */
  getCampaignProgress(campaignId: string) {
    return this.campaignService.getCampaignProgress(campaignId)
  }

  /**
   * Pause campaign
   */
  async pauseCampaign(campaignId: string) {
    return this.campaignService.pauseCampaign(campaignId)
  }

  /**
   * Resume campaign
   */
  async resumeCampaign(campaignId: string) {
    return this.campaignService.resumeCampaign(campaignId)
  }

  /**
   * Get queue statistics
   */
  getQueueStats() {
    return this.campaignService.getQueueStats()
  }

  /**
   * Get rate limit status
   */
  getRateLimitStatus() {
    return this.campaignService.getRateLimitStatus()
  }

  // =================
  // ANALYTICS ACCESS
  // =================

  /**
   * Get email logs with filtering
   */
  getEmailLogs(filters: {
    dateRange: { start: Date; end: Date }
    category?: string
    status?: string
  }, page = 1, limit = 50) {
    return this.analytics.getRecentLogs({
      dateRange: filters.dateRange,
      category: filters.category as any,
      status: filters.status as any
    }, page, limit)
  }

  /**
   * Get performance by category
   */
  getPerformanceByCategory(filters: {
    dateRange: { start: Date; end: Date }
  }) {
    return this.analytics.getPerformanceByCategory({
      dateRange: filters.dateRange
    })
  }

  /**
   * Get top performing content
   */
  getTopPerformingContent(filters: {
    dateRange: { start: Date; end: Date }
  }, limit = 10) {
    return this.analytics.getTopPerformingContent({
      dateRange: filters.dateRange
    }, limit)
  }

  /**
   * Export analytics data
   */
  exportAnalytics(filters: {
    dateRange: { start: Date; end: Date }
    category?: string
  }): string {
    return this.analytics.exportToCSV({
      dateRange: filters.dateRange,
      category: filters.category as any
    })
  }

  // =================
  // PROVIDER STATUS
  // =================

  /**
   * Get email provider status
   */
  async getProviderStatus() {
    return this.emailProvider.validateProviders()
  }
}

// Export singleton instance
export const emailService = new EmailService()
export default emailService