import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse,
  Tables, 
  TablesInsert, 
  TablesUpdate 
} from './supabase'

// Edge Function URL for session analytics
const SESSION_ANALYTICS_EDGE_FUNCTION_URL = `${supabase.supabaseUrl}/functions/v1/session-analytics`

type UserSession = Tables<'user_sessions'>
type ProductVisit = Tables<'product_visits'>

export interface SessionData {
  session_id: string
  user_id?: string
  device_info?: {
    user_agent: string
    screen_width: number
    screen_height: number
    device_type: 'mobile' | 'tablet' | 'desktop'
    os: string
    browser: string
  }
  browser_info?: {
    language: string
    timezone: string
    referrer?: string
    utm_source?: string
    utm_medium?: string
    utm_campaign?: string
  }
  location?: {
    country_code: string
    city: string
  }
}

export interface ProductVisitData {
  product_id: string
  session_id: string
  user_id?: string
  duration_ms?: number
  viewed_details?: boolean
  viewed_gallery?: boolean
  added_to_cart?: boolean
}

export interface AnalyticsFilters {
  date_range?: [string, string]
  user_id?: string
  country_code?: string
  device_type?: string
  product_ids?: string[]
}

export interface SessionAnalytics {
  total_sessions: number
  unique_users: number
  avg_session_duration: number
  bounce_rate: number
  conversion_rate: number
  top_countries: { country_code: string; sessions: number }[]
  device_breakdown: { device_type: string; sessions: number }[]
}

export interface ProductAnalytics {
  product_id: string
  product_name: string
  total_visits: number
  unique_visitors: number
  avg_duration: number
  conversion_rate: number
  bounce_rate: number
}

export class AnalyticsService extends BaseService {

