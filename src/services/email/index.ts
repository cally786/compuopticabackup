// Email Service Module Exports
// Centralized exports for the modular email service

// Main service
export { EmailService, emailService as default } from './EmailService'

// Core services
export { EmailProvider } from './core/EmailProvider'
export { EmailValidator } from './core/EmailValidator'
export { EmailQueue } from './core/EmailQueue'

// Configuration
export { EMAIL_CONFIG, EMAIL_TEMPLATES } from './config/EmailConfig'
export type { EmailServiceConfig, EmailProviderConfig, EmailTemplateType } from './config/EmailConfig'

// Template services
export { TemplateRenderer } from './templates/TemplateRenderer'
export { OrderConfirmationTemplate } from './templates/generators/OrderConfirmationTemplate'
export { ShippingNotificationTemplate } from './templates/generators/ShippingNotificationTemplate'
export { DeliveryConfirmationTemplate } from './templates/generators/DeliveryConfirmationTemplate'
export { MarketingTemplate } from './templates/generators/MarketingTemplate'

// Campaign services
export { CampaignService } from './campaigns/CampaignService'

// Analytics services
export { EmailAnalytics } from './analytics/EmailAnalytics'

// Types
export type { 
  EmailSendRequest, 
  EmailSendResponse, 
  EmailProviderInterface 
} from './core/EmailProvider'

export type { 
  EmailQueueItem, 
  QueueStats 
} from './core/EmailQueue'

export type { 
  RenderContext, 
  TemplateVariables 
} from './templates/TemplateRenderer'

export type { 
  OrderConfirmationData 
} from './templates/generators/OrderConfirmationTemplate'

export type { 
  ShippingNotificationData 
} from './templates/generators/ShippingNotificationTemplate'

export type { 
  DeliveryConfirmationData 
} from './templates/generators/DeliveryConfirmationTemplate'

export type { 
  MarketingCampaignData, 
  MarketingRecipient 
} from './templates/generators/MarketingTemplate'

export type { 
  EmailCampaign, 
  CampaignRecipient, 
  CampaignStats, 
  CampaignProgress 
} from './campaigns/CampaignService'

export type { 
  EmailStats as AnalyticsStats, 
  TimeSeriesData, 
  TopPerformingContent, 
  EmailLog, 
  AnalyticsFilters 
} from './analytics/EmailAnalytics'