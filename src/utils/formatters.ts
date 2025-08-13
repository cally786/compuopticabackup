/**
 * Centralized formatting utilities for COMPUOPTICA
 * Eliminates code duplication and provides consistent formatting across the app
 */

// Price formatting for Colombian market
const priceFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
})

/**
 * Format price in cents to Colombian peso currency string
 * @param cents - Price in cents (centavos)
 * @returns Formatted price string (e.g., "$1.500")
 */
export const formatPrice = (cents: number): string => {
  return priceFormatter.format(cents / 100)
}

/**
 * Format price with optional currency symbol
 * @param cents - Price in cents
 * @param includeCurrency - Whether to include currency symbol
 * @returns Formatted price string
 */
export const formatPriceFlexible = (cents: number, includeCurrency: boolean = true): string => {
  if (includeCurrency) {
    return formatPrice(cents)
  }
  return (cents / 100).toLocaleString('es-CO')
}

/**
 * Calculate discount percentage between two prices
 * @param originalPrice - Original price in cents
 * @param salePrice - Sale price in cents
 * @returns Discount percentage as integer (0-100)
 */
export const calculateDiscountPercentage = (originalPrice: number, salePrice: number): number => {
  if (originalPrice <= 0 || salePrice >= originalPrice) return 0
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100)
}

/**
 * Format number with thousands separator for Colombian locale
 * @param value - Number to format
 * @returns Formatted number string
 */
export const formatNumber = (value: number): string => {
  return value.toLocaleString('es-CO')
}

/**
 * Format date for Colombian locale
 * @param date - Date to format
 * @param options - Intl.DateTimeFormatOptions
 * @returns Formatted date string
 */
export const formatDate = (
  date: Date | string, 
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString('es-CO', options)
}

/**
 * Format date and time for Colombian locale
 * @param date - Date to format
 * @returns Formatted date and time string
 */
export const formatDateTime = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

/**
 * Format file size in human readable format
 * @param bytes - Size in bytes
 * @returns Formatted size string (e.g., "1.5 MB")
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Format percentage value
 * @param value - Decimal value (0.15 for 15%)
 * @param decimals - Number of decimal places
 * @returns Formatted percentage string
 */
export const formatPercentage = (value: number, decimals: number = 1): string => {
  return (value * 100).toFixed(decimals) + '%'
}

/**
 * Truncate text to specified length with ellipsis
 * @param text - Text to truncate
 * @param maxLength - Maximum length
 * @returns Truncated text
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength - 3) + '...'
}

/**
 * Format phone number for Colombian format
 * @param phone - Phone number string
 * @returns Formatted phone number
 */
export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-digits
  const cleaned = phone.replace(/\D/g, '')
  
  // Colombian mobile format: +57 XXX XXX XXXX
  if (cleaned.length >= 10) {
    const countryCode = cleaned.startsWith('57') ? cleaned.slice(0, 2) : '57'
    const number = cleaned.startsWith('57') ? cleaned.slice(2) : cleaned
    
    if (number.length === 10) {
      return `+${countryCode} ${number.slice(0, 3)} ${number.slice(3, 6)} ${number.slice(6)}`
    }
  }
  
  return phone // Return original if can't format
}

/**
 * Format Colombian identification number (CC, CE, etc.)
 * @param idNumber - ID number string
 * @returns Formatted ID number with thousands separator
 */
export const formatIdNumber = (idNumber: string): string => {
  const cleaned = idNumber.replace(/\D/g, '')
  return parseInt(cleaned).toLocaleString('es-CO')
}