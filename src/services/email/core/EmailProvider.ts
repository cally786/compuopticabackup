// Email Provider Abstraction
// Handles SMTP provider implementation with failover and retry logic

import { EMAIL_CONFIG } from '../config/EmailConfig'
import type { EmailProviderConfig } from '../config/EmailConfig'

export interface EmailSendRequest {
  to: string
  toName?: string
  subject: string
  htmlContent: string
  textContent?: string
  templateId?: string
  variables?: Record<string, any>
  category: 'order_confirmation' | 'shipping_notification' | 'delivery_confirmation' | 'marketing' | 'password_reset' | 'welcome'
  metadata?: Record<string, any>
}

export interface EmailSendResponse {
  success: boolean
  messageId?: string
  error?: string
  provider?: string
  retryCount?: number
}

export interface EmailProviderInterface {
  sendEmail(request: EmailSendRequest): Promise<EmailSendResponse>
  validateConfig(): boolean
  getProviderName(): string
}

class MailgunProvider implements EmailProviderInterface {
  private config: EmailProviderConfig

  constructor(config: EmailProviderConfig) {
    this.config = config
  }

  async sendEmail(request: EmailSendRequest): Promise<EmailSendResponse> {
    try {
      if (!this.validateConfig()) {
        throw new Error('Invalid Mailgun configuration')
      }

      // TODO: Replace with actual Mailgun API call
      // const response = await fetch(`${this.config.baseUrl}/${this.config.domain}/messages`, {
      //   method: 'POST',
      //   headers: {
      //     Authorization: `Basic ${btoa(`api:${this.config.apiKey}`)}`,
      //     'Content-Type': 'application/x-www-form-urlencoded'
      //   },
      //   body: new URLSearchParams({
      //     from: `${EMAIL_CONFIG.fromName} <${EMAIL_CONFIG.fromEmail}>`,
      //     to: request.toName ? `${request.toName} <${request.to}>` : request.to,
      //     subject: request.subject,
      //     html: request.htmlContent,
      //     text: request.textContent || '',
      //     'o:tag': request.category,
      //     'o:tracking': 'yes',
      //     'o:tracking-clicks': 'yes',
      //     'o:tracking-opens': 'yes'
      //   })
      // })

      // Simulate successful response for demo
      const messageId = `mg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      return {
        success: true,
        messageId,
        provider: 'mailgun'
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown Mailgun error',
        provider: 'mailgun'
      }
    }
  }

  validateConfig(): boolean {
    return !!(this.config.apiKey && this.config.domain && this.config.baseUrl)
  }

  getProviderName(): string {
    return 'mailgun'
  }
}

class SendGridProvider implements EmailProviderInterface {
  private config: EmailProviderConfig

  constructor(config: EmailProviderConfig) {
    this.config = config
  }

  async sendEmail(request: EmailSendRequest): Promise<EmailSendResponse> {
    try {
      if (!this.validateConfig()) {
        throw new Error('Invalid SendGrid configuration')
      }

      // TODO: Replace with actual SendGrid API call
      // const response = await fetch(`${this.config.baseUrl}/mail/send`, {
      //   method: 'POST',
      //   headers: {
      //     Authorization: `Bearer ${this.config.apiKey}`,
      //     'Content-Type': 'application/json'
      //   },
      //   body: JSON.stringify({
      //     personalizations: [{
      //       to: [{ email: request.to, name: request.toName }],
      //       subject: request.subject
      //     }],
      //     from: { email: EMAIL_CONFIG.fromEmail, name: EMAIL_CONFIG.fromName },
      //     content: [
      //       { type: 'text/html', value: request.htmlContent },
      //       ...(request.textContent ? [{ type: 'text/plain', value: request.textContent }] : [])
      //     ],
      //     categories: [request.category],
      //     tracking_settings: {
      //       click_tracking: { enable: true },
      //       open_tracking: { enable: true }
      //     }
      //   })
      // })

      // Simulate successful response for demo
      const messageId = `sg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      return {
        success: true,
        messageId,
        provider: 'sendgrid'
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown SendGrid error',
        provider: 'sendgrid'
      }
    }
  }

  validateConfig(): boolean {
    return !!(this.config.apiKey && this.config.baseUrl)
  }

  getProviderName(): string {
    return 'sendgrid'
  }
}

export class EmailProvider {
  private primaryProvider: EmailProviderInterface
  private backupProvider?: EmailProviderInterface
  private rateLimitTracker: Map<string, { count: number; resetTime: number }> = new Map()

  constructor() {
    this.primaryProvider = new MailgunProvider(EMAIL_CONFIG.primaryProvider)
    
    if (EMAIL_CONFIG.backupProvider) {
      this.backupProvider = new SendGridProvider(EMAIL_CONFIG.backupProvider)
    }
  }

  async sendEmail(request: EmailSendRequest): Promise<EmailSendResponse> {
    // Check rate limits
    if (EMAIL_CONFIG.rateLimiting.enabled && this.isRateLimited()) {
      return {
        success: false,
        error: 'Rate limit exceeded'
      }
    }

    let result = await this.sendWithRetry(this.primaryProvider, request)

    // Try backup provider if primary fails
    if (!result.success && this.backupProvider) {
      console.warn(`Primary provider failed: ${result.error}. Trying backup provider.`)
      result = await this.sendWithRetry(this.backupProvider, request)
    }

    // Update rate limit tracker on success
    if (result.success) {
      this.updateRateLimit()
    }

    return result
  }

  private async sendWithRetry(
    provider: EmailProviderInterface,
    request: EmailSendRequest,
    retryCount = 0
  ): Promise<EmailSendResponse> {
    const result = await provider.sendEmail(request)

    if (!result.success && retryCount < EMAIL_CONFIG.retryAttempts) {
      // Wait before retry with exponential backoff
      const delay = EMAIL_CONFIG.retryDelay * Math.pow(2, retryCount)
      await new Promise(resolve => setTimeout(resolve, delay))
      
      return this.sendWithRetry(provider, request, retryCount + 1)
    }

    return {
      ...result,
      retryCount
    }
  }

  private isRateLimited(): boolean {
    const now = Date.now()
    const hourKey = `hour_${Math.floor(now / (1000 * 60 * 60))}`
    const dayKey = `day_${Math.floor(now / (1000 * 60 * 60 * 24))}`

    const hourlyTracker = this.rateLimitTracker.get(hourKey)
    const dailyTracker = this.rateLimitTracker.get(dayKey)

    const hourlyCount = hourlyTracker?.count || 0
    const dailyCount = dailyTracker?.count || 0

    return (
      hourlyCount >= EMAIL_CONFIG.rateLimiting.emailsPerHour ||
      dailyCount >= EMAIL_CONFIG.rateLimiting.emailsPerDay
    )
  }

  private updateRateLimit(): void {
    const now = Date.now()
    const hourKey = `hour_${Math.floor(now / (1000 * 60 * 60))}`
    const dayKey = `day_${Math.floor(now / (1000 * 60 * 60 * 24))}`

    // Update hourly counter
    const hourlyTracker = this.rateLimitTracker.get(hourKey) || { count: 0, resetTime: now + 3600000 }
    hourlyTracker.count += 1
    this.rateLimitTracker.set(hourKey, hourlyTracker)

    // Update daily counter
    const dailyTracker = this.rateLimitTracker.get(dayKey) || { count: 0, resetTime: now + 86400000 }
    dailyTracker.count += 1
    this.rateLimitTracker.set(dayKey, dailyTracker)

    // Clean up old entries
    this.cleanupRateLimit()
  }

  private cleanupRateLimit(): void {
    const now = Date.now()
    for (const [key, tracker] of this.rateLimitTracker.entries()) {
      if (tracker.resetTime < now) {
        this.rateLimitTracker.delete(key)
      }
    }
  }

  async validateProviders(): Promise<{ primary: boolean; backup: boolean }> {
    return {
      primary: this.primaryProvider.validateConfig(),
      backup: this.backupProvider?.validateConfig() || false
    }
  }

  getRateLimitStatus(): { hourlyRemaining: number; dailyRemaining: number } {
    const now = Date.now()
    const hourKey = `hour_${Math.floor(now / (1000 * 60 * 60))}`
    const dayKey = `day_${Math.floor(now / (1000 * 60 * 60 * 24))}`

    const hourlyCount = this.rateLimitTracker.get(hourKey)?.count || 0
    const dailyCount = this.rateLimitTracker.get(dayKey)?.count || 0

    return {
      hourlyRemaining: Math.max(0, EMAIL_CONFIG.rateLimiting.emailsPerHour - hourlyCount),
      dailyRemaining: Math.max(0, EMAIL_CONFIG.rateLimiting.emailsPerDay - dailyCount)
    }
  }
}