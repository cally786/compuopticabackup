import { supabase, BaseService } from './supabase'
import type { ServiceResponse } from './supabase'

// Dashboard data interfaces
export interface DashboardStats {
  totalRevenue: number
  revenueGrowth: number
  totalOrders: number
  ordersGrowth: number
  totalCustomers: number
  customersGrowth: number
  totalProducts: number
  productsGrowth: number
}

export interface RecentOrder {
  id: string
  customerName: string
  total: number
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  createdAt: string
  itemCount: number
}

export interface ProductAlert {
  id: string
  name: string
  brand: string
  currentStock: number
  minStock: number
  urgency: 'critical' | 'warning' | 'info'
}

export interface TopProduct {
  id: string
  name: string
  brand: string
  revenue: number
  unitsSold: number
  imageUrl: string
}

export class DashboardService extends BaseService {
  constructor() {
    super(supabase)
  }

  // Get overall dashboard statistics
  async getDashboardStats(timeRange: '7d' | '30d' | '90d' = '30d'): Promise<ServiceResponse<DashboardStats>> {
    const cacheKey = `dashboard_stats:${timeRange}`
    
    return this.executeQuery(
      async () => {
        const daysAgo = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90
        
        const { data, error } = await this.client.rpc('get_admin_dashboard_stats', {
          days_period: daysAgo
        })

        if (error) {
          throw error
        }

        return { data, error: null }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache
    )
  }

  // Get recent orders
  async getRecentOrders(limit: number = 5): Promise<ServiceResponse<RecentOrder[]>> {
    const cacheKey = `recent_orders:${limit}`
    
    return this.executeQuery(
      async () => {
        const { data, error } = await this.client.rpc('get_admin_recent_orders', {
          limit_count: limit
        })

        if (error) {
          throw error
        }

        return { data: data || [], error: null }
      },
      cacheKey,
      2 * 60 * 1000 // 2 minutes cache
    )
  }

  // Get inventory alerts
  async getInventoryAlerts(): Promise<ServiceResponse<ProductAlert[]>> {
    const cacheKey = 'inventory_alerts'
    
    return this.executeQuery(
      async () => {
        const { data, error } = await this.client.rpc('get_admin_inventory_alerts')

        if (error) {
          throw error
        }

        return { data: data || [], error: null }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache
    )
  }

  // Get top selling products
  async getTopProducts(limit: number = 3): Promise<ServiceResponse<TopProduct[]>> {
    const cacheKey = `top_products:${limit}`
    
    return this.executeQuery(
      async () => {
        const { data, error } = await this.client.rpc('get_admin_top_products', {
          limit_count: limit
        })

        if (error) {
          throw error
        }

        return { data: data || [], error: null }
      },
      cacheKey,
      10 * 60 * 1000 // 10 minutes cache
    )
  }
}

// Export singleton instance
export const dashboardService = new DashboardService()