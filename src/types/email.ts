// Email Management Type Definitions
// Comprehensive types for the email management system

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  content: string
  type: 'welcome' | 'order_confirmation' | 'shipping' | 'promotional'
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
  openRate: number
  clickRate: number
  bounceRate: number
}

export interface EmailCampaign {
  id: string
  name: string
  subject: string
  type: 'newsletter' | 'promotion' | 'new_arrivals' | 'sale' | 'abandoned_cart'
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused'
  templateId: string
  recipientCount: number
  sentCount: number
  openCount: number
  clickCount: number
  scheduledAt?: string
  sentAt?: string
  createdAt: string
  createdBy: string
}

export interface EmailLog {
  id: string
  to: string
  subject: string
  category: 'order_confirmation' | 'shipping_notification' | 'delivery_confirmation' | 'marketing' | 'password_reset' | 'welcome'
  status: 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'complained'
  templateId?: string
  campaignId?: string
  sentAt: string
  deliveredAt?: string
  openedAt?: string
  clickedAt?: string
  errorMessage?: string
}

export type TimeRange = '7d' | '30d' | '90d'

export type EmailManagementTab = 'overview' | 'campaigns' | 'templates' | 'logs' | 'settings'

// Component Props Types
export interface EmailStatsCardProps {
  stats: EmailStats
  timeRange: TimeRange
  onTimeRangeChange: (range: TimeRange) => void
  emailPerformanceByType?: {
    orderConfirmations: { deliveryRate: number; total: number }
    shippingNotifications: { deliveryRate: number; total: number }
    marketing: { openRate: number; total: number }
    newsletters: { clickRate: number; total: number }
  }
}

export interface CampaignTableProps {
  campaigns: EmailCampaign[]
  onPauseCampaign: (campaignId: string) => void
  onResumeCampaign: (campaignId: string) => void
  onCreateCampaign: () => void
}

export interface TemplateGridProps {
  templates: EmailTemplate[]
  onSendTestEmail: (templateId: string) => void
  onCreateTemplate: () => void
}

export interface EmailLogsTableProps {
  logs: EmailLog[]
  searchTerm: string
  onSearchTermChange: (term: string) => void
  onRefresh: () => void
}

export interface EmailSettingsProps {
  onSave: (settings: EmailSettings) => void
}

export interface EmailSettings {
  provider: 'mailgun' | 'sendgrid' | 'ses'
  domain: string
  fromEmail: string
  fromName: string
  rateLimits: {
    emailsPerHour: number
    emailsPerDay: number
    delayBetweenEmails: number
  }
}

// Utility Types
export interface StatusConfig {
  icon: React.ComponentType<{ className?: string }>
  text: string
  color: string
}

export interface CategoryMapping {
  [key: string]: string
}

export interface FormatOptions {
  locale?: string
  currency?: string
  dateStyle?: 'short' | 'medium' | 'long' | 'full'
}