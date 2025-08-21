import { supabase } from './supabase'
import type { ServiceResponse } from './supabase'
import type { 
  EmailCampaign, 
  EmailLog, 
  EmailStats, 
  TimeRange 
} from '../types/email'

export class EmailCampaignService {
  // Get email campaigns from Supabase
  async getEmailCampaigns(): Promise<ServiceResponse<EmailCampaign[]>> {
    try {
      const { data, error } = await supabase
        .from('email_campaigns')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      const campaigns: EmailCampaign[] = data?.map(campaign => ({
        id: campaign.id,
        name: campaign.name,
        subject: campaign.subject_es, // Using Spanish subject for Colombia
        template: campaign.template_es,
        status: this.mapCampaignStatus(campaign.status),
        type: campaign.campaign_type as any,
        recipientCount: this.calculateRecipientCount(campaign),
        sentCount: campaign.total_sent || 0,
        openCount: campaign.total_opened || 0,
        clickCount: campaign.total_clicked || 0,
        bounceCount: campaign.total_bounced || 0,
        unsubscribeCount: campaign.total_unsubscribed || 0,
        scheduledAt: campaign.scheduled_at,
        sentAt: campaign.last_sent_at,
        createdAt: campaign.created_at,
        updatedAt: campaign.updated_at,
        segments: campaign.target_market_segments || [],
        openRate: this.calculateRate(campaign.total_opened, campaign.total_sent),
        clickRate: this.calculateRate(campaign.total_clicked, campaign.total_opened),
        bounceRate: this.calculateRate(campaign.total_bounced, campaign.total_sent)
      })) || []

      return { success: true, data: campaigns }
    } catch (error: any) {
      console.error('Error fetching email campaigns:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener campañas de email',
          code: 'FETCH_CAMPAIGNS_ERROR'
        }
      }
    }
  }

  // Get email logs/events from Supabase
  async getEmailLogs(limit: number = 100): Promise<ServiceResponse<EmailLog[]>> {
    try {
      const { data, error } = await supabase
        .from('email_events')
        .select(`
          id,
          created_at,
          email_address,
          subject,
          event_type,
          event_status,
          campaign_id,
          template_used,
          language,
          market_segment,
          error_message,
          open_count,
          click_count,
          email_campaigns(name)
        `)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      const logs: EmailLog[] = data?.map(event => ({
        id: event.id,
        email: event.email_address,
        subject: event.subject || 'Sin asunto',
        status: this.mapEventStatus(event.event_type, event.event_status),
        type: this.mapEventType(event.event_type),
        timestamp: event.created_at,
        campaignId: event.campaign_id,
        campaignName: event.email_campaigns?.name || 'Campaña desconocida',
        template: event.template_used,
        language: event.language,
        segment: event.market_segment,
        openCount: event.open_count || 0,
        clickCount: event.click_count || 0,
        errorMessage: event.error_message
      })) || []

      return { success: true, data: logs }
    } catch (error: any) {
      console.error('Error fetching email logs:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener logs de email',
          code: 'FETCH_LOGS_ERROR'
        }
      }
    }
  }

  // Get email statistics
  async getEmailStats(timeRange: TimeRange = '30d'): Promise<ServiceResponse<EmailStats>> {
    try {
      const days = this.getTimeRangeDays(timeRange)
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - days)

      // Get campaign stats
      const { data: campaignData, error: campaignError } = await supabase
        .from('email_campaigns')
        .select(`
          total_sent,
          total_opened,
          total_clicked,
          total_bounced,
          total_unsubscribed
        `)
        .gte('created_at', startDate.toISOString())

      if (campaignError) throw campaignError

      // Get event stats
      const { data: eventData, error: eventError } = await supabase
        .from('email_events')
        .select('event_type, event_status')
        .gte('created_at', startDate.toISOString())

      if (eventError) throw eventError

      // Calculate totals
      const totalSent = campaignData?.reduce((sum, c) => sum + (c.total_sent || 0), 0) || 0
      const totalOpened = campaignData?.reduce((sum, c) => sum + (c.total_opened || 0), 0) || 0
      const totalClicked = campaignData?.reduce((sum, c) => sum + (c.total_clicked || 0), 0) || 0
      const totalBounced = campaignData?.reduce((sum, c) => sum + (c.total_bounced || 0), 0) || 0
      const totalUnsubscribed = campaignData?.reduce((sum, c) => sum + (c.total_unsubscribed || 0), 0) || 0

      // Calculate event counts
      const deliveredCount = eventData?.filter(e => e.event_type === 'delivered').length || 0
      const failedCount = eventData?.filter(e => e.event_status === 'failed').length || 0

      const stats: EmailStats = {
        totalSent,
        totalDelivered: deliveredCount,
        totalOpened,
        totalClicked,
        totalBounced,
        totalUnsubscribed,
        totalFailed: failedCount,
        deliveryRate: this.calculateRate(deliveredCount, totalSent),
        openRate: this.calculateRate(totalOpened, totalSent),
        clickRate: this.calculateRate(totalClicked, totalOpened),
        bounceRate: this.calculateRate(totalBounced, totalSent),
        unsubscribeRate: this.calculateRate(totalUnsubscribed, totalSent),
        timeRange,
        periodComparison: {
          sent: totalSent,
          opened: totalOpened,
          clicked: totalClicked,
          change: 0 // TODO: Implement period comparison
        }
      }

      return { success: true, data: stats }
    } catch (error: any) {
      console.error('Error calculating email stats:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al calcular estadísticas de email',
          code: 'CALCULATE_STATS_ERROR'
        }
      }
    }
  }

  // Update campaign status
  async updateCampaignStatus(campaignId: string, status: string): Promise<ServiceResponse<void>> {
    try {
      const { error } = await supabase
        .from('email_campaigns')
        .update({ 
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', campaignId)

      if (error) throw error

      return { success: true, data: undefined }
    } catch (error: any) {
      console.error('Error updating campaign status:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al actualizar estado de campaña',
          code: 'UPDATE_CAMPAIGN_ERROR'
        }
      }
    }
  }

  // Helper methods
  private mapCampaignStatus(status: string): 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused' | 'failed' {
    switch (status?.toLowerCase()) {
      case 'draft': return 'draft'
      case 'scheduled': return 'scheduled'
      case 'sending': case 'active': return 'sending'
      case 'sent': case 'completed': return 'sent'
      case 'paused': return 'paused'
      case 'failed': return 'failed'
      default: return 'draft'
    }
  }

  private mapEventStatus(eventType: string, eventStatus: string): 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'failed' | 'unsubscribed' {
    if (eventStatus === 'failed') return 'failed'
    
    switch (eventType?.toLowerCase()) {
      case 'sent': return 'sent'
      case 'delivered': return 'delivered'
      case 'opened': return 'opened'
      case 'clicked': return 'clicked'
      case 'bounced': return 'bounced'
      case 'unsubscribed': return 'unsubscribed'
      default: return 'sent'
    }
  }

  private mapEventType(eventType: string): 'transactional' | 'marketing' | 'system' {
    switch (eventType?.toLowerCase()) {
      case 'order_confirmation':
      case 'shipping_notification':
      case 'delivery_confirmation':
        return 'transactional'
      case 'newsletter':
      case 'promotion':
      case 'campaign':
        return 'marketing'
      default:
        return 'system'
    }
  }

  private calculateRecipientCount(campaign: any): number {
    // Calculate based on target segments and lead qualities
    // For now, return a reasonable estimate
    return campaign.total_sent || 0
  }

  private calculateRate(numerator: number | null, denominator: number | null): number {
    if (!denominator || denominator === 0) return 0
    return ((numerator || 0) / denominator) * 100
  }

  // Get email performance metrics by email type
  async getEmailPerformanceByType(timeRange: TimeRange = '30d'): Promise<ServiceResponse<{
    orderConfirmations: { deliveryRate: number; total: number }
    shippingNotifications: { deliveryRate: number; total: number }
    marketing: { openRate: number; total: number }
    newsletters: { clickRate: number; total: number }
  }>> {
    try {
      const days = this.getTimeRangeDays(timeRange)
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - days)

      // Get events grouped by type
      const { data: events, error } = await supabase
        .from('email_events')
        .select('event_type, event_status, email_address')
        .gte('created_at', startDate.toISOString())

      if (error) throw error

      // Calculate metrics by email type
      const orderConfirmationEvents = events?.filter(e => e.event_type === 'order_confirmation') || []
      const shippingEvents = events?.filter(e => e.event_type === 'shipping_notification') || []
      const marketingEvents = events?.filter(e => e.event_type === 'promotion' || e.event_type === 'campaign') || []
      const newsletterEvents = events?.filter(e => e.event_type === 'newsletter') || []

      const result = {
        orderConfirmations: {
          deliveryRate: this.calculateEventDeliveryRate(orderConfirmationEvents),
          total: orderConfirmationEvents.length
        },
        shippingNotifications: {
          deliveryRate: this.calculateEventDeliveryRate(shippingEvents),
          total: shippingEvents.length
        },
        marketing: {
          openRate: this.calculateEventOpenRate(marketingEvents),
          total: marketingEvents.length
        },
        newsletters: {
          clickRate: this.calculateEventClickRate(newsletterEvents),
          total: newsletterEvents.length
        }
      }

      return { success: true, data: result }
    } catch (error: any) {
      console.error('Error fetching email performance by type:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener rendimiento por tipo de email',
          code: 'FETCH_PERFORMANCE_BY_TYPE_ERROR'
        }
      }
    }
  }

  private calculateEventDeliveryRate(events: any[]): number {
    if (events.length === 0) return 0
    const delivered = events.filter(e => e.event_status === 'delivered' || e.event_status === 'sent').length
    return this.calculateRate(delivered, events.length)
  }

  private calculateEventOpenRate(events: any[]): number {
    if (events.length === 0) return 0
    const opened = events.filter(e => e.event_type === 'opened').length
    const sent = events.filter(e => e.event_status === 'delivered' || e.event_status === 'sent').length
    return this.calculateRate(opened, sent)
  }

  private calculateEventClickRate(events: any[]): number {
    if (events.length === 0) return 0
    const clicked = events.filter(e => e.event_type === 'clicked').length
    const opened = events.filter(e => e.event_type === 'opened').length
    return this.calculateRate(clicked, opened)
  }

  private getTimeRangeDays(timeRange: TimeRange): number {
    switch (timeRange) {
      case '7d': return 7
      case '30d': return 30
      case '90d': return 90
      case '1y': return 365
      default: return 30
    }
  }
}

export const emailCampaignService = new EmailCampaignService()