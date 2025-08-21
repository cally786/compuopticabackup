// ================================================================
// MATERIAL SELECTOR - Selector de múltiples materiales
// ================================================================

import React, { useState, useEffect } from 'react'
import { XMarkIcon, PlusIcon } from '@heroicons/react/24/outline'
import { EYEWEAR_MATERIALS } from '../../constants/eyewearVariants'
import type { MaterialComposition } from '../../types/database-products-materials'
import { 
  createMaterialComposition, 
  getMaterialDisplayText, 
  validateMaterialComposition 
} from '../../types/database-products-materials'

interface MaterialSelectorProps {
  value: MaterialComposition | null
  onChange: (composition: MaterialComposition) => void
  disabled?: boolean
  required?: boolean
  className?: string
}

export const MaterialSelector: React.FC<MaterialSelectorProps> = ({
  value,
  onChange,
  disabled = false,
  required = false,
  className = ''
}) => {
  const [primaryMaterial, setPrimaryMaterial] = useState(value?.primary_material || '')
  const [secondaryMaterials, setSecondaryMaterials] = useState<string[]>(
    value?.secondary_materials || []
  )
  const [description, setDescription] = useState(value?.description || '')
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Update parent when local state changes
  useEffect(() => {
    if (primaryMaterial) {
      const composition = createMaterialComposition(
        primaryMaterial,
        secondaryMaterials.length > 0 ? secondaryMaterials : undefined,
        description || undefined
      )
      onChange(composition)
    }
  }, [primaryMaterial, secondaryMaterials, description, onChange])

  const addSecondaryMaterial = () => {
    setSecondaryMaterials(prev => [...prev, ''])
  }

  const removeSecondaryMaterial = (index: number) => {
    setSecondaryMaterials(prev => prev.filter((_, i) => i !== index))
  }

  const updateSecondaryMaterial = (index: number, material: string) => {
    setSecondaryMaterials(prev => 
      prev.map((m, i) => i === index ? material : m)
    )
  }

  const availableSecondaryMaterials = EYEWEAR_MATERIALS.filter(
    material => material.value !== primaryMaterial && 
    !secondaryMaterials.includes(material.value)
  )

  const currentComposition = primaryMaterial ? 
    createMaterialComposition(primaryMaterial, secondaryMaterials, description) : null

  const validation = currentComposition ? validateMaterialComposition(currentComposition) : null

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Material Principal */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Material Principal {required && '*'}
        </label>
        <select
          value={primaryMaterial}
          onChange={(e) => setPrimaryMaterial(e.target.value)}
          disabled={disabled}
          required={required}
          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          <option value="">Seleccionar material principal...</option>
          {EYEWEAR_MATERIALS.map(material => (
            <option key={material.value} value={material.value} title={material.description}>
              {material.label}
            </option>
          ))}
        </select>
        {primaryMaterial && (
          <p className="text-xs text-gray-500 mt-1">
            {EYEWEAR_MATERIALS.find(m => m.value === primaryMaterial)?.description}
          </p>
        )}
      </div>

      {/* Materiales Secundarios */}
      {primaryMaterial && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Materiales Adicionales
            </label>
            <button
              type="button"
              onClick={addSecondaryMaterial}
              disabled={disabled || availableSecondaryMaterials.length === 0}
              className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PlusIcon className="h-3 w-3 mr-1" />
              Agregar Material
            </button>
          </div>

          {secondaryMaterials.map((material, index) => (
            <div key={index} className="flex items-center space-x-2 mb-2">
              <select
                value={material}
                onChange={(e) => updateSecondaryMaterial(index, e.target.value)}
                disabled={disabled}
                className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              >
                <option value="">Seleccionar material...</option>
                {availableSecondaryMaterials.map(mat => (
                  <option key={mat.value} value={mat.value} title={mat.description}>
                    {mat.label}
                  </option>
                ))}
                {/* Include current value if it exists */}
                {material && !availableSecondaryMaterials.find(m => m.value === material) && (
                  <option value={material}>
                    {EYEWEAR_MATERIALS.find(m => m.value === material)?.label || material}
                  </option>
                )}
              </select>
              <button
                type="button"
                onClick={() => removeSecondaryMaterial(index)}
                disabled={disabled}
                className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            </div>
          ))}

          {secondaryMaterials.length === 0 && (
            <p className="text-xs text-gray-500 italic">
              Sin materiales adicionales. El producto será 100% {EYEWEAR_MATERIALS.find(m => m.value === primaryMaterial)?.label?.toLowerCase()}.
            </p>
          )}
        </div>
      )}

      {/* Configuración Avanzada */}
      {primaryMaterial && (
        <div>
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            disabled={disabled}
            className="text-sm text-blue-600 hover:text-blue-800 underline disabled:no-underline disabled:text-gray-400"
          >
            {showAdvanced ? 'Ocultar' : 'Mostrar'} configuración avanzada
          </button>

          {showAdvanced && (
            <div className="mt-2 p-3 bg-gray-50 rounded-md space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripción para Clientes
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={disabled}
                  placeholder="Ej: Marco de acetato con detalles metálicos en bisagras"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-200 text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Opcional. Si no se especifica, se genera automáticamente.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      {currentComposition && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
          <h4 className="text-sm font-medium text-blue-900 mb-1">Vista Previa:</h4>
          <p className="text-sm text-blue-800">
            <strong>Material:</strong> {getMaterialDisplayText(currentComposition)}
          </p>
          {currentComposition.description && (
            <p className="text-sm text-blue-700 mt-1">
              <strong>Descripción:</strong> {currentComposition.description}
            </p>
          )}
        </div>
      )}

      {/* Validation Errors */}
      {validation && !validation.isValid && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md">
          <h4 className="text-sm font-medium text-red-900 mb-1">Errores:</h4>
          <ul className="text-sm text-red-800 list-disc list-inside">
            {validation.errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default MaterialSelector