  /**
   * Get session analytics using Edge Function (OPTIMIZED for low egress)
   */
  async getSessionAnalytics(timeRange: string = '7d', limit: number = 1000): Promise<ServiceResponse<any>> {
    try {
      const response = await fetch(`${SESSION_ANALYTICS_EDGE_FUNCTION_URL}?timeRange=${timeRange}&limit=${limit}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabase.supabaseKey}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Edge Function failed: ${response.status}`)
      }

      const data = await response.json()

      return {
        success: true,
        data
      }
    } catch (error: any) {
      console.error('Error fetching session analytics:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al obtener session analytics',
          code: 'SESSION_ANALYTICS_ERROR'
        }
      }
    }
  }
  private currentSessionId: string | null = null
  private sessionStartTime: number | null = null

  constructor() {
    super(supabase)
    this.initializeSession()
  }

  // Session Management
  private generateSessionId(): string {
    return crypto.randomUUID()
  }

  private async initializeSession(): Promise<void> {
    // Get or create session ID
    this.currentSessionId = sessionStorage.getItem('analytics_session_id')
    
    if (!this.currentSessionId) {
      this.currentSessionId = this.generateSessionId()
      sessionStorage.setItem('analytics_session_id', this.currentSessionId)
    }

    this.sessionStartTime = Date.now()

    // Start session if not already started
    await this.startSession()
  }

  async startSession(sessionData?: Partial<SessionData>): Promise<ServiceResponse<boolean>> {
    if (!this.currentSessionId) {
      return {
        data: false,
        error: {
          message: 'No session ID available',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        // Check if session already exists
        const existingSession = await this.client
          .from('user_sessions')
          .select('id')
          .eq('session_id', this.currentSessionId)
          .single()

        if (!existingSession.error) {
          // Session already exists
          return { data: true, error: null }
        }

        // Detect device and browser info
        const deviceInfo = this.detectDeviceInfo()
        const browserInfo = this.detectBrowserInfo()
        const location = await this.detectLocation()

        const sessionInsert: TablesInsert<'user_sessions'> = {
          session_id: this.currentSessionId!,
          user_id: sessionData?.user_id,
          started_at: new Date().toISOString(),
          device_info: sessionData?.device_info || deviceInfo,
          browser_info: sessionData?.browser_info || browserInfo,
          country_code: sessionData?.location?.country_code || location?.country_code,
          city: sessionData?.location?.city || location?.city,
          page_views: 1
        }

        const result = await this.client
          .from('user_sessions')
          .insert(sessionInsert)

        return { data: !result.error, error: result.error }
      },
      `session:${this.currentSessionId}`,
      10 * 60 * 1000 // 10 minutes cache
    )
  }

  async updateSession(updates: {
    page_views?: number
    products_viewed?: string[]
    added_to_cart?: boolean
    purchased?: boolean
    user_id?: string
  }): Promise<ServiceResponse<boolean>> {
    if (!this.currentSessionId) {
      return {
        data: false,
        error: {
          message: 'No active session',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const updateData: TablesUpdate<'user_sessions'> = {
          ...updates,
          session_duration_ms: this.sessionStartTime 
            ? Date.now() - this.sessionStartTime 
            : undefined
        }

        const result = await this.client
          .from('user_sessions')
          .update(updateData)
          .eq('session_id', this.currentSessionId!)

        // Clear session cache
        this.clearCache(`session:${this.currentSessionId}`)

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for mutations
      0
    )
  }

  async endSession(): Promise<ServiceResponse<boolean>> {
    if (!this.currentSessionId || !this.sessionStartTime) {
      return { data: true, error: null, success: true }
    }

    return this.executeQuery(
      async () => {
        const sessionDuration = Date.now() - this.sessionStartTime!

        const result = await this.client
          .from('user_sessions')
          .update({
            ended_at: new Date().toISOString(),
            session_duration_ms: sessionDuration
          })
          .eq('session_id', this.currentSessionId!)

        // Clear session data
        sessionStorage.removeItem('analytics_session_id')
        this.currentSessionId = null
        this.sessionStartTime = null

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Product Visit Tracking
  async trackProductVisit(data: ProductVisitData): Promise<ServiceResponse<boolean>> {
    if (!this.currentSessionId) {
      await this.initializeSession()
    }

    return this.executeQuery(
      async () => {
        const visitData: TablesInsert<'product_visits'> = {
          ...data,
          session_id: this.currentSessionId!
        }

        const result = await this.client
          .from('product_visits')
          .insert(visitData)

        // Update session with viewed product
        const currentProducts = await this.getCurrentSessionProducts()
        const updatedProducts = [...new Set([...currentProducts, data.product_id])]
        
        await this.updateSession({
          products_viewed: updatedProducts
        })

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for tracking operations
      0
    )
  }

  async updateProductVisit(
    productId: string,
    updates: Partial<ProductVisitData>
  ): Promise<ServiceResponse<boolean>> {
    if (!this.currentSessionId) {
      return {
        data: false,
        error: {
          message: 'No active session',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('product_visits')
          .update(updates)
          .eq('product_id', productId)
          .eq('session_id', this.currentSessionId!)

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Analytics Queries
  async getSessionAnalytics(
    filters: AnalyticsFilters = {}
  ): Promise<ServiceResponse<SessionAnalytics>> {
    const cacheKey = `session_analytics:${JSON.stringify(filters)}`

    return this.executeQuery(
      async () => {
        let query = this.client
          .from('user_sessions')
          .select('id, session_id, device_info, created_at, last_activity')
          .limit(1000)

        // Apply filters
        if (filters.date_range) {
          query = query
            .gte('started_at', filters.date_range[0])
            .lte('started_at', filters.date_range[1])
        }

        if (filters.user_id) {
          query = query.eq('user_id', filters.user_id)
        }

        if (filters.country_code) {
          query = query.eq('country_code', filters.country_code)
        }

        const result = await query

        if (result.error) return result

        const sessions = result.data || []

        // Calculate analytics
        const totalSessions = sessions.length
        const uniqueUsers = new Set(
          sessions.filter(s => s.user_id).map(s => s.user_id)
        ).size

        const avgSessionDuration = sessions
          .filter(s => s.session_duration_ms)
          .reduce((sum, s) => sum + (s.session_duration_ms || 0), 0) / totalSessions

        const bounces = sessions.filter(s => (s.page_views || 0) <= 1).length
        const bounceRate = totalSessions > 0 ? bounces / totalSessions : 0

        const conversions = sessions.filter(s => s.purchased).length
        const conversionRate = totalSessions > 0 ? conversions / totalSessions : 0

        // Top countries
        const countryCount = sessions.reduce((acc, s) => {
          if (s.country_code) {
            acc[s.country_code] = (acc[s.country_code] || 0) + 1
          }
          return acc
        }, {} as Record<string, number>)

        const topCountries = Object.entries(countryCount)
          .map(([country_code, sessions]) => ({ country_code, sessions }))
          .sort((a, b) => b.sessions - a.sessions)
          .slice(0, 10)

        // Device breakdown
        const deviceCount = sessions.reduce((acc, s) => {
          const deviceType = s.device_info?.device_type || 'unknown'
          acc[deviceType] = (acc[deviceType] || 0) + 1
          return acc
        }, {} as Record<string, number>)

        const deviceBreakdown = Object.entries(deviceCount)
          .map(([device_type, sessions]) => ({ device_type, sessions }))

        return {
          data: {
            total_sessions: totalSessions,
            unique_users: uniqueUsers,
            avg_session_duration: avgSessionDuration,
            bounce_rate: bounceRate,
            conversion_rate: conversionRate,
            top_countries: topCountries,
            device_breakdown: deviceBreakdown
          },
          error: null
        }
      },
      cacheKey,
      15 * 60 * 1000 // 15 minutes cache for analytics
    )
  }

  async getProductAnalytics(
    filters: AnalyticsFilters = {}
  ): Promise<ServiceResponse<ProductAnalytics[]>> {
    const cacheKey = `product_analytics:${JSON.stringify(filters)}`

    return this.executeQuery(
      async () => {
        let query = this.client
          .from('product_visits')
          .select(`
            *,
            product:products(id, name)
          `)

        // Apply filters
        if (filters.date_range) {
          query = query
            .gte('created_at', filters.date_range[0])
            .lte('created_at', filters.date_range[1])
        }

        if (filters.product_ids?.length) {
          query = query.in('product_id', filters.product_ids)
        }

        if (filters.user_id) {
          query = query.eq('user_id', filters.user_id)
        }

        const result = await query

        if (result.error) return result

        const visits = result.data || []

        // Group by product
        const productGroups = visits.reduce((acc, visit) => {
          const productId = visit.product_id
          if (!acc[productId]) {
            acc[productId] = []
          }
          acc[productId].push(visit)
          return acc
        }, {} as Record<string, typeof visits>)

        // Calculate analytics for each product
        const analytics = Object.entries(productGroups).map(([productId, productVisits]) => {
          const product = productVisits[0]?.product
          const totalVisits = productVisits.length
          const uniqueVisitors = new Set(
            productVisits.filter(v => v.session_id).map(v => v.session_id)
          ).size

          const durations = productVisits
            .filter(v => v.duration_ms)
            .map(v => v.duration_ms!)
          const avgDuration = durations.length > 0 
            ? durations.reduce((sum, d) => sum + d, 0) / durations.length 
            : 0

          const conversions = productVisits.filter(v => v.added_to_cart).length
          const conversionRate = totalVisits > 0 ? conversions / totalVisits : 0

          const bounces = productVisits.filter(v => (v.duration_ms || 0) < 10000).length
          const bounceRate = totalVisits > 0 ? bounces / totalVisits : 0

          return {
            product_id: productId,
            product_name: product?.name || 'Unknown Product',
            total_visits: totalVisits,
            unique_visitors: uniqueVisitors,
            avg_duration: avgDuration,
            conversion_rate: conversionRate,
            bounce_rate: bounceRate
          }
        })

        return { data: analytics, error: null }
      },
      cacheKey,
      15 * 60 * 1000 // 15 minutes cache for analytics
    )
  }

  // Utility Methods
  private detectDeviceInfo() {
    const userAgent = navigator.userAgent
    const screen = window.screen

    const deviceType = this.getDeviceType(userAgent)
    const os = this.getOS(userAgent)
    const browser = this.getBrowser(userAgent)

    return {
      user_agent: userAgent,
      screen_width: screen.width,
      screen_height: screen.height,
      device_type: deviceType,
      os,
      browser
    }
  }

  private detectBrowserInfo() {
    const urlParams = new URLSearchParams(window.location.search)

    return {
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      referrer: document.referrer || undefined,
      utm_source: urlParams.get('utm_source') || undefined,
      utm_medium: urlParams.get('utm_medium') || undefined,
      utm_campaign: urlParams.get('utm_campaign') || undefined
    }
  }

  private async detectLocation() {
    try {
      // Use a geolocation API service (you would implement this)
      // For now, return null - this would be integrated with a service like ipinfo.io
      return null
    } catch {
      return null
    }
  }

  private getDeviceType(userAgent: string): 'mobile' | 'tablet' | 'desktop' {
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      return 'tablet'
    }
    if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) {
      return 'mobile'
    }
    return 'desktop'
  }

  private getOS(userAgent: string): string {
    if (userAgent.includes('Windows')) return 'Windows'
    if (userAgent.includes('Mac')) return 'macOS'
    if (userAgent.includes('Linux')) return 'Linux'
    if (userAgent.includes('Android')) return 'Android'
    if (userAgent.includes('iOS')) return 'iOS'
    return 'Unknown'
  }

  private getBrowser(userAgent: string): string {
    if (userAgent.includes('Chrome')) return 'Chrome'
    if (userAgent.includes('Firefox')) return 'Firefox'
    if (userAgent.includes('Safari')) return 'Safari'
    if (userAgent.includes('Edge')) return 'Edge'
    if (userAgent.includes('Opera')) return 'Opera'
    return 'Unknown'
  }

  private async getCurrentSessionProducts(): Promise<string[]> {
    if (!this.currentSessionId) return []

    const result = await this.client
      .from('user_sessions')
      .select('products_viewed')
      .eq('session_id', this.currentSessionId)
      .single()

    return result.data?.products_viewed || []
  }

  // Public API
  getCurrentSessionId(): string | null {
    return this.currentSessionId
  }

  // Page view tracking
  async trackPageView(page: string): Promise<void> {
    const currentViews = await this.getCurrentPageViews()
    await this.updateSession({
      page_views: currentViews + 1
    })
  }

  private async getCurrentPageViews(): Promise<number> {
    if (!this.currentSessionId) return 0

    const result = await this.client
      .from('user_sessions')
      .select('page_views')
      .eq('session_id', this.currentSessionId)
      .single()

    return result.data?.page_views || 0
  }

  // Clear analytics cache
  clearAnalyticsCache(): void {
    this.clearCache('session_analytics:')
    this.clearCache('product_analytics:')
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService()