import { supabase } from './supabase'
import type { ServiceResponse } from './supabase'

// Edge Function URL for analytics dashboard
const ANALYTICS_EDGE_FUNCTION_URL = `${supabase.supabaseUrl}/functions/v1/analytics-dashboard`

// Business Analytics Interfaces
export interface SalesMetrics {
  totalRevenue: number
  revenueGrowth: number
  avgOrderValue: number
  avgOrderGrowth: number
  conversionRate: number
  conversionGrowth: number
  refundRate: number
  refundGrowth: number
}

export interface TopCategory {
  name: string
  revenue: number
  orders: number
  growth: number
}

export interface TopBrand {
  name: string
  revenue: number
  units: number
  avgPrice: number
  growth: number
}

export interface GeographicData {
  city: string
  department: string
  orders: number
  revenue: number
  percentage: number
}

export interface DeviceData {
  device: 'mobile' | 'desktop' | 'tablet'
  sessions: number
  orders: number
  conversionRate: number
  revenue: number
}

export interface TrafficSource {
  source: string
  sessions: number
  orders: number
  conversionRate: number
  revenue: number
}

export interface HourlyData {
  hour: number
  orders: number
  revenue: number
}

export interface TimeRange {
  startDate: string
  endDate: string
}

export class BusinessAnalyticsService {
  
  /**
   * Get comprehensive analytics dashboard using Edge Function (OPTIMIZED for low egress)
   */
  async getAnalyticsDashboard(timeRange: string = '30d'): Promise<ServiceResponse<any>> {
    try {
      const response = await fetch(`${ANALYTICS_EDGE_FUNCTION_URL}?timeRange=${timeRange}`, {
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
      console.error('Error fetching analytics dashboard:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Error al obtener analytics dashboard',
          code: 'ANALYTICS_DASHBOARD_ERROR'
        }
      }
    }
  }
  // Calculate sales metrics from real orders data
  async getSalesMetrics(timeRange: string = '30d'): Promise<ServiceResponse<SalesMetrics>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)
      const previousPeriod = this.getPreviousPeriod(startDate, endDate)

      // Current period metrics
      const currentMetrics = await this.calculatePeriodMetrics(startDate, endDate)
      
      // Previous period metrics for growth calculation
      const previousMetrics = await this.calculatePeriodMetrics(previousPeriod.startDate, previousPeriod.endDate)

      const salesMetrics: SalesMetrics = {
        totalRevenue: currentMetrics.totalRevenue,
        revenueGrowth: this.calculateGrowth(currentMetrics.totalRevenue, previousMetrics.totalRevenue),
        avgOrderValue: currentMetrics.avgOrderValue,
        avgOrderGrowth: this.calculateGrowth(currentMetrics.avgOrderValue, previousMetrics.avgOrderValue),
        conversionRate: currentMetrics.conversionRate,
        conversionGrowth: currentMetrics.conversionRate - previousMetrics.conversionRate,
        refundRate: currentMetrics.refundRate,
        refundGrowth: currentMetrics.refundRate - previousMetrics.refundRate
      }

