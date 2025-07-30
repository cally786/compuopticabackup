// Campaign Service - Marketing Email Management
// Handles bulk email campaigns with optimization and analytics

import { EmailProvider } from '../core/EmailProvider'
import type { EmailSendRequest, EmailSendResponse } from '../core/EmailProvider'
import { EmailQueue } from '../core/EmailQueue'
import { EmailValidator } from '../core/EmailValidator'
import { MarketingTemplate } from '../templates/generators/MarketingTemplate'
import type { MarketingCampaignData, MarketingRecipient } from '../templates/generators/MarketingTemplate'
import { EMAIL_CONFIG } from '../config/EmailConfig'

export interface EmailCampaign {
  id: string
  name: string
  subject: string
  type: 'newsletter' | 'promotion' | 'new_arrivals' | 'sale' | 'abandoned_cart'
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused' | 'cancelled'
  templateId?: string
  recipientCount: number
  sentCount: number
  deliveredCount: number
  openCount: number
  clickCount: number
  bounceCount: number
  scheduledAt?: Date
  sentAt?: Date
  createdAt: Date
  createdBy: string
  settings: {
    sendRate: number // emails per hour
    batchSize: number
    enableTracking: boolean
    enableUnsubscribe: boolean
  }
}

export interface CampaignRecipient {
  email: string
  name: string
  segments: string[]
  preferences: Record<string, any>
  isActive: boolean
  unsubscribedAt?: Date
}

export interface CampaignStats {
  totalSent: number
  delivered: number
  opened: number
  clicked: number
  bounced: number
  complained: number
  unsubscribed: number
  openRate: number
  clickRate: number
  bounceRate: number
  conversionRate: number
}

export interface CampaignProgress {
  campaignId: string
  status: 'sending' | 'completed' | 'failed' | 'paused'
  totalRecipients: number
  processed: number
  successful: number
  failed: number
  estimatedCompletion?: Date
  errors: string[]
}

export class CampaignService {
  private emailProvider: EmailProvider
  private emailQueue: EmailQueue
  private campaigns: Map<string, EmailCampaign> = new Map()
  private campaignProgress: Map<string, CampaignProgress> = new Map()

  constructor() {
    this.emailProvider = new EmailProvider()
    this.emailQueue = new EmailQueue(this.emailProvider)
  }

  /**
   * Create a new email campaign
   */
  async createCampaign(campaignData: {
    name: string
    subject: string
    type: EmailCampaign['type']
    content: MarketingCampaignData
    recipients: CampaignRecipient[]
    scheduledAt?: Date
    settings?: Partial<EmailCampaign['settings']>
  }): Promise<string> {
    const id = this.generateCampaignId()
    
    // Validate recipients
    const validationResult = EmailValidator.validateEmailBatch(
      campaignData.recipients.map(r => r.email)
    )

    if (validationResult.invalid.length > 0) {
      throw new Error(`Invalid email addresses found: ${validationResult.invalid.join(', ')}`)
    }

    // Filter out disposable emails if needed
    const validRecipients = campaignData.recipients.filter(
      recipient => !EmailValidator.isDisposableEmail(recipient.email)
    )

    const campaign: EmailCampaign = {
      id,
      name: campaignData.name,
      subject: campaignData.subject,
      type: campaignData.type,
      status: campaignData.scheduledAt ? 'scheduled' : 'draft',
      recipientCount: validRecipients.length,
      sentCount: 0,
      deliveredCount: 0,
      openCount: 0,
      clickCount: 0,
      bounceCount: 0,
      scheduledAt: campaignData.scheduledAt,
      createdAt: new Date(),
      createdBy: 'system', // TODO: Get from auth context
      settings: {
        sendRate: EMAIL_CONFIG.rateLimiting.emailsPerHour,
        batchSize: EMAIL_CONFIG.batchSize,
        enableTracking: true,
        enableUnsubscribe: true,
        ...campaignData.settings
      }
    }

    this.campaigns.set(id, campaign)

    // Store campaign content and recipients (in real app, this would be in database)
    // For now, we'll just log the creation
    console.log(`Campaign created: ${campaign.name} with ${validRecipients.length} recipients`)

    return id
  }

