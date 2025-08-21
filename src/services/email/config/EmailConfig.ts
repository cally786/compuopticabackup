// Email Configuration Management
// Centralized configuration for email service providers and settings

export interface EmailProviderConfig {
  name: string
  apiKey: string
  baseUrl?: string
  domain?: string
  rateLimits?: {
    emailsPerHour: number
    emailsPerDay: number
    delayBetweenEmails: number
  }
}

export interface EmailServiceConfig {
  primaryProvider: EmailProviderConfig
  backupProvider?: EmailProviderConfig
  fromEmail: string
  fromName: string
  replyTo: string
  retryAttempts: number
  retryDelay: number
  batchSize: number
  rateLimiting: {
    enabled: boolean
    emailsPerHour: number
    emailsPerDay: number
    delayBetweenEmails: number
  }
}

// Helper to get environment variables safely  
const getEnvVar = (key: string, defaultValue: string): string => {
  // Return default values during development
  // In production build, these would be replaced by actual env vars
  return defaultValue
}

// Colombian market optimized email configuration
export const EMAIL_CONFIG: EmailServiceConfig = {
  primaryProvider: {
    name: 'mailgun',
    apiKey: getEnvVar('VITE_MAILGUN_API_KEY', ''),
    baseUrl: 'https://api.mailgun.net/v3',
    domain: 'mg.compuoptica.co',
    rateLimits: {
      emailsPerHour: 1000,
      emailsPerDay: 10000,
      delayBetweenEmails: 50
    }
  },
  backupProvider: {
    name: 'sendgrid',
    apiKey: getEnvVar('VITE_SENDGRID_API_KEY', ''),
    baseUrl: 'https://api.sendgrid.com/v3',
    rateLimits: {
      emailsPerHour: 500,
      emailsPerDay: 5000,
      delayBetweenEmails: 100
    }
  },
  fromEmail: 'no-reply@compuoptica.co',
  fromName: 'CompuÓptica',
  replyTo: 'soporte@compuoptica.co',
  retryAttempts: 3,
  retryDelay: 1000,
  batchSize: 50,
  rateLimiting: {
    enabled: true,
    emailsPerHour: 800,
    emailsPerDay: 8000,
    delayBetweenEmails: 100
  }
}

// Template IDs for different email types
export const EMAIL_TEMPLATES = {
  ORDER_CONFIRMATION: 'order-confirmation-v3',
  SHIPPING_NOTIFICATION: 'shipping-notification-v3',
  DELIVERY_CONFIRMATION: 'delivery-confirmation-v3',
  WELCOME: 'welcome-customer-v3',
  PASSWORD_RESET: 'password-reset-v3',
  NEWSLETTER: 'newsletter-v3',
  PROMOTIONAL_OFFER: 'promotional-offer-v3',
  ABANDONED_CART: 'abandoned-cart-v3'
} as const

export type EmailTemplateType = typeof EMAIL_TEMPLATES[keyof typeof EMAIL_TEMPLATES]