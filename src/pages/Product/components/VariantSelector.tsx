// ================================================================
// VARIANT SELECTOR - Selector de variantes (color, tamaño, material, estilo)
// ================================================================

import React from 'react'
import type { ProductRow, VariantAttributes } from '../../../types/database-products'
import { getColorByValue } from '../../../constants/eyewearVariants'

// ===== INTERFACES =====
interface VariantSelectorProps {
  parentProduct: ProductRow | null
  variants: ProductRow[]
  selectedVariant: ProductRow | null
  onVariantSelect: (variant: ProductRow) => void
}

interface AttributeGroup {
  type: keyof VariantAttributes
  label: string
  values: { value: string; variants: ProductRow[] }[]
}

// ===== UTILITY FUNCTIONS =====
function getAttributeGroups(variants: ProductRow[]): AttributeGroup[] {
  const groups: AttributeGroup[] = []
  
  // Group by color
  const colorMap = new Map<string, ProductRow[]>()
  // Group by size
  const sizeMap = new Map<string, ProductRow[]>()
  // Group by material
  const materialMap = new Map<string, ProductRow[]>()
  // Group by style
  const styleMap = new Map<string, ProductRow[]>()

  variants.forEach(variant => {
    const attrs = variant.variant_attributes as VariantAttributes || {}
    
    if (attrs.color) {
      if (!colorMap.has(attrs.color)) colorMap.set(attrs.color, [])
      colorMap.get(attrs.color)!.push(variant)
    }
    
    if (attrs.size) {
      if (!sizeMap.has(attrs.size)) sizeMap.set(attrs.size, [])
      sizeMap.get(attrs.size)!.push(variant)
    }
    
    if (attrs.material) {
      if (!materialMap.has(attrs.material)) materialMap.set(attrs.material, [])
      materialMap.get(attrs.material)!.push(variant)
    }
    
    if (attrs.style) {
      if (!styleMap.has(attrs.style)) styleMap.set(attrs.style, [])
      styleMap.get(attrs.style)!.push(variant)
    }
  })

  if (colorMap.size > 0) {
    groups.push({
      type: 'color',
      label: 'Color',
      values: Array.from(colorMap.entries()).map(([value, variants]) => ({ value, variants }))
    })
  }

  if (sizeMap.size > 0) {
    groups.push({
      type: 'size',
      label: 'Talla',
      values: Array.from(sizeMap.entries()).map(([value, variants]) => ({ value, variants }))
    })
  }

  if (materialMap.size > 0) {
    groups.push({
      type: 'material',
      label: 'Material',
      values: Array.from(materialMap.entries()).map(([value, variants]) => ({ value, variants }))
    })
  }

  if (styleMap.size > 0) {
    groups.push({
      type: 'style',
      label: 'Estilo',
      values: Array.from(styleMap.entries()).map(([value, variants]) => ({ value, variants }))
    })
  }

  return groups
}

// ✅ Usar constantes centralizadas para colores
function getColorClass(color: string): string {
  const colorConfig = getColorByValue(color)
  return colorConfig?.cssClass || 'bg-gray-400'
}

// ===== MAIN COMPONENT =====
export function VariantSelector({
  parentProduct,
  variants,
  selectedVariant,
  onVariantSelect
}: VariantSelectorProps) {
  
  if (!parentProduct || variants.length === 0) {
    return null
  }

  const attributeGroups = getAttributeGroups(variants)

  if (attributeGroups.length === 0) {
    return null
  }

  const selectedAttrs = selectedVariant?.variant_attributes as VariantAttributes || {}

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Opciones Disponibles
        </h3>
        
        {attributeGroups.map((group) => (
          <div key={group.type} className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              {group.label}
            </h4>
            
            <div className="flex flex-wrap gap-2">
              {group.values.map(({ value, variants: variantOptions }) => {
                const isSelected = selectedAttrs[group.type] === value
                const isAvailable = variantOptions.some(v => 
                  v.is_active && (v.stock_quantity === null || v.stock_quantity > 0)
                )
                
                return (
                  <button
                    key={value}
                    onClick={() => {
                      // Select the first available variant with this attribute
                      const availableVariant = variantOptions.find(v => 
                        v.is_active && (v.stock_quantity === null || v.stock_quantity > 0)
                      )
                      if (availableVariant) {
                        onVariantSelect(availableVariant)
                      }
                    }}
                    disabled={!isAvailable}
                    className={`
                      px-3 py-2 text-sm font-medium rounded-md border transition-all
                      ${isSelected 
                        ? 'border-blue-500 bg-blue-50 text-blue-700' 
                        : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                      }
                      ${!isAvailable 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'hover:shadow-sm'
                      }
                    `}
                  >
                    {group.type === 'color' && (
                      <div className="flex items-center space-x-2">
                        <div 
                          className={`w-4 h-4 rounded-full ${getColorClass(value)} ring-1 ring-gray-300`}
                        />
                        <span>{getColorByValue(value)?.label || value}</span>
                      </div>
                    )}
                    {group.type !== 'color' && (
                      <span>{value}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Variant Info */}
      {selectedVariant && (
        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 mb-2">
            Variante Seleccionada
          </h4>
          <div className="space-y-1 text-sm text-gray-600">
            <p>
              <strong>SKU:</strong> {selectedVariant.sku}
            </p>
            <p>
              <strong>Precio:</strong> ${(selectedVariant.price_cents / 100).toLocaleString('es-CO')}
            </p>
            {selectedVariant.stock_quantity !== null && (
              <p>
                <strong>Stock:</strong> {selectedVariant.stock_quantity} unidades
              </p>
            )}
            {Object.entries(selectedAttrs).map(([key, value]) => (
              value && (
                <p key={key}>
                  <strong>{key.charAt(0).toUpperCase() + key.slice(1)}:</strong> {value}
                </p>
              )
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default VariantSelector