// ================================================================
// UNIFIED PRODUCT CARD - Tarjeta unificada para familias de productos
// ================================================================

import React from 'react'
import { Link } from 'react-router-dom'
import { type CatalogFamily } from '../../services/familyService'
import { formatPrice } from '../../utils/formatters'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'

// ===== INTERFACES =====
interface UnifiedProductCardProps {
  family: CatalogFamily
  className?: string
  showQuickActions?: boolean
  priority?: 'high' | 'normal'
}

interface ColorIndicatorProps {
  colors: string[]
  maxVisible?: number
}

// ===== COLOR MAPPINGS FOR INDICATORS =====
const COLOR_MAPPINGS: Record<string, string> = {
  'negro': 'bg-gray-900',
  'black': 'bg-gray-900',
  'blanco': 'bg-white border-gray-300',
  'white': 'bg-white border-gray-300',
  'azul': 'bg-blue-600',
  'blue': 'bg-blue-600',
  'rojo': 'bg-red-600',
  'red': 'bg-red-600',
  'verde': 'bg-green-600',
  'green': 'bg-green-600',
  'amarillo': 'bg-yellow-500',
  'yellow': 'bg-yellow-500',
  'rosa': 'bg-pink-500',
  'pink': 'bg-pink-500',
  'morado': 'bg-purple-600',
  'purple': 'bg-purple-600',
  'gris': 'bg-gray-500',
  'gray': 'bg-gray-500',
  'grey': 'bg-gray-500',
  'marron': 'bg-amber-800',
  'brown': 'bg-amber-800',
  'dorado': 'bg-yellow-400',
  'gold': 'bg-yellow-400',
  'plateado': 'bg-slate-400',
  'silver': 'bg-slate-400'
}

// ===== COLOR INDICATORS COMPONENT =====
function ColorIndicators({ colors, maxVisible = 4 }: ColorIndicatorProps) {
  const visibleColors = colors.slice(0, maxVisible)
  const remainingCount = colors.length - maxVisible

  if (colors.length === 0) return null

  return (
    <div className="flex items-center space-x-1">
      <span className="text-xs text-gray-500 mr-2">Colores:</span>
      <div className="flex space-x-1">
        {visibleColors.map((color, index) => {
          const colorClass = COLOR_MAPPINGS[color.toLowerCase().trim()] || 'bg-gray-400'
          return (
            <div
              key={`${color}-${index}`}
              className={`
                w-3 h-3 rounded-full border
                ${colorClass}
                ${colorClass.includes('border-') ? '' : 'border-gray-200'}
              `}
              title={color}
            />
          )
        })}
        {remainingCount > 0 && (
          <div className="w-3 h-3 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center">
            <span className="text-xs text-gray-600 font-medium">+</span>
          </div>
        )}
      </div>
      {remainingCount > 0 && (
        <span className="text-xs text-gray-500">+{remainingCount}</span>
      )}
    </div>
  )
}

// ===== MAIN COMPONENT =====
export function UnifiedProductCard({ 
  family, 
  className = '', 
  showQuickActions = true,
  priority = 'normal' 
}: UnifiedProductCardProps) {
  
  const displayName = family.display_name || family.family_name
  const hasMultipleVariants = family.variant_count > 1
  const isInStock = family.total_stock > 0
  const priceDisplay = family.price_display || 'Consultar precio'

  return (
    <div className={`
      group bg-white rounded-lg border border-gray-200 overflow-hidden
      hover:shadow-lg hover:border-gray-300 transition-all duration-300
      ${className}
    `}>
      
      {/* ===== IMAGE SECTION ===== */}
      <div className="relative aspect-square bg-gray-50 overflow-hidden">
        <Link to={`/producto/${family.slug}`} className="block h-full">
          {family.catalog_image_url ? (
            <img
              src={family.catalog_image_url}
              alt={displayName}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading={priority === 'high' ? 'eager' : 'lazy'}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <div className="text-center text-gray-400">
                <svg className="w-12 h-12 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                <span className="text-sm">Sin imagen</span>
              </div>
            </div>
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col space-y-1">
          {family.is_featured && (
            <Badge variant="primary" size="sm">Destacado</Badge>
          )}
          {!isInStock && (
            <Badge variant="secondary" size="sm">Sin stock</Badge>
          )}
          {hasMultipleVariants && (
            <Badge variant="outline" size="sm">{family.variant_count} variantes</Badge>
          )}
        </div>

        {/* Quick Actions */}
        {showQuickActions && (
          <div className="absolute top-2 right-2 flex flex-col space-y-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <Button
              variant="outline"
              size="sm"
              className="w-8 h-8 p-0 bg-white/90 hover:bg-white"
              title="Agregar a favoritos"
            >
              ♡
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-8 h-8 p-0 bg-white/90 hover:bg-white"
              title="Vista rápida"
            >
              👁
            </Button>
          </div>
        )}
      </div>

      {/* ===== CONTENT SECTION ===== */}
      <div className="p-4 space-y-3">
        
        {/* Brand and Category */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="font-medium">{family.brand_name}</span>
          <span>{family.category_name}</span>
        </div>

        {/* Product Name */}
        <div>
          <Link 
            to={`/producto/${family.slug}`}
            className="block"
          >
            <h3 className="font-medium text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors duration-200">
              {displayName}
            </h3>
          </Link>
        </div>

        {/* Color Indicators */}
        {family.available_colors.length > 0 && (
          <ColorIndicators colors={family.available_colors} />
        )}

        {/* Price and Stock */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-gray-900">
              {priceDisplay}
            </span>
          </div>
          
          <div className="text-right">
            {isInStock ? (
              <div className="text-xs text-green-600 font-medium">
                ✓ En stock
                {family.total_stock > 0 && (
                  <div className="text-gray-500">
                    {family.total_stock} disponibles
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-red-600 font-medium">
                Sin stock
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <Link to={`/producto/${family.slug}`} className="block w-full">
            <Button className="w-full" size="sm">
              {hasMultipleVariants ? 'Ver opciones' : 'Ver producto'}
            </Button>
          </Link>
          
          {showQuickActions && (
            <div className="flex space-x-2">
              <Button variant="outline" size="sm" className="flex-1">
                Comparar
              </Button>
              <Button variant="outline" size="sm" className="flex-1">
                Compartir
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ===== SKELETON LOADER =====
export function UnifiedProductCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-white rounded-lg border border-gray-200 overflow-hidden animate-pulse ${className}`}>
      {/* Image skeleton */}
      <div className="aspect-square bg-gray-200" />
      
      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <div className="h-3 bg-gray-200 rounded w-16" />
          <div className="h-3 bg-gray-200 rounded w-20" />
        </div>
        <div className="h-4 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-3/4" />
        <div className="flex justify-between items-center">
          <div className="h-5 bg-gray-200 rounded w-20" />
          <div className="h-3 bg-gray-200 rounded w-16" />
        </div>
        <div className="h-8 bg-gray-200 rounded w-full" />
      </div>
    </div>
  )
}

// ===== GRID WRAPPER =====
export function UnifiedProductGrid({ 
  children, 
  className = '' 
}: { 
  children: React.ReactNode
  className?: string 
}) {
  return (
    <div className={`
      grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5
      gap-4 sm:gap-6
      ${className}
    `}>
      {children}
    </div>
  )
}

export default UnifiedProductCard