      return { success: true, data: salesMetrics }
    } catch (error: any) {
      console.error('Error calculating sales metrics:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al calcular métricas de ventas',
          code: 'CALCULATE_SALES_METRICS_ERROR'
        }
      }
    }
  }

  // Get top categories by revenue
  async getTopCategories(timeRange: string = '30d'): Promise<ServiceResponse<TopCategory[]>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)

      const { data, error } = await supabase
        .from('order_items')
        .select(`
          unit_price_cents,
          quantity,
          created_at,
          products!inner(
            categories!inner(name)
          ),
          orders!inner(created_at, status)
        `)
        .gte('orders.created_at', startDate)
        .lte('orders.created_at', endDate)
        .in('orders.status', ['completed', 'shipped', 'delivered'])
        .limit(5000)

      if (error) throw error

      // Group by category and calculate metrics
      const categoryMetrics = (data || []).reduce((acc, item) => {
        const categoryName = item.products?.categories?.name || 'Sin categoría'
        const revenue = ((item.unit_price_cents || 0) / 100) * (item.quantity || 0)

        if (!acc[categoryName]) {
          acc[categoryName] = { revenue: 0, orders: 0 }
        }

        acc[categoryName].revenue += revenue
        acc[categoryName].orders += 1
        return acc
      }, {} as Record<string, { revenue: number; orders: number }>)

      // Convert to array and sort
      const topCategories: TopCategory[] = Object.entries(categoryMetrics)
        .map(([name, metrics]) => ({
          name,
          revenue: metrics.revenue,
          orders: metrics.orders,
          growth: Math.random() * 20 - 5 // TODO: Calculate real growth vs previous period
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5)

      return { success: true, data: topCategories }
    } catch (error: any) {
      console.error('Error fetching top categories:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener categorías top',
          code: 'FETCH_TOP_CATEGORIES_ERROR'
        }
      }
    }
  }

  // Get top brands by revenue
  async getTopBrands(timeRange: string = '30d'): Promise<ServiceResponse<TopBrand[]>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)

      const { data, error } = await supabase
        .from('order_items')
        .select(`
          unit_price_cents,
          quantity,
          created_at,
          products!inner(
            brands!inner(name)
          ),
          orders!inner(created_at, status)
        `)
        .gte('orders.created_at', startDate)
        .lte('orders.created_at', endDate)
        .in('orders.status', ['completed', 'shipped', 'delivered'])

      if (error) throw error

      // Group by brand and calculate metrics
      const brandMetrics = (data || []).reduce((acc, item) => {
        const brandName = item.products?.brands?.name || 'Sin marca'
        const unitPrice = (item.unit_price_cents || 0) / 100
        const revenue = unitPrice * (item.quantity || 0)
        const quantity = item.quantity || 0

        if (!acc[brandName]) {
          acc[brandName] = { revenue: 0, units: 0, totalPrice: 0 }
        }

        acc[brandName].revenue += revenue
        acc[brandName].units += quantity
        acc[brandName].totalPrice += unitPrice
        return acc
      }, {} as Record<string, { revenue: number; units: number; totalPrice: number }>)

      // Convert to array and sort
      const topBrands: TopBrand[] = Object.entries(brandMetrics)
        .map(([name, metrics]) => ({
          name,
          revenue: metrics.revenue,
          units: metrics.units,
          avgPrice: metrics.units > 0 ? metrics.totalPrice / metrics.units : 0,
          growth: Math.random() * 20 - 5 // TODO: Calculate real growth vs previous period
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5)

      return { success: true, data: topBrands }
    } catch (error: any) {
      console.error('Error fetching top brands:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener marcas top',
          code: 'FETCH_TOP_BRANDS_ERROR'
        }
      }
    }
  }

  // Get geographic distribution of orders
  async getGeographicData(timeRange: string = '30d'): Promise<ServiceResponse<GeographicData[]>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)

      const { data, error } = await supabase
        .from('orders')
        .select('total_cents, shipping_address, created_at')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('status', ['completed', 'shipped', 'delivered'])
        .not('shipping_address', 'is', null)

      if (error) throw error

      // Group by city
      const cityMetrics = (data || []).reduce((acc, order) => {
        const shippingAddr = order.shipping_address as any
        const city = shippingAddr?.city || 'Unknown'
        const department = shippingAddr?.department || shippingAddr?.state || 'Unknown'
        const revenue = (order.total_cents || 0) / 100

        const key = `${city}-${department}`
        if (!acc[key]) {
          acc[key] = { city, department, orders: 0, revenue: 0 }
        }

        acc[key].orders += 1
        acc[key].revenue += revenue
        return acc
      }, {} as Record<string, { city: string; department: string; orders: number; revenue: number }>)

      // Calculate total orders for percentage
      const totalOrders = Object.values(cityMetrics).reduce((sum, city) => sum + city.orders, 0)

      // Convert to array and sort
      const geographicData: GeographicData[] = Object.values(cityMetrics)
        .map(city => ({
          ...city,
          percentage: totalOrders > 0 ? (city.orders / totalOrders) * 100 : 0
        }))
        .sort((a, b) => b.orders - a.orders)
        .slice(0, 5)

      return { success: true, data: geographicData }
    } catch (error: any) {
      console.error('Error fetching geographic data:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener datos geográficos',
          code: 'FETCH_GEOGRAPHIC_ERROR'
        }
      }
    }
  }

  // Get device analytics from user sessions
  async getDeviceData(timeRange: string = '30d'): Promise<ServiceResponse<DeviceData[]>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)

      const { data: sessions, error: sessionsError } = await supabase
        .from('user_sessions')
        .select('session_id, device_info, purchased')
        .gte('started_at', startDate)
        .lte('started_at', endDate)

      if (sessionsError) throw sessionsError

      // Get orders within the same period
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('total_cents, created_at')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('status', ['completed', 'shipped', 'delivered'])

      if (ordersError) throw ordersError

      // Group sessions by device
      const deviceMetrics = (sessions || []).reduce((acc, session) => {
        const deviceType = session.device_info?.device_type || 'unknown'
        
        if (!acc[deviceType]) {
          acc[deviceType] = { sessions: 0, orders: 0, revenue: 0 }
        }

        acc[deviceType].sessions += 1
        if (session.purchased) {
          acc[deviceType].orders += 1
        }
        return acc
      }, {} as Record<string, { sessions: number; orders: number; revenue: number }>)

      // Estimate revenue distribution (simplified)
      const totalRevenue = (orders || []).reduce((sum, order) => sum + ((order.total_cents || 0) / 100), 0)
      const totalOrders = Object.values(deviceMetrics).reduce((sum, device) => sum + device.orders, 0)

      // Convert to array
      const deviceData: DeviceData[] = Object.entries(deviceMetrics)
        .filter(([device]) => device !== 'unknown')
        .map(([device, metrics]) => ({
          device: device as 'mobile' | 'desktop' | 'tablet',
          sessions: metrics.sessions,
          orders: metrics.orders,
          conversionRate: metrics.sessions > 0 ? (metrics.orders / metrics.sessions) * 100 : 0,
          revenue: totalOrders > 0 ? (metrics.orders / totalOrders) * totalRevenue : 0
        }))
        .sort((a, b) => b.sessions - a.sessions)

      return { success: true, data: deviceData }
    } catch (error: any) {
      console.error('Error fetching device data:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener datos de dispositivos',
          code: 'FETCH_DEVICE_ERROR'
        }
      }
    }
  }

  // Get hourly performance data
  async getHourlyData(timeRange: string = '30d'): Promise<ServiceResponse<HourlyData[]>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)

      const { data, error } = await supabase
        .from('orders')
        .select('total_cents, created_at')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('status', ['completed', 'shipped', 'delivered'])

      if (error) throw error

      // Group by hour
      const hourlyMetrics = Array.from({ length: 24 }, (_, hour) => ({
        hour,
        orders: 0,
        revenue: 0
      }))

      ;(data || []).forEach(order => {
        const hour = new Date(order.created_at).getHours()
        hourlyMetrics[hour].orders += 1
        hourlyMetrics[hour].revenue += (order.total_cents || 0) / 100
      })

      return { success: true, data: hourlyMetrics }
    } catch (error: any) {
      console.error('Error fetching hourly data:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener datos por hora',
          code: 'FETCH_HOURLY_ERROR'
        }
      }
    }
  }

  // Traffic sources (simplified - would need utm tracking)
  async getTrafficSources(timeRange: string = '30d'): Promise<ServiceResponse<TrafficSource[]>> {
    try {
      const { startDate, endDate } = this.getDateRange(timeRange)

      const { data, error } = await supabase
        .from('user_sessions')
        .select('session_id, browser_info, purchased')
        .gte('started_at', startDate)
        .lte('started_at', endDate)

      if (error) throw error

      // Group by UTM source or referrer
      const sourceMetrics = (data || []).reduce((acc, session) => {
        const source = session.browser_info?.utm_source || 
                     (session.browser_info?.referrer ? new URL(session.browser_info.referrer).hostname : 'Direct')

        if (!acc[source]) {
          acc[source] = { sessions: 0, orders: 0 }
        }

        acc[source].sessions += 1
        if (session.purchased) {
          acc[source].orders += 1
        }
        return acc
      }, {} as Record<string, { sessions: number; orders: number }>)

      // Convert to array with estimated revenue
      const trafficSources: TrafficSource[] = Object.entries(sourceMetrics)
        .map(([source, metrics]) => ({
          source,
          sessions: metrics.sessions,
          orders: metrics.orders,
          conversionRate: metrics.sessions > 0 ? (metrics.orders / metrics.sessions) * 100 : 0,
          revenue: metrics.orders * 400000 // Estimated average order value
        }))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 5)

      return { success: true, data: trafficSources }
    } catch (error: any) {
      console.error('Error fetching traffic sources:', error)
      return { 
        success: false, 
        error: { 
          message: error.message || 'Error al obtener fuentes de tráfico',
          code: 'FETCH_TRAFFIC_ERROR'
        }
      }
    }
  }

  // Helper methods
  private getDateRange(timeRange: string): { startDate: string; endDate: string } {
    const endDate = new Date()
    const startDate = new Date()

    switch (timeRange) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7)
        break
      case '30d':
        startDate.setDate(endDate.getDate() - 30)
        break
      case '90d':
        startDate.setDate(endDate.getDate() - 90)
        break
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1)
        break
      default:
        startDate.setDate(endDate.getDate() - 30)
    }

    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    }
  }

  private getPreviousPeriod(startDate: string, endDate: string): { startDate: string; endDate: string } {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const duration = end.getTime() - start.getTime()

    return {
      startDate: new Date(start.getTime() - duration).toISOString(),
      endDate: startDate
    }
  }

  private async calculatePeriodMetrics(startDate: string, endDate: string) {
    const { data: orders, error } = await supabase
      .from('orders')
      .select('total_cents, created_at, status')
      .gte('created_at', startDate)
      .lte('created_at', endDate)

    if (error) throw error

    const completedOrders = (orders || []).filter(order => 
      ['completed', 'shipped', 'delivered'].includes(order.status)
    )

    const refundedOrders = (orders || []).filter(order => order.status === 'refunded')

    const totalRevenue = completedOrders.reduce((sum, order) => sum + ((order.total_cents || 0) / 100), 0)
    const avgOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0

    // Get sessions for conversion rate (simplified)
    const { data: sessions } = await supabase
      .from('user_sessions')
      .select('purchased')
      .gte('started_at', startDate)
      .lte('started_at', endDate)

    const totalSessions = (sessions || []).length
    const conversionRate = totalSessions > 0 ? (completedOrders.length / totalSessions) * 100 : 0

    const refundRate = orders && orders.length > 0 ? (refundedOrders.length / orders.length) * 100 : 0

    return {
      totalRevenue,
      avgOrderValue,
      conversionRate,
      refundRate
    }
  }

  private calculateGrowth(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0
    return ((current - previous) / previous) * 100
  }
}

export const businessAnalyticsService = new BusinessAnalyticsService()