  /**
   * Send a campaign immediately or schedule it
   */
  async sendCampaign(
    campaignId: string,
    campaignData: MarketingCampaignData,
    recipients: MarketingRecipient[]
  ): Promise<CampaignProgress> {
    const campaign = this.campaigns.get(campaignId)
    if (!campaign) {
      throw new Error('Campaign not found')
    }

    if (campaign.status === 'sending') {
      throw new Error('Campaign is already being sent')
    }

    // Update campaign status
    campaign.status = 'sending'
    campaign.sentAt = new Date()

    // Initialize progress tracking
    const progress: CampaignProgress = {
      campaignId,
      status: 'sending',
      totalRecipients: recipients.length,
      processed: 0,
      successful: 0,
      failed: 0,
      errors: []
    }

    this.campaignProgress.set(campaignId, progress)

    // Process recipients in batches
    try {
      await this.processCampaignBatch(campaign, campaignData, recipients)
      
      progress.status = 'completed'
      campaign.status = 'sent'
    } catch (error) {
      progress.status = 'failed'
      progress.errors.push(error instanceof Error ? error.message : 'Unknown error')
      campaign.status = 'cancelled'
    }

    return progress
  }

  /**
   * Process campaign recipients in batches
   */
  private async processCampaignBatch(
    campaign: EmailCampaign,
    campaignData: MarketingCampaignData,
    recipients: MarketingRecipient[]
  ): Promise<void> {
    const batchSize = campaign.settings.batchSize
    const delayBetweenBatches = Math.ceil(3600000 / campaign.settings.sendRate) // ms per batch

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize)
      
      // Create email requests for batch
      const emailRequests: EmailSendRequest[] = batch.map(recipient => ({
        to: recipient.email,
        toName: recipient.name,
        subject: MarketingTemplate.generateSubject(campaignData, recipient),
        htmlContent: MarketingTemplate.generateHTML(campaignData, recipient),
        textContent: MarketingTemplate.generateText(campaignData, recipient),
        category: 'marketing',
        metadata: {
          campaignId: campaign.id,
          campaignType: campaign.type,
          recipientSegments: recipient.preferences?.segments || []
        }
      }))

      // Add batch to queue with appropriate priority
      const priority = campaign.type === 'promotion' ? 'high' : 'medium'
      await Promise.all(
        emailRequests.map(request => 
          this.emailQueue.addToQueue(request, priority)
        )
      )

      // Update progress
      const progress = this.campaignProgress.get(campaign.id)!
      progress.processed += batch.length

      // Estimate completion time
      const remainingRecipients = recipients.length - progress.processed
      const remainingBatches = Math.ceil(remainingRecipients / batchSize)
      const estimatedTimeRemaining = remainingBatches * delayBetweenBatches
      
      if (estimatedTimeRemaining > 0) {
        progress.estimatedCompletion = new Date(Date.now() + estimatedTimeRemaining)
      }

