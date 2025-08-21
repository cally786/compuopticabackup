import React, { useState } from 'react'
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline'
import type { ProductWithRelations } from '../../services'

interface ProductSpecificationsProps {
  product: ProductWithRelations
  className?: string
}

interface SpecificationGroup {
  title: string
  items: { label: string; value: string | number }[]
}

export const ProductSpecifications: React.FC<ProductSpecificationsProps> = ({
  product,
  className = ''
}) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['general']))

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev)
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId)
      } else {
        newSet.add(sectionId)
      }
      return newSet
    })
  }

  // Parse specifications from JSON
  const specs = product.specifications as any || {}
  const dimensions = product.dimensions as any || {}

  // Format currency
  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  // Build specification groups
  const specificationGroups: SpecificationGroup[] = [
    {
      title: 'Información General',
      items: [
        { label: 'Marca', value: typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca' },
        { label: 'Categoría', value: typeof product.category === 'string' ? product.category : product.category?.name || 'Sin categoría' },
        { label: 'SKU', value: product.sku },
        { label: 'Precio', value: formatPrice(product.sale_price_cents || product.price_cents) },
        ...(product.sale_price_cents ? [{ label: 'Precio Original', value: formatPrice(product.price_cents) }] : []),
        ...(specs.genero ? [{ label: 'Género', value: specs.genero }] : []),
        ...(specs.material ? [{ label: 'Material', value: specs.material }] : [])
      ]
    },
    {
      title: 'Diseño y Forma',
      items: [
        ...(specs.forma ? [{ label: 'Forma del Marco', value: specs.forma }] : []),
        ...(specs.tipo_armazon ? [{ label: 'Tipo de Armazón', value: specs.tipo_armazon }] : []),
        ...(specs.color_marco ? [{ label: 'Color del Marco', value: specs.color_marco }] : []),
        ...(specs.color_lente ? [{ label: 'Color del Lente', value: specs.color_lente }] : []),
        ...(specs.estilo ? [{ label: 'Estilo', value: specs.estilo }] : [])
      ]
    },
    {
      title: 'Dimensiones',
      items: [
        ...(dimensions.ancho_lente ? [{ label: 'Ancho del Lente', value: `${dimensions.ancho_lente}mm` }] : []),
        ...(dimensions.alto_lente ? [{ label: 'Alto del Lente', value: `${dimensions.alto_lente}mm` }] : []),
        ...(dimensions.puente ? [{ label: 'Puente', value: `${dimensions.puente}mm` }] : []),
        ...(dimensions.varilla ? [{ label: 'Longitud de Varilla', value: `${dimensions.varilla}mm` }] : []),
        ...(dimensions.ancho_total ? [{ label: 'Ancho Total', value: `${dimensions.ancho_total}mm` }] : []),
        ...(product.weight_grams ? [{ label: 'Peso', value: `${product.weight_grams}g` }] : [])
      ]
    },
    {
      title: 'Características Técnicas',
      items: [
        ...(specs.tipo_lente ? [{ label: 'Tipo de Lente', value: specs.tipo_lente }] : []),
        ...(specs.proteccion_uv ? [{ label: 'Protección UV', value: specs.proteccion_uv }] : []),
        ...(specs.polarizado ? [{ label: 'Polarizado', value: specs.polarizado ? 'Sí' : 'No' }] : []),
        ...(specs.graduable ? [{ label: 'Graduable', value: specs.graduable ? 'Sí' : 'No' }] : []),
        ...(specs.origen ? [{ label: 'País de Origen', value: specs.origen }] : [])
      ]
    }
  ]

  // Filter out empty groups
  const filteredGroups = specificationGroups.filter(group => group.items.length > 0)

  if (filteredGroups.length === 0) {
    return (
      <div className={`text-center py-8 text-gray-500 ${className}`}>
        <p>No hay especificaciones disponibles para este producto.</p>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {filteredGroups.map((group, groupIndex) => {
        const sectionId = group.title.toLowerCase().replace(/\s+/g, '-')
        const isExpanded = expandedSections.has(sectionId)

        return (
          <div key={sectionId} className="border border-gray-200 rounded-lg">
            <button
              onClick={() => toggleSection(sectionId)}
              className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 transition-colors rounded-t-lg"
            >
              <h3 className="font-medium text-gray-900">{group.title}</h3>
              {isExpanded ? (
                <ChevronUpIcon className="w-5 h-5 text-gray-500" />
              ) : (
                <ChevronDownIcon className="w-5 h-5 text-gray-500" />
              )}
            </button>

            {isExpanded && (
              <div className="px-4 py-3 bg-white">
                <dl className="grid grid-cols-1 gap-3">
                  {group.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="flex justify-between py-2 border-b border-gray-100 last:border-b-0">
                      <dt className="text-sm font-medium text-gray-600">{item.label}:</dt>
                      <dd className="text-sm text-gray-900 text-right capitalize">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )
      })}

      {/* Additional product info */}
      {product.description && (
        <div className="border border-gray-200 rounded-lg">
          <button
            onClick={() => toggleSection('description')}
            className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 transition-colors rounded-t-lg"
          >
            <h3 className="font-medium text-gray-900">Descripción</h3>
            {expandedSections.has('description') ? (
              <ChevronUpIcon className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDownIcon className="w-5 h-5 text-gray-500" />
            )}
          </button>

          {expandedSections.has('description') && (
            <div className="px-4 py-3 bg-white">
              <p className="text-sm text-gray-700 leading-relaxed">
                {product.description}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Stock and availability info */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('availability')}
          className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 transition-colors rounded-t-lg"
        >
          <h3 className="font-medium text-gray-900">Disponibilidad</h3>
          {expandedSections.has('availability') ? (
            <ChevronUpIcon className="w-5 h-5 text-gray-500" />
          ) : (
            <ChevronDownIcon className="w-5 h-5 text-gray-500" />
          )}
        </button>

        {expandedSections.has('availability') && (
          <div className="px-4 py-3 bg-white">
            <dl className="grid grid-cols-1 gap-3">
              <div className="flex justify-between py-2 border-b border-gray-100">
                <dt className="text-sm font-medium text-gray-600">Estado:</dt>
                <dd className="text-sm text-right">
                  {product.is_active ? (
                    <span className="text-green-600 font-medium">Activo</span>
                  ) : (
                    <span className="text-red-600 font-medium">Inactivo</span>
                  )}
                </dd>
              </div>

              {product.track_inventory && product.stock_quantity !== null && (
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <dt className="text-sm font-medium text-gray-600">Stock:</dt>
                  <dd className="text-sm text-right">
                    <span className={`font-medium ${
                      product.stock_quantity > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {product.stock_quantity > 0 
                        ? `${product.stock_quantity} disponibles`
                        : 'Agotado'
                      }
                    </span>
                  </dd>
                </div>
              )}

              {product.is_featured && (
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <dt className="text-sm font-medium text-gray-600">Destacado:</dt>
                  <dd className="text-sm text-right">
                    <span className="text-blue-600 font-medium">Sí</span>
                  </dd>
                </div>
              )}

              {product.is_new && (
                <div className="flex justify-between py-2">
                  <dt className="text-sm font-medium text-gray-600">Producto nuevo:</dt>
                  <dd className="text-sm text-right">
                    <span className="text-blue-600 font-medium">Sí</span>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
    </div>
  )
}