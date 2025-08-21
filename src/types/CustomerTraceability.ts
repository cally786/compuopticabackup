// Types for Customer Traceability System
export interface CustomerPurchaseHistory {
  customer_identification: string
  customer_name: string | null
  customer_email: string | null
  customer_phone: string | null
  purchase_date: string
  sync_timestamp: string
  invoice_number: string
  total_amount: number
  payment_method: string | null
  items_purchased: number
  products_list: string
  quantities_list: string
  total_purchases_by_customer: number
  total_spent_by_customer: number
  customer_first_purchase: string
  customer_last_purchase: string
  customer_segment: 'Cliente Nuevo' | 'Cliente Recurrente' | 'Cliente VIP'
}

export interface CustomerSummary {
  customer_identification: string
  customer_name: string | null
  customer_email: string | null
  customer_phone: string | null
  total_purchases: number
  total_spent: number
  average_ticket: number
  first_purchase: string
  last_purchase: string
  days_as_customer: number
  preferred_payment_methods: string[]
  customer_segment: string
  recent_products: string[]
}

export interface SalesAnalyticsItem {
  product_name: string
  quantity: number
  unit_price: number
  total_amount: number
  purchase_date: string
  invoice_number: string
}

export interface CustomerSearchResult {
  customer_identification: string
  customer_name: string | null
  total_purchases: number
  total_spent: number
  last_purchase: string
}