      // Wait between batches to respect rate limits
      if (i + batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, delayBetweenBatches))
      }
    }
  }

  /**
   * Pause a running campaign
   */
  async pauseCampaign(campaignId: string): Promise<boolean> {
    const campaign = this.campaigns.get(campaignId)
    if (!campaign || campaign.status !== 'sending') {
      return false
    }

    campaign.status = 'paused'
    
    const progress = this.campaignProgress.get(campaignId)
    if (progress) {
      progress.status = 'paused'
    }

    return true
  }

  /**
   * Resume a paused campaign
   */
  async resumeCampaign(campaignId: string): Promise<boolean> {
    const campaign = this.campaigns.get(campaignId)
    if (!campaign || campaign.status !== 'paused') {
      return false
    }

    campaign.status = 'sending'
    
    const progress = this.campaignProgress.get(campaignId)
    if (progress) {
      progress.status = 'sending'
    }

    return true
  }

  /**
   * Cancel a campaign
   */
  async cancelCampaign(campaignId: string): Promise<boolean> {
    const campaign = this.campaigns.get(campaignId)
    if (!campaign) {
      return false
    }

    campaign.status = 'cancelled'
    
    const progress = this.campaignProgress.get(campaignId)
    if (progress) {
      progress.status = 'failed'
      progress.errors.push('Campaign cancelled by user')
    }

    return true
  }

  /**
   * Get campaign progress
   */
  getCampaignProgress(campaignId: string): CampaignProgress | null {
    return this.campaignProgress.get(campaignId) || null
  }

  /**
   * Get campaign statistics
   */
  async getCampaignStats(campaignId: string): Promise<CampaignStats | null> {
    const campaign = this.campaigns.get(campaignId)
    if (!campaign) {
      return null
    }

    // In a real implementation, these stats would come from email service APIs
    // For now, we'll return mock data based on campaign status
    const delivered = Math.floor(campaign.sentCount * 0.95)
    const opened = Math.floor(delivered * 0.25)
    const clicked = Math.floor(opened * 0.15)
    const bounced = campaign.sentCount - delivered
    const complained = Math.floor(delivered * 0.001)
    const unsubscribed = Math.floor(clicked * 0.05)

    return {
      totalSent: campaign.sentCount,
      delivered,
      opened,
      clicked,
      bounced,
      complained,
      unsubscribed,
      openRate: delivered > 0 ? (opened / delivered) * 100 : 0,
      clickRate: opened > 0 ? (clicked / opened) * 100 : 0,
      bounceRate: campaign.sentCount > 0 ? (bounced / campaign.sentCount) * 100 : 0,
      conversionRate: clicked > 0 ? (unsubscribed / clicked) * 100 : 0
    }
  }

  /**
   * Get all campaigns
   */
  getAllCampaigns(): EmailCampaign[] {
    return Array.from(this.campaigns.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  /**
   * Get campaigns by status
   */
  getCampaignsByStatus(status: EmailCampaign['status']): EmailCampaign[] {
    return Array.from(this.campaigns.values())
      .filter(campaign => campaign.status === status)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  /**
   * Delete a campaign
   */
  async deleteCampaign(campaignId: string): Promise<boolean> {
    const campaign = this.campaigns.get(campaignId)
    if (!campaign) {
      return false
    }

    // Can only delete draft or completed campaigns
    if (campaign.status === 'sending') {
      throw new Error('Cannot delete a campaign that is currently sending')
    }

    this.campaigns.delete(campaignId)
    this.campaignProgress.delete(campaignId)
    
    return true
  }

  /**
   * Duplicate a campaign
   */
  async duplicateCampaign(campaignId: string, newName?: string): Promise<string> {
    const originalCampaign = this.campaigns.get(campaignId)
    if (!originalCampaign) {
      throw new Error('Campaign not found')
    }

    const newId = this.generateCampaignId()
    const duplicatedCampaign: EmailCampaign = {
      ...originalCampaign,
      id: newId,
      name: newName || `${originalCampaign.name} (Copy)`,
      status: 'draft',
      sentCount: 0,
      deliveredCount: 0,
      openCount: 0,
      clickCount: 0,
      bounceCount: 0,
      scheduledAt: undefined,
      sentAt: undefined,
      createdAt: new Date()
    }

    this.campaigns.set(newId, duplicatedCampaign)
    return newId
  }

  /**
   * Generate unique campaign ID
   */
  private generateCampaignId(): string {
    return `campaign_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get queue statistics
   */
  getQueueStats() {
    return this.emailQueue.getStats()
  }

  /**
   * Get rate limit status
   */
  getRateLimitStatus() {
    return this.emailProvider.getRateLimitStatus()
  }
}