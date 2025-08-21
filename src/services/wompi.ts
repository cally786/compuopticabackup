// Wompi Payment Service for Colombian Market
// Documentation: https://docs.wompi.co/en/docs/colombia/

import * as CryptoJS from 'crypto-js'

// Environment helper: prefer Vite env vars, validate required keys
const getEnvVar = (key: string, required: boolean = false): string => {
  try {
    // @ts-ignore - Vite injects import.meta.env
    const val = import.meta?.env?.[key]
    
    // Only log key names in development, never values for security
    if (import.meta.env?.DEV) {
      console.log(`ENV: ${key} = ${val ? '[PRESENT]' : '[MISSING]'}`)
    }
    
    if (val) return String(val)
  } catch (e) {
    console.error(`Error reading env var ${key}:`, e)
  }
  
  // No fallbacks for production keys - must be explicitly configured
  if (required) {
    throw new Error(`Required environment variable ${key} is not configured`)
  }
  
  const defaults: Record<string, string> = {
    VITE_WOMPI_ENVIRONMENT: 'sandbox'
  }
  
  const defaultVal = defaults[key] || ''
  if (import.meta.env?.DEV && defaultVal) {
    console.log(`Using default for ${key}: ${defaultVal}`)
  }
  
  return defaultVal
}

// Get and validate environment variables
const environment = getEnvVar('VITE_WOMPI_ENVIRONMENT') as 'sandbox' | 'production'
const publicKey = getEnvVar('VITE_WOMPI_PUBLIC_KEY', true)
const privateKey = getEnvVar('VITE_WOMPI_PRIVATE_KEY', true)
const integrityKey = getEnvVar('VITE_WOMPI_INTEGRITY_KEY', true)
const eventsKey = getEnvVar('VITE_WOMPI_EVENTS_KEY', true)

// Validate keys match environment
if (environment === 'production') {
  if (!publicKey.startsWith('pub_prod_') || !privateKey.startsWith('prv_prod_')) {
    throw new Error('Production environment requires production keys (pub_prod_*, prv_prod_*)')
  }
} else {
  if (publicKey.startsWith('pub_prod_') || privateKey.startsWith('prv_prod_')) {
    console.warn('⚠️ Using production keys in sandbox environment!')
  }
}

// Wompi Configuration
export const WOMPI_CONFIG = {
  // Environment URLs
  WIDGET_URL: 'https://checkout.wompi.co/widget.js',
  API_BASE_URL: 'https://production.wompi.co/v1',
  SANDBOX_API_URL: 'https://sandbox.wompi.co/v1',
  
  // Authentication Keys - Loaded securely from environment variables
  PUBLIC_KEY: publicKey,
  PRIVATE_KEY: privateKey,
  INTEGRITY_KEY: integrityKey,
  EVENTS_KEY: eventsKey,
  
  // Payment Configuration
  CURRENCY: 'COP' as const,
  ENVIRONMENT: environment,
  
  // Transaction settings
  EXPIRATION_TIME: 7200, // 2 hours in seconds
  
  // Fees and taxes
  BASE_FEE_PERCENTAGE: 0.0329, // 3.29%
  BASE_FEE_FIXED: 80000, // $800 COP in centavos
  TAX_RATE: 0.19 // 19% IVA
} as const

// TypeScript Interfaces
export interface WompiTransaction {
  id: string
  reference: string
  amount_in_cents: number
  currency: 'COP'
  customer_email?: string
  payment_method_type?: string
  status: WompiTransactionStatus
  created_at: string
  updated_at: string
  shipping_address?: WompiAddress
  customer_data?: WompiCustomer
}

export interface WompiCustomer {
  full_name: string
  phone_number: string
  legal_id: string
  legal_id_type: 'CC' | 'CE' | 'NIT' | 'PP'
}

export interface WompiAddress {
  address_line_1: string
  address_line_2?: string
  country: 'CO'
  region: string
  city: string
  postal_code?: string
}

export interface WompiPaymentSource {
  type: 'CARD' | 'NEQUI' | 'PSE' | 'BANCOLOMBIA_TRANSFER'
  token?: string
  customer_email: string
  acceptance_token: string
}

export interface WompiWidgetConfig {
  currency: 'COP'
  amountInCents: number
  reference: string
  publicKey: string
  signature: string
  redirectUrl?: string
  customerEmail?: string
  customerData?: WompiCustomer
  shippingAddress?: WompiAddress
  taxInCents?: number
  tipInCents?: number
}

export type WompiTransactionStatus = 
  | 'APPROVED' 
  | 'DECLINED' 
  | 'VOIDED' 
  | 'ERROR'
  | 'PENDING'

export interface WompiPaymentResponse {
  data: {
    id: string
    status: WompiTransactionStatus
    reference: string
    amount_in_cents: number
    currency: 'COP'
    payment_method_type: string
    redirect_url?: string
  }
}

// Utility Functions
export class WompiService {
  
