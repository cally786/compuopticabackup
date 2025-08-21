// Email Analytics Service
// Comprehensive email performance tracking and reporting

export interface EmailStats {
  sent: number
  delivered: number
  opened: number
  clicked: number
  bounced: number
  complained: number
  unsubscribed: number
  openRate: number
  clickRate: number
  bounceRate: number
  deliverabilityRate: number
  engagementRate: number
}

export interface TimeSeriesData {
  date: string
  sent: number
  delivered: number
  opened: number
  clicked: number
  bounced: number
}

export interface TopPerformingContent {
  subject: string
  openRate: number
  clickRate: number
  sentCount: number
}

export interface EmailLog {
  id: string
  to: string
  subject: string
  category: 'order_confirmation' | 'shipping_notification' | 'delivery_confirmation' | 'marketing' | 'password_reset' | 'welcome'
  status: 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'complained' | 'unsubscribed'
  templateId?: string
  campaignId?: string
  sentAt: Date
  deliveredAt?: Date
  openedAt?: Date
  clickedAt?: Date
  errorMessage?: string
  metadata?: Record<string, any>
}

export interface AnalyticsFilters {
  dateRange: {
    start: Date
    end: Date
  }
  category?: EmailLog['category']
  campaignId?: string
  status?: EmailLog['status']
}

export class EmailAnalytics {
  private emailLogs: EmailLog[] = []
  private performanceCache: Map<string, any> = new Map()
  private cacheTimeout = 5 * 60 * 1000 // 5 minutes

  /**
   * Record email event for analytics
   */
  recordEmailEvent(event: {
    emailId: string
    to: string
    subject: string
    category: EmailLog['category']
    status: EmailLog['status']
    templateId?: string
    campaignId?: string
    timestamp: Date
    metadata?: Record<string, any>
    errorMessage?: string
  }): void {
    const existingLog = this.emailLogs.find(log => log.id === event.emailId)

    if (existingLog) {
      // Update existing log with new status
      existingLog.status = event.status
      
      switch (event.status) {
        case 'delivered':
          existingLog.deliveredAt = event.timestamp
          break
        case 'opened':
          existingLog.openedAt = event.timestamp
          break
        case 'clicked':
          existingLog.clickedAt = event.timestamp
          break
      }
      
      if (event.errorMessage) {
        existingLog.errorMessage = event.errorMessage
      }
    } else {
      // Create new log entry
      const emailLog: EmailLog = {
        id: event.emailId,
        to: event.to,
        subject: event.subject,
        category: event.category,
        status: event.status,
        templateId: event.templateId,
        campaignId: event.campaignId,
        sentAt: event.timestamp,
        metadata: event.metadata,
        errorMessage: event.errorMessage
      }

      this.emailLogs.push(emailLog)
    }

    // Clear performance cache when new data is added
    this.clearCache()
  }

  /**
   * Get overall email statistics for a time period
   */
  getEmailStats(filters: AnalyticsFilters): EmailStats {
    const cacheKey = `stats_${JSON.stringify(filters)}`
    const cached = this.getCachedResult(cacheKey)
    if (cached) return cached

    const filteredLogs = this.filterLogs(filters)
    
    const stats = this.calculateStats(filteredLogs)
    this.setCachedResult(cacheKey, stats)
    
    return stats
  }

  /**
   * Get time series data for charts
   */
  getTimeSeriesData(filters: AnalyticsFilters, granularity: 'day' | 'week' | 'month' = 'day'): TimeSeriesData[] {
    const cacheKey = `timeseries_${JSON.stringify(filters)}_${granularity}`
    const cached = this.getCachedResult(cacheKey)
    if (cached) return cached

    const filteredLogs = this.filterLogs(filters)
    const groupedData = this.groupByTimeInterval(filteredLogs, granularity)
    
    this.setCachedResult(cacheKey, groupedData)
    return groupedData
  }

  /**
   * Get top performing email subjects/campaigns
   */
  getTopPerformingContent(filters: AnalyticsFilters, limit = 10): TopPerformingContent[] {
    const cacheKey = `top_content_${JSON.stringify(filters)}_${limit}`
    const cached = this.getCachedResult(cacheKey)
    if (cached) return cached

    const filteredLogs = this.filterLogs(filters)
    const contentPerformance = new Map<string, {
      sent: number
      opened: number
      clicked: number
    }>()

    // Group by subject
    filteredLogs.forEach(log => {
      const existing = contentPerformance.get(log.subject) || { sent: 0, opened: 0, clicked: 0 }
      
      existing.sent++
      if (log.status === 'opened' || log.openedAt) existing.opened++
      if (log.status === 'clicked' || log.clickedAt) existing.clicked++
      
      contentPerformance.set(log.subject, existing)
    })

    // Calculate rates and sort
    const topContent: TopPerformingContent[] = Array.from(contentPerformance.entries())
      .map(([subject, stats]) => ({
        subject,
        openRate: stats.sent > 0 ? (stats.opened / stats.sent) * 100 : 0,
        clickRate: stats.opened > 0 ? (stats.clicked / stats.opened) * 100 : 0,
        sentCount: stats.sent
      }))
      .filter(item => item.sentCount >= 5) // Minimum volume for meaningful stats
      .sort((a, b) => b.openRate - a.openRate)
      .slice(0, limit)

    this.setCachedResult(cacheKey, topContent)
    return topContent
  }

