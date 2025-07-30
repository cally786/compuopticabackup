// Email Management Utility Functions
import {
  DocumentTextIcon,
  ClockIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  ChartBarIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import type { EmailCampaign, EmailLog, StatusConfig, CategoryMapping } from '../types/email'

// Date and Number Formatting
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('es-CO').format(num)
}

export const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`
}

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(amount)
}

// Campaign Status Utilities
export const getCampaignStatusIcon = (status: EmailCampaign['status']) => {
  const iconMap = {
    draft: DocumentTextIcon,
    scheduled: ClockIcon,
    sending: PaperAirplaneIcon,
    sent: CheckCircleIcon,
    paused: ExclamationTriangleIcon
  }
  return iconMap[status]
}

export const getCampaignStatusText = (status: EmailCampaign['status']): string => {
  const statusMap = {
    draft: 'Borrador',
    scheduled: 'Programada',
    sending: 'Enviando',
    sent: 'Enviada',
    paused: 'Pausada'
  }
  return statusMap[status]
}

export const getCampaignStatusColor = (status: EmailCampaign['status']): string => {
  const colorMap = {
    draft: 'bg-gray-100 text-gray-800',
    scheduled: 'bg-blue-100 text-blue-800',
    sending: 'bg-yellow-100 text-yellow-800',
    sent: 'bg-green-100 text-green-800',
    paused: 'bg-orange-100 text-orange-800'
  }
  return colorMap[status]
}

// Email Log Status Utilities
export const getLogStatusIcon = (status: EmailLog['status']) => {
  const iconMap = {
    sent: PaperAirplaneIcon,
    delivered: CheckCircleIcon,
    opened: EyeIcon,
    clicked: ChartBarIcon,
    bounced: XCircleIcon,
    complained: ExclamationTriangleIcon
  }
  return iconMap[status]
}

export const getLogStatusText = (status: EmailLog['status']): string => {
  const statusMap = {
    sent: 'Enviado',
    delivered: 'Entregado',
    opened: 'Abierto',
    clicked: 'Clic',
    bounced: 'Rebotado',
    complained: 'Queja'
  }
  return statusMap[status]
}

export const getLogStatusColor = (status: EmailLog['status']): string => {
  const colorMap = {
    sent: 'text-blue-500',
    delivered: 'text-green-500',
    opened: 'text-purple-500',
    clicked: 'text-indigo-500',
    bounced: 'text-red-500',
    complained: 'text-orange-500'
  }
  return colorMap[status]
}

// Category Utilities
export const getCategoryText = (category: EmailLog['category']): string => {
  const categoryMap: CategoryMapping = {
    order_confirmation: 'Confirmación Pedido',
    shipping_notification: 'Notificación Envío',
    delivery_confirmation: 'Confirmación Entrega',
    marketing: 'Marketing',
    password_reset: 'Reset Contraseña',
    welcome: 'Bienvenida'
  }
  return categoryMap[category]
}

export const getCategoryColor = (category: EmailLog['category']): string => {
  const colorMap = {
    order_confirmation: 'bg-blue-100 text-blue-800',
    shipping_notification: 'bg-green-100 text-green-800',
    delivery_confirmation: 'bg-purple-100 text-purple-800',
    marketing: 'bg-yellow-100 text-yellow-800',
    password_reset: 'bg-red-100 text-red-800',
    welcome: 'bg-indigo-100 text-indigo-800'
  }
  return colorMap[category]
}

// Template Category Utilities
export const getTemplateCategoryColor = (category: string): string => {
  const colorMap = {
    transactional: 'bg-green-100 text-green-800',
    marketing: 'bg-blue-100 text-blue-800',
    notification: 'bg-purple-100 text-purple-800'
  }
  return colorMap[category] || 'bg-gray-100 text-gray-800'
}

export const getTemplateCategoryText = (category: string): string => {
  const categoryMap = {
    transactional: 'Transaccional',
    marketing: 'Marketing',
    notification: 'Notificación'
  }
  return categoryMap[category] || category
}

// Calculation Utilities
export const calculatePercentage = (numerator: number, denominator: number): string => {
  if (denominator === 0) return '0%'
  return formatPercentage((numerator / denominator) * 100)
}

export const calculateDeliveryRate = (delivered: number, sent: number): number => {
  if (sent === 0) return 0
  return (delivered / sent) * 100
}

export const calculateOpenRate = (opened: number, delivered: number): number => {
  if (delivered === 0) return 0
  return (opened / delivered) * 100
}

export const calculateClickRate = (clicked: number, opened: number): number => {
  if (opened === 0) return 0
  return (clicked / opened) * 100
}

// Search and Filter Utilities
export const filterEmailLogs = (logs: EmailLog[], searchTerm: string): EmailLog[] => {
  if (!searchTerm) return logs
  
  const term = searchTerm.toLowerCase()
  return logs.filter(log => 
    log.to.toLowerCase().includes(term) ||
    log.subject.toLowerCase().includes(term) ||
    getCategoryText(log.category).toLowerCase().includes(term)
  )
}

export const filterCampaigns = (campaigns: EmailCampaign[], searchTerm: string): EmailCampaign[] => {
  if (!searchTerm) return campaigns
  
  const term = searchTerm.toLowerCase()
  return campaigns.filter(campaign => 
    campaign.name.toLowerCase().includes(term) ||
    campaign.subject.toLowerCase().includes(term) ||
    campaign.type.toLowerCase().includes(term)
  )
}

// Time Range Utilities
export const getTimeRangeText = (range: '7d' | '30d' | '90d'): string => {
  const rangeMap = {
    '7d': '7 días',
    '30d': '30 días',
    '90d': '90 días'
  }
  return rangeMap[range]
}

// Validation Utilities
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export const isValidTemplate = (template: { name: string; subject: string; content: string }): boolean => {
  return !!(template.name && template.subject && template.content)
}

// Performance Utilities
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void => {
  let timeoutId: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func(...args), delay)
  }
}

export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void => {
  let inThrottle: boolean
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

// Mock Data Generators (for development/testing)
export const generateMockCampaigns = (): EmailCampaign[] => [
  {
    id: 'camp-001',
    name: 'Newsletter Enero 2025',
    subject: 'Nuevas Colecciones de Primavera - CompuÓptica',
    type: 'newsletter',
    status: 'sent',
    templateId: 'newsletter-v2',
    recipientCount: 2847,
    sentCount: 2847,
    openCount: 1521,
    clickCount: 342,
    sentAt: '2025-01-25T10:00:00Z',
    createdAt: '2025-01-23T14:30:00Z',
    createdBy: 'admin@compuoptica.co'
  },
  {
    id: 'camp-002',
    name: 'Promoción Ray-Ban 15% OFF',
    subject: '🕶️ 15% OFF en toda la colección Ray-Ban',
    type: 'promotion',
    status: 'sending',
    templateId: 'promotional-offer-v2',
    recipientCount: 1523,
    sentCount: 987,
    openCount: 456,
    clickCount: 123,
    scheduledAt: '2025-01-26T09:00:00Z',
    createdAt: '2025-01-24T16:20:00Z',
    createdBy: 'marketing@compuoptica.co'
  },
  {
    id: 'camp-003',
    name: 'Recuperación Carrito Abandonado',
    subject: '¿Olvidaste algo? Tus lentes te están esperando',
    type: 'abandoned_cart',
    status: 'scheduled',
    templateId: 'abandoned-cart-v2',
    recipientCount: 234,
    sentCount: 0,
    openCount: 0,
    clickCount: 0,
    scheduledAt: '2025-01-27T11:00:00Z',
    createdAt: '2025-01-26T12:15:00Z',
    createdBy: 'admin@compuoptica.co'
  }
]

export const generateMockEmailLogs = (): EmailLog[] => [
  {
    id: 'log-001',
    to: 'maria.gonzalez@email.com',
    subject: 'Confirmación de Pedido ORD-2025-001234 - CompuÓptica',
    category: 'order_confirmation',
    status: 'delivered',
    templateId: 'order-confirmation-v2',
    sentAt: '2025-01-26T16:30:00Z',
    deliveredAt: '2025-01-26T16:31:15Z',
    openedAt: '2025-01-26T18:45:22Z'
  },
  {
    id: 'log-002',
    to: 'carlos.rodriguez@empresa.com',
    subject: 'Tu pedido ORD-2025-001233 ha sido enviado 📦',
    category: 'shipping_notification',
    status: 'opened',
    templateId: 'shipping-notification-v2',
    sentAt: '2025-01-26T14:20:00Z',
    deliveredAt: '2025-01-26T14:21:08Z',
    openedAt: '2025-01-26T15:30:45Z'
  },
  {
    id: 'log-003',
    to: 'ana.martinez@gmail.com',
    subject: '¡Tu pedido ORD-2025-001232 ha sido entregado! ✅',
    category: 'delivery_confirmation',
    status: 'clicked',
    templateId: 'delivery-confirmation-v2',
    sentAt: '2025-01-26T08:45:00Z',
    deliveredAt: '2025-01-26T08:46:12Z',
    openedAt: '2025-01-26T10:15:33Z',
    clickedAt: '2025-01-26T10:16:45Z'
  },
  {
    id: 'log-004',
    to: 'usuario.invalido@dominio-inexistente.co',
    subject: 'Newsletter Enero 2025 - CompuÓptica',
    category: 'marketing',
    status: 'bounced',
    campaignId: 'camp-001',
    sentAt: '2025-01-25T10:00:00Z',
    errorMessage: 'Domain not found'
  }
]