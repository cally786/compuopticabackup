// Email Management Custom Hooks
// Optimized hooks for managing email data and operations

import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import emailService from '../services/emailService'
import type { 
  EmailStats, 
  EmailCampaign, 
  EmailTemplate, 
  EmailLog, 
  TimeRange,
  EmailSettings 
} from '../types/email'
import { 
  generateMockCampaigns, 
  generateMockEmailLogs 
} from '../utils/emailUtils'

// Main hook for email management data
export const useEmailManagement = (initialTimeRange: TimeRange = '30d') => {
  const [loading, setLoading] = useState(true)
  const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>(initialTimeRange)
  
  // Data states
  const [emailStats, setEmailStats] = useState<EmailStats | null>(null)
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([])
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([])

  // Load email data
  const loadEmailData = useCallback(async () => {
    setLoading(true)
    try {
      // Load in parallel for better performance
      const [stats, templatesData] = await Promise.all([
        emailService.getEmailStats(selectedTimeRange),
        emailService.getEmailTemplates()
      ])

      setEmailStats(stats)
      setTemplates(templatesData)
      
      // Load mock data for campaigns and logs
      setCampaigns(generateMockCampaigns())
      setEmailLogs(generateMockEmailLogs())
      
    } catch (error) {
      toast.error('Error al cargar datos de email')
    } finally {
      setLoading(false)
    }
  }, [selectedTimeRange])

  // Load data on mount and time range change
  useEffect(() => {
    loadEmailData()
  }, [loadEmailData])

  // Campaign management actions
  const handlePauseCampaign = useCallback(async (campaignId: string) => {
    try {
      setCampaigns(prev => prev.map(campaign => 
        campaign.id === campaignId 
          ? { ...campaign, status: 'paused' }
          : campaign
      ))
      toast.success('Campaña pausada')
    } catch (error) {
      toast.error('Error al pausar campaña')
    }
  }, [])

  const handleResumeCampaign = useCallback(async (campaignId: string) => {
    try {
      setCampaigns(prev => prev.map(campaign => 
        campaign.id === campaignId 
          ? { ...campaign, status: 'sending' }
          : campaign
      ))
      toast.success('Campaña reanudada')
    } catch (error) {
      toast.error('Error al reanudar campaña')
    }
  }, [])

  // Template management actions
  const handleSendTestEmail = useCallback(async (templateId: string) => {
    try {
      toast.success('Email de prueba enviado')
    } catch (error) {
      toast.error('Error al enviar email de prueba')
    }
  }, [])

  return {
    // State
    loading,
    selectedTimeRange,
    emailStats,
    campaigns,
    templates,
    emailLogs,
    
    // Actions
    setSelectedTimeRange,
    loadEmailData,
    handlePauseCampaign,
    handleResumeCampaign,
    handleSendTestEmail
  }
}

// Hook for email search and filtering
export const useEmailSearch = () => {
  const [searchTerm, setSearchTerm] = useState('')
  
  const clearSearch = useCallback(() => {
    setSearchTerm('')
  }, [])

  return {
    searchTerm,
    setSearchTerm,
    clearSearch
  }
}

// Hook for email settings management
export const useEmailSettings = () => {
  const [settings, setSettings] = useState<EmailSettings>({
    provider: 'mailgun',
    domain: 'mg.compuoptica.co',
    fromEmail: 'no-reply@compuoptica.co',
    fromName: 'CompuÓptica',
    rateLimits: {
      emailsPerHour: 1000,
      emailsPerDay: 10000,
      delayBetweenEmails: 100
    }
  })

  const saveSettings = useCallback(async (newSettings: EmailSettings) => {
    try {
      setSettings(newSettings)
      // In real implementation, would save to API
      toast.success('Configuración guardada exitosamente')
    } catch (error) {
      toast.error('Error al guardar configuración')
      throw error
    }
  }, [])

  const testConnection = useCallback(async () => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success('Conexión exitosa')
    } catch (error) {
      toast.error('Error de conexión')
      throw error
    }
  }, [])

  return {
    settings,
    saveSettings,
    testConnection
  }
}

// Hook for campaign statistics
export const useCampaignStats = (campaigns: EmailCampaign[]) => {
  const stats = useMemo(() => {
    const totalCampaigns = campaigns.length
    const activeCampaigns = campaigns.filter(c => c.status === 'sending').length
    const completedCampaigns = campaigns.filter(c => c.status === 'sent').length
    const totalRecipients = campaigns.reduce((sum, c) => sum + c.recipientCount, 0)
    const totalSent = campaigns.reduce((sum, c) => sum + c.sentCount, 0)
    const totalOpened = campaigns.reduce((sum, c) => sum + c.openCount, 0)
    const totalClicked = campaigns.reduce((sum, c) => sum + c.clickCount, 0)

    return {
      totalCampaigns,
      activeCampaigns,
      completedCampaigns,
      totalRecipients,
      totalSent,
      totalOpened,
      totalClicked,
      averageOpenRate: totalSent > 0 ? (totalOpened / totalSent) * 100 : 0,
      averageClickRate: totalOpened > 0 ? (totalClicked / totalOpened) * 100 : 0
    }
  }, [campaigns])

  return stats
}

// Hook for template statistics
export const useTemplateStats = (templates: EmailTemplate[]) => {
  const stats = useMemo(() => {
    const totalTemplates = templates.length
    const activeTemplates = templates.filter(t => t.isActive).length
    const templatesByCategory = templates.reduce((acc, template) => {
      const category = template.category || 'other'
      acc[category] = (acc[category] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return {
      totalTemplates,
      activeTemplates,
      inactiveTemplates: totalTemplates - activeTemplates,
      templatesByCategory
    }
  }, [templates])

  return stats
}

// Hook for performance optimization with debounced search
export const useDebouncedSearch = (initialValue: string = '', delay: number = 300) => {
  const [value, setValue] = useState(initialValue)
  const [debouncedValue, setDebouncedValue] = useState(initialValue)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return [debouncedValue, setValue] as const
}

// Hook for pagination
export const usePagination = <T>(items: T[], itemsPerPage: number = 10) => {
  const [currentPage, setCurrentPage] = useState(1)

  const totalPages = Math.ceil(items.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentItems = items.slice(startIndex, endIndex)

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }, [totalPages])

  const nextPage = useCallback(() => {
    goToPage(currentPage + 1)
  }, [currentPage, goToPage])

  const prevPage = useCallback(() => {
    goToPage(currentPage - 1)
  }, [currentPage, goToPage])

  // Reset to first page when items change
  useEffect(() => {
    setCurrentPage(1)
  }, [items.length])

  return {
    currentPage,
    totalPages,
    currentItems,
    goToPage,
    nextPage,
    prevPage,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1
  }
}