  /**
   * Generate a unique payment reference
   * Format: COMP-YYYYMMDD-HHMMSS-RANDOM
   */
  static generateReference(): string {
    const now = new Date()
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '')
    const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '')
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase()
    
    return `COMP-${dateStr}-${timeStr}-${randomStr}`
  }

  /**
   * Convert Colombian pesos to centavos (cents)
   * @param pesos Amount in pesos (e.g., 95000)
   * @returns Amount in centavos (e.g., 9500000)
   */
  static pesosTocentavos(pesos: number): number {
    return Math.round(pesos * 100)
  }

  /**
   * Convert centavos to pesos
   * @param centavos Amount in centavos
   * @returns Amount in pesos
   */
  static centavosToPesos(centavos: number): number {
    return centavos / 100
  }

  /**
   * Generate integrity signature for Wompi widget
   * Formula: SHA256(reference + amount_in_cents + currency + integrity_key)
   * @param reference Payment reference
   * @param amountInCents Amount in centavos (will be converted to string)
   * @param integrityKey Secret key for signature
   */
  static generateIntegritySignature(
    reference: string, 
    amountInCents: number, 
    integrityKey: string
  ): string {
    // Convert amount to string as required by Wompi
    const amountString = amountInCents.toString()
    const concatenated = `${reference}${amountString}${WOMPI_CONFIG.CURRENCY}${integrityKey}`
    
    console.log('Signature calculation:')
    console.log('  reference:', reference)
    console.log('  amountInCents:', amountString)
    console.log('  currency:', WOMPI_CONFIG.CURRENCY)
    console.log('  integrityKey:', integrityKey)
    console.log('  concatenated:', concatenated)
    
    const signature = CryptoJS.SHA256(concatenated).toString()
    console.log('  final signature:', signature)
    
    return signature
  }

  /**
   * Validate if an amount is within acceptable limits for Colombian payments
   * Min: $1,000 COP (100,000 centavos)
   * Max: $20,000,000 COP (2,000,000,000 centavos)
   */
  static validatePaymentAmount(amountInCents: number): boolean {
    const MIN_AMOUNT = 100000 // $1,000 COP
    const MAX_AMOUNT = 2000000000 // $20,000,000 COP
    
    return amountInCents >= MIN_AMOUNT && amountInCents <= MAX_AMOUNT
  }

  /**
   * Calculate Wompi fees for a transaction
   * @param amountInCents Transaction amount in centavos
   * @returns Fee structure with breakdown
   */
  static calculateFees(amountInCents: number) {
    const percentageFee = Math.round(amountInCents * WOMPI_CONFIG.BASE_FEE_PERCENTAGE)
    const fixedFee = WOMPI_CONFIG.BASE_FEE_FIXED
    const subtotalFee = percentageFee + fixedFee
    const taxOnFee = Math.round(subtotalFee * WOMPI_CONFIG.TAX_RATE)
    const totalFee = subtotalFee + taxOnFee
    
    return {
      percentageFee,
      fixedFee,
      subtotalFee,
      taxOnFee,
      totalFee,
      amountAfterFees: amountInCents - totalFee
    }
  }

  /**
   * Format Colombian phone number for Wompi
   * @param phone Phone number string
   * @returns Formatted phone number (10 digits only)
   */
  static formatColombianPhone(phone: string): string {
    // Remove any non-numeric characters
    const cleanPhone = phone.replace(/\D/g, '')
    
    // If it starts with 57, remove country code
    if (cleanPhone.startsWith('57') && cleanPhone.length === 12) {
      return cleanPhone.substring(2) // Remove '57' prefix
    }
    
    // If it's already 10 digits, return as is
    if (cleanPhone.length === 10) {
      return cleanPhone
    }
    
    return phone // Return original if can't format
  }

  /**
   * Validate Colombian legal ID (Cédula de Ciudadanía)
   * @param legalId Colombian ID number
   * @returns Boolean indicating if valid
   */
  static validateColombianId(legalId: string): boolean {
    const cleanId = legalId.replace(/\D/g, '')
    return cleanId.length >= 6 && cleanId.length <= 12 && !isNaN(Number(cleanId))
  }

  /**
   * Get payment method display names in Spanish
   */
  static getPaymentMethodName(type: string): string {
    const methods: Record<string, string> = {
      'CARD': 'Tarjeta de Crédito/Débito',
      'NEQUI': 'Nequi',
      'PSE': 'PSE - Pagos Seguros en Línea',
      'BANCOLOMBIA_TRANSFER': 'Transferencia Bancolombia',
      'BANCOLOMBIA_COLLECT': 'Corresponsal Bancolombia'
    }
    
    return methods[type] || type
  }

  /**
   * Format currency amount for display
   * @param amountInCents Amount in centavos
   * @returns Formatted string (e.g., "$95.000")
   */
  static formatCurrency(amountInCents: number): string {
    const pesos = this.centavosToPesos(amountInCents)
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(pesos)
  }

  /**
   * Create widget configuration object
   * @param params Payment parameters
   * @returns Complete widget configuration
   */
  static createWidgetConfig(params: {
    amountInCents: number
    customerEmail?: string
    customerData?: WompiCustomer
    shippingAddress?: WompiAddress
  }): WompiWidgetConfig {
    const reference = this.generateReference()
    const signature = this.generateIntegritySignature(
      reference, 
      params.amountInCents,
      WOMPI_CONFIG.INTEGRITY_KEY
    )

    return {
      currency: WOMPI_CONFIG.CURRENCY,
      amountInCents: params.amountInCents,
      reference,
      publicKey: WOMPI_CONFIG.PUBLIC_KEY,
      signature,
      customerEmail: params.customerEmail,
      customerData: params.customerData,
      shippingAddress: params.shippingAddress
    }
  }

  /**
   * Check if running in sandbox environment
   */
  static isSandbox(): boolean {
    return WOMPI_CONFIG.ENVIRONMENT === 'sandbox' || 
           WOMPI_CONFIG.PUBLIC_KEY.includes('test') ||
           !WOMPI_CONFIG.PUBLIC_KEY.startsWith('pub_prod_')
  }

  /**
   * Get appropriate API URL based on environment
   */
  static getApiUrl(): string {
    return this.isSandbox() ? WOMPI_CONFIG.SANDBOX_API_URL : WOMPI_CONFIG.API_BASE_URL
  }

  /**
   * Validate that we're running in a secure environment for production payments
   */
  static validateSecureEnvironment(): void {
    // Check if in production mode
    if (!this.isSandbox()) {
      // Validate HTTPS in production
      if (typeof window !== 'undefined' && window.location.protocol !== 'https:') {
        throw new Error('HTTPS is required for production payments')
      }
      
      // Validate production keys are properly configured
      if (!WOMPI_CONFIG.PUBLIC_KEY.startsWith('pub_prod_')) {
        throw new Error('Production environment requires production public key')
      }
      
      if (!WOMPI_CONFIG.PRIVATE_KEY.startsWith('prv_prod_')) {
        throw new Error('Production environment requires production private key')
      }
      
      if (!WOMPI_CONFIG.INTEGRITY_KEY.startsWith('prod_integrity_')) {
        throw new Error('Production environment requires production integrity key')
      }
      
      if (!WOMPI_CONFIG.EVENTS_KEY.startsWith('prod_events_')) {
        throw new Error('Production environment requires production events key')
      }
    }
  }

  /**
   * Validate transaction data before processing
   * @param transactionData Transaction data to validate
   */
  static validateTransactionData(transactionData: {
    amountInCents: number
    customerEmail?: string
    reference: string
  }): void {
    // Validate amount
    if (!this.validatePaymentAmount(transactionData.amountInCents)) {
      throw new Error('Invalid payment amount')
    }
    
    // Validate reference format
    if (!transactionData.reference || transactionData.reference.length < 6) {
      throw new Error('Invalid payment reference')
    }
    
    // Validate email format if provided
    if (transactionData.customerEmail && !this.validateEmail(transactionData.customerEmail)) {
      throw new Error('Invalid customer email format')
    }
  }

  /**
   * Validate email format
   * @param email Email to validate
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * Sanitize and validate user input for SQL injection and XSS prevention
   * @param input User input to sanitize
   */
  static sanitizeInput(input: string): string {
    return input
      .trim()
      .replace(/[<>\"'%;()&+]/g, '') // Remove potentially dangerous characters
      .substring(0, 255) // Limit length
  }

  /**
   * Rate limiting check (basic implementation)
   * In production, this should be implemented with Redis or similar
   */
  static checkRateLimit(identifier: string): boolean {
    const rateLimitKey = `wompi_rate_limit_${identifier}`
    const now = Date.now()
    const windowMs = 60000 // 1 minute window
    const maxRequests = 10 // Max requests per window
    
    try {
      const stored = localStorage.getItem(rateLimitKey)
      if (!stored) {
        localStorage.setItem(rateLimitKey, JSON.stringify({ count: 1, windowStart: now }))
        return true
      }
      
      const data = JSON.parse(stored)
      
      // Reset window if expired
      if (now - data.windowStart > windowMs) {
        localStorage.setItem(rateLimitKey, JSON.stringify({ count: 1, windowStart: now }))
        return true
      }
      
      // Check if limit exceeded
      if (data.count >= maxRequests) {
        console.warn('Rate limit exceeded for:', identifier)
        return false
      }
      
      // Increment counter
      data.count++
      localStorage.setItem(rateLimitKey, JSON.stringify(data))
      return true
      
    } catch (error) {
      console.error('Rate limit check error:', error)
      return true // Allow on error to not block legitimate users
    }
  }

  /**
   * Log security events (for monitoring suspicious activity)
   * @param event Security event to log
   * @param data Additional data to log
   */
  static logSecurityEvent(event: string, data?: any): void {
    const securityLog = {
      timestamp: new Date().toISOString(),
      event,
      data: data ? JSON.stringify(data) : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      url: typeof window !== 'undefined' ? window.location.href : 'unknown'
    }
    
    // In development, log to console
    if (this.isSandbox()) {
      console.warn('🔒 Security Event:', securityLog)
    }
    
    // In production, this should send to a security monitoring service
    // Example: send to your logging service, Sentry, etc.
  }
}

// Export default configuration
export default WompiService
