// ================================================================
// PRODUCT DISPLAY UTILITIES - Generación de nombres dinámicos
// ================================================================

import type { ProductRow, VariantAttributes } from '../types/database-products'
import type { MaterialComposition } from '../types/database-products-materials'
import { getColorByValue } from '../constants/eyewearVariants'
import { getMaterialDisplayText } from '../types/database-products-materials'

export interface ProductDisplayOptions {
  showColor?: boolean
  showSize?: boolean
  showMaterial?: boolean
  showStyle?: boolean
  separator?: string
}

/**
 * ✅ Genera el nombre de display dinámico para productos con variantes
 * Ejemplo: "Ray-Ban Aviador" + color "negro" = "Ray-Ban Aviador Negro"
 */
export function generateProductDisplayName(
  product: ProductRow, 
  options: ProductDisplayOptions = {}
): string {
  const {
    showColor = true,
    showSize = false,
    showMaterial = false,
    showStyle = false,
    separator = ' '
  } = options

  const baseName = product.commercial_name || product.name
  const attributes = product.variant_attributes as VariantAttributes || {}
  
  const nameParts: string[] = [baseName]

  // ✅ Agregar color si existe y está habilitado
  if (showColor && attributes.color) {
    const colorConfig = getColorByValue(attributes.color)
    const colorLabel = colorConfig?.label || attributes.color
    nameParts.push(colorLabel)
  }

  // ✅ Agregar talla si existe y está habilitado
  if (showSize && attributes.size) {
    nameParts.push(attributes.size)
  }

  // ✅ Agregar material si existe y está habilitado
  if (showMaterial && attributes.material) {
    nameParts.push(attributes.material)
  }

  // ✅ Agregar estilo si existe y está habilitado
  if (showStyle && attributes.style) {
    nameParts.push(attributes.style)
  }

  return nameParts.join(separator)
}

/**
 * ✅ Genera nombre corto para carrito (solo nombre + color)
 */
export function generateCartDisplayName(product: ProductRow): string {
  return generateProductDisplayName(product, {
    showColor: true,
    showSize: false,
    showMaterial: false,
    showStyle: false
  })
}

/**
 * ✅ Genera nombre completo para detalles del producto
 */
export function generateFullDisplayName(product: ProductRow): string {
  return generateProductDisplayName(product, {
    showColor: true,
    showSize: true,
    showMaterial: true,
    showStyle: true,
    separator: ' • '
  })
}

/**
 * ✅ Genera descripción de variante para mostrar al usuario
 */
export function generateVariantDescription(product: ProductRow): string {
  const attributes = product.variant_attributes as (VariantAttributes & {
    material_composition?: MaterialComposition
  }) || {}
  const parts: string[] = []

  if (attributes.color) {
    const colorConfig = getColorByValue(attributes.color)
    parts.push(`Color: ${colorConfig?.label || attributes.color}`)
  }

  if (attributes.size) {
    parts.push(`Talla: ${attributes.size}`)
  }

  // Handle both new and legacy material formats
  if (attributes.material_composition) {
    parts.push(`Material: ${getMaterialDisplayText(attributes.material_composition)}`)
  } else if (attributes.material) {
    parts.push(`Material: ${attributes.material}`)
  }

  if (attributes.style) {
    parts.push(`Estilo: ${attributes.style}`)
  }

  return parts.join(' • ')
}

/**
 * ✅ Obtiene el precio de display considerando ofertas
 */
export function getDisplayPrice(product: ProductRow): {
  price: number
  originalPrice?: number
  hasDiscount: boolean
  discountPercentage?: number
} {
  const regularPrice = product.price_cents / 100
  const salePrice = product.sale_price_cents ? product.sale_price_cents / 100 : null

  if (salePrice && salePrice < regularPrice) {
    const discountPercentage = Math.round(((regularPrice - salePrice) / regularPrice) * 100)
    
    return {
      price: salePrice,
      originalPrice: regularPrice,
      hasDiscount: true,
      discountPercentage
    }
  }

  return {
    price: regularPrice,
    hasDiscount: false
  }
}

/**
 * ✅ Formatea precio en pesos colombianos
 */
export function formatPrice(priceInCents: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(priceInCents / 100)
}

/**
 * ✅ Genera texto de disponibilidad
 */
export function getAvailabilityText(product: ProductRow): {
  text: string
  className: string
  isAvailable: boolean
} {
  if (!product.is_active) {
    return {
      text: 'No disponible',
      className: 'text-red-600',
      isAvailable: false
    }
  }

  if (product.stock_quantity === null) {
    return {
      text: 'Disponible',
      className: 'text-green-600',
      isAvailable: true
    }
  }

  if (product.stock_quantity <= 0) {
    return {
      text: 'Agotado',
      className: 'text-red-600',
      isAvailable: false
    }
  }

  if (product.stock_quantity <= 5) {
    return {
      text: `¡Solo ${product.stock_quantity} disponibles!`,
      className: 'text-orange-600',
      isAvailable: true
    }
  }

  return {
    text: 'Disponible',
    className: 'text-green-600',
    isAvailable: true
  }
}