  /**
   * Get email performance by category
   */
  getPerformanceByCategory(filters: AnalyticsFilters): Record<string, EmailStats> {
    const cacheKey = `category_performance_${JSON.stringify(filters)}`
    const cached = this.getCachedResult(cacheKey)
    if (cached) return cached

    const filteredLogs = this.filterLogs(filters)
    const categoryGroups = new Map<string, EmailLog[]>()

    // Group logs by category
    filteredLogs.forEach(log => {
      const category = log.category
      if (!categoryGroups.has(category)) {
        categoryGroups.set(category, [])
      }
      categoryGroups.get(category)!.push(log)
    })

    // Calculate stats for each category
    const categoryStats: Record<string, EmailStats> = {}
    for (const [category, logs] of categoryGroups.entries()) {
      categoryStats[category] = this.calculateStats(logs)
    }

    this.setCachedResult(cacheKey, categoryStats)
    return categoryStats
  }

  /**
   * Get recent email logs with pagination
   */
  getRecentLogs(filters: AnalyticsFilters, page = 1, limit = 50): {
    logs: EmailLog[]
    total: number
    hasMore: boolean
  } {
    const filteredLogs = this.filterLogs(filters)
      .sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime())

    const total = filteredLogs.length
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    
    const logs = filteredLogs.slice(startIndex, endIndex)
    const hasMore = endIndex < total

