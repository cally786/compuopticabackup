// ULTRATHINK Customer Traceability Service
// Servicio para rastrear el historial completo de compras de clientes

import { supabase } from './supabase'
import type { 
  CustomerPurchaseHistory, 
  CustomerSummary, 
  SalesAnalyticsItem,
  CustomerSearchResult 
} from '../types/CustomerTraceability'

class CustomerTraceabilityService {
  
  // Buscar historial completo de un cliente por cédula
  async getCustomerHistory(customerIdentification: string): Promise<CustomerPurchaseHistory[]> {
    try {
      const { data, error } = await supabase
        .from('v_customer_purchase_history')
        .select('*')
        .eq('customer_identification', customerIdentification)
        .order('purchase_date', { ascending: false })

      if (error) {
        console.error('Error fetching customer history:', error)
        throw new Error(`Error al obtener historial del cliente: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('CustomerTraceabilityService.getCustomerHistory error:', error)
      throw error
    }
  }

  // Obtener resumen ejecutivo de un cliente
  async getCustomerSummary(customerIdentification: string): Promise<CustomerSummary | null> {
    try {
      const { data, error } = await supabase
        .rpc('get_customer_summary', { 
          customer_id: customerIdentification 
        })

      if (error) {
        // Si la función RPC no existe, crear el resumen manualmente
        return await this.buildCustomerSummaryFromViews(customerIdentification)
      }

      return data?.[0] || null
    } catch (error) {
      console.error('Error getting customer summary:', error)
      return await this.buildCustomerSummaryFromViews(customerIdentification)
    }
  }

  // Construir resumen desde las vistas existentes (fallback)
  private async buildCustomerSummaryFromViews(customerIdentification: string): Promise<CustomerSummary | null> {
    try {
      const { data: salesData, error } = await supabase
        .from('sales_analytics')
        .select(`
          customer_name,
          customer_email,
          customer_phone,
          date,
          total_cents,
          payment_method,
          sales_analytics_items (
            product_name
          )
        `)
        .eq('customer_identification', customerIdentification)
        .order('date', { ascending: false })

      if (error || !salesData || salesData.length === 0) {
        return null
      }

      const totalSpent = salesData.reduce((sum, sale) => sum + (sale.total_cents / 100), 0)
      const totalPurchases = salesData.length
      const averageTicket = totalSpent / totalPurchases

      const firstPurchase = salesData[salesData.length - 1]?.date
      const lastPurchase = salesData[0]?.date
      
      const firstDate = new Date(firstPurchase)
      const lastDate = new Date(lastPurchase)
      const daysAsCustomer = Math.floor((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24))

      // Métodos de pago preferidos
      const paymentMethods = salesData
        .map(sale => sale.payment_method)
        .filter(Boolean)
        .reduce((acc: Record<string, number>, method) => {
          acc[method!] = (acc[method!] || 0) + 1
          return acc
        }, {})
      
      const preferredPaymentMethods = Object.entries(paymentMethods)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .map(([method]) => method)

      // Productos recientes
      const recentProducts = salesData
        .slice(0, 5)
        .flatMap(sale => sale.sales_analytics_items?.map(item => item.product_name) || [])
        .filter(Boolean)

      // Segmentación
      let customerSegment = 'Cliente Nuevo'
      if (totalPurchases >= 4) customerSegment = 'Cliente VIP'
      else if (totalPurchases >= 2) customerSegment = 'Cliente Recurrente'

      return {
        customer_identification: customerIdentification,
        customer_name: salesData[0]?.customer_name || null,
        customer_email: salesData[0]?.customer_email || null,
        customer_phone: salesData[0]?.customer_phone || null,
        total_purchases: totalPurchases,
        total_spent: totalSpent,
        average_ticket: averageTicket,
        first_purchase: firstPurchase,
        last_purchase: lastPurchase,
        days_as_customer: daysAsCustomer,
        preferred_payment_methods: preferredPaymentMethods,
        customer_segment: customerSegment,
        recent_products: recentProducts
      }

    } catch (error) {
      console.error('Error building customer summary:', error)
      return null
    }
  }

  // Obtener productos detallados comprados por un cliente
  async getCustomerProductHistory(customerIdentification: string): Promise<SalesAnalyticsItem[]> {
    try {
      const { data, error } = await supabase
        .from('sales_analytics')
        .select(`
          date,
          invoice_number,
          sales_analytics_items (
            product_name,
            quantity,
            unit_price_cents,
            total_cents
          )
        `)
        .eq('customer_identification', customerIdentification)
        .order('date', { ascending: false })

      if (error) {
        throw new Error(`Error al obtener productos del cliente: ${error.message}`)
      }

      const items: SalesAnalyticsItem[] = []
      
      data?.forEach(sale => {
        sale.sales_analytics_items?.forEach(item => {
          items.push({
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price_cents / 100,
            total_amount: item.total_cents / 100,
            purchase_date: sale.date,
            invoice_number: sale.invoice_number
          })
        })
      })

      return items
    } catch (error) {
      console.error('Error getting customer product history:', error)
      throw error
    }
  }

  // Buscar clientes por fragmento de cédula o nombre
  async searchCustomers(searchTerm: string): Promise<CustomerSearchResult[]> {
    try {
      const { data, error } = await supabase
        .from('sales_analytics')
        .select(`
          customer_identification,
          customer_name,
          date,
          total_cents
        `)
        .or(`customer_identification.ilike.%${searchTerm}%,customer_name.ilike.%${searchTerm}%`)
        .not('customer_identification', 'is', null)
        .order('date', { ascending: false })

      if (error) {
        throw new Error(`Error al buscar clientes: ${error.message}`)
      }

      // Agrupar por cliente
      const customers = data?.reduce((acc: Record<string, any>, sale) => {
        const id = sale.customer_identification!
        if (!acc[id]) {
          acc[id] = {
            customer_identification: id,
            customer_name: sale.customer_name,
            total_purchases: 0,
            total_spent: 0,
            last_purchase: sale.date
          }
        }
        acc[id].total_purchases++
        acc[id].total_spent += sale.total_cents / 100
        if (sale.date > acc[id].last_purchase) {
          acc[id].last_purchase = sale.date
        }
        return acc
      }, {})

      return Object.values(customers || {}).slice(0, 20) // Limitar a 20 resultados
    } catch (error) {
      console.error('Error searching customers:', error)
      throw error
    }
  }

  // Obtener estadísticas generales de clientes
  async getCustomerStats(): Promise<{
    total_customers: number
    total_sales: number
    average_ticket: number
    vip_customers: number
    new_customers_this_month: number
  }> {
    try {
      const { data, error } = await supabase
        .from('v_customer_analysis')
        .select('*')
        .limit(1)

      if (error) {
        console.error('Error getting customer stats:', error)
        // Fallback to basic stats
        return {
          total_customers: 0,
          total_sales: 0,
          average_ticket: 0,
          vip_customers: 0,
          new_customers_this_month: 0
        }
      }

      return data?.[0] || {
        total_customers: 0,
        total_sales: 0,
        average_ticket: 0,
        vip_customers: 0,
        new_customers_this_month: 0
      }
    } catch (error) {
      console.error('Error getting customer stats:', error)
      return {
        total_customers: 0,
        total_sales: 0,
        average_ticket: 0,
        vip_customers: 0,
        new_customers_this_month: 0
      }
    }
  }
}

const customerTraceabilityService = new CustomerTraceabilityService()
export { customerTraceabilityService }
export default customerTraceabilityService