    return { logs, total, hasMore }
  }

  /**
   * Get bounce analysis with reasons
   */
  getBounceAnalysis(filters: AnalyticsFilters): {
    totalBounces: number
    hardBounces: number
    softBounces: number
    bounceReasons: Record<string, number>
  } {
    const cacheKey = `bounce_analysis_${JSON.stringify(filters)}`
    const cached = this.getCachedResult(cacheKey)
    if (cached) return cached

    const bouncedLogs = this.filterLogs(filters)
      .filter(log => log.status === 'bounced')

    const bounceReasons: Record<string, number> = {}
    let hardBounces = 0
    let softBounces = 0

    bouncedLogs.forEach(log => {
      const reason = log.errorMessage || 'Unknown'
      bounceReasons[reason] = (bounceReasons[reason] || 0) + 1

      // Simple heuristic for hard vs soft bounces
      if (reason.includes('does not exist') || reason.includes('invalid')) {
        hardBounces++
      } else {
        softBounces++
      }
    })

    const result = {
      totalBounces: bouncedLogs.length,
      hardBounces,
      softBounces,
      bounceReasons
    }

    this.setCachedResult(cacheKey, result)
    return result
  }

  /**
   * Export analytics data to CSV
   */
  exportToCSV(filters: AnalyticsFilters): string {
    const logs = this.filterLogs(filters)
    
    const headers = [
      'Email ID',
      'Recipient',
      'Subject',
      'Category',
      'Status',
      'Campaign ID',
      'Sent At',
      'Delivered At',
      'Opened At',
      'Clicked At',
      'Error Message'
    ]

    const rows = logs.map(log => [
      log.id,
      log.to,
      log.subject,
      log.category,
      log.status,
      log.campaignId || '',
      log.sentAt.toISOString(),
      log.deliveredAt?.toISOString() || '',
      log.openedAt?.toISOString() || '',
      log.clickedAt?.toISOString() || '',
      log.errorMessage || ''
    ])

    return [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')
  }

  /**
   * Filter logs based on criteria
   */
  private filterLogs(filters: AnalyticsFilters): EmailLog[] {
    return this.emailLogs.filter(log => {
      // Date range filter
      if (log.sentAt < filters.dateRange.start || log.sentAt > filters.dateRange.end) {
        return false
      }

      // Category filter
      if (filters.category && log.category !== filters.category) {
        return false
      }

      // Campaign filter
      if (filters.campaignId && log.campaignId !== filters.campaignId) {
        return false
      }

      // Status filter
      if (filters.status && log.status !== filters.status) {
        return false
      }

      return true
    })
  }

  /**
   * Calculate statistics from email logs
   */
  private calculateStats(logs: EmailLog[]): EmailStats {
    const sent = logs.length
    const delivered = logs.filter(log => 
      log.status === 'delivered' || log.deliveredAt || 
      log.status === 'opened' || log.openedAt ||
      log.status === 'clicked' || log.clickedAt
    ).length
    const opened = logs.filter(log => log.status === 'opened' || log.openedAt || log.status === 'clicked' || log.clickedAt).length
    const clicked = logs.filter(log => log.status === 'clicked' || log.clickedAt).length
    const bounced = logs.filter(log => log.status === 'bounced').length
    const complained = logs.filter(log => log.status === 'complained').length
    const unsubscribed = logs.filter(log => log.status === 'unsubscribed').length

    return {
      sent,
      delivered,
      opened,
      clicked,
      bounced,
      complained,
      unsubscribed,
      openRate: delivered > 0 ? (opened / delivered) * 100 : 0,
      clickRate: opened > 0 ? (clicked / opened) * 100 : 0,
      bounceRate: sent > 0 ? (bounced / sent) * 100 : 0,
      deliverabilityRate: sent > 0 ? (delivered / sent) * 100 : 0,
      engagementRate: delivered > 0 ? ((opened + clicked) / delivered) * 100 : 0
    }
  }

  /**
   * Group logs by time interval
   */
  private groupByTimeInterval(logs: EmailLog[], granularity: 'day' | 'week' | 'month'): TimeSeriesData[] {
    const groups = new Map<string, EmailLog[]>()
    
    logs.forEach(log => {
      const date = this.getTimeGroupKey(log.sentAt, granularity)
      if (!groups.has(date)) {
        groups.set(date, [])
      }
      groups.get(date)!.push(log)
    })

    return Array.from(groups.entries())
      .map(([date, groupLogs]) => {
        const stats = this.calculateStats(groupLogs)
        return {
          date,
          sent: stats.sent,
          delivered: stats.delivered,
          opened: stats.opened,
          clicked: stats.clicked,
          bounced: stats.bounced
        }
      })
      .sort((a, b) => a.date.localeCompare(b.date))
  }

  /**
   * Get time group key based on granularity
   */
  private getTimeGroupKey(date: Date, granularity: 'day' | 'week' | 'month'): string {
    switch (granularity) {
      case 'day':
        return date.toISOString().split('T')[0]
      case 'week':
        const week = new Date(date)
        week.setDate(week.getDate() - week.getDay())
        return week.toISOString().split('T')[0]
      case 'month':
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      default:
        return date.toISOString().split('T')[0]
    }
  }

  /**
   * Cache management methods
   */
  private getCachedResult(key: string): any {
    const cached = this.performanceCache.get(key)
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data
    }
    return null
  }

  private setCachedResult(key: string, data: any): void {
    this.performanceCache.set(key, {
      data,
      timestamp: Date.now()
    })
  }

  private clearCache(): void {
    this.performanceCache.clear()
  }

  /**
   * Get analytics summary for dashboard
   */
  getDashboardSummary(filters: AnalyticsFilters): {
    totalStats: EmailStats
    recentTrend: 'up' | 'down' | 'stable'
    topCategory: string
    alertsCount: number
  } {
    const totalStats = this.getEmailStats(filters)
    
    // Calculate trend (simplified - comparing last 7 days vs previous 7 days)
    const now = new Date()
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const previous7Days = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
    
    const recent = this.getEmailStats({
      ...filters,
      dateRange: { start: last7Days, end: now }
    })
    
    const previous = this.getEmailStats({
      ...filters,
      dateRange: { start: previous7Days, end: last7Days }
    })

    let recentTrend: 'up' | 'down' | 'stable' = 'stable'
    if (recent.sent > previous.sent * 1.1) recentTrend = 'up'
    else if (recent.sent < previous.sent * 0.9) recentTrend = 'down'

    // Get top performing category
    const categoryPerformance = this.getPerformanceByCategory(filters)
    const topCategory = Object.entries(categoryPerformance)
      .sort(([,a], [,b]) => b.sent - a.sent)[0]?.[0] || 'marketing'

    // Count alerts (high bounce rate, low delivery rate, etc.)
    let alertsCount = 0
    if (totalStats.bounceRate > 5) alertsCount++
    if (totalStats.deliverabilityRate < 95) alertsCount++
    if (totalStats.openRate < 15) alertsCount++

    return {
      totalStats,
      recentTrend,
      topCategory,
      alertsCount
    }
  }
}