// ================================================================
// MULTI-MATERIAL SYSTEM - Sistema de múltiples materiales
// ================================================================

export interface MaterialComposition {
  // Material principal (el más prominente)
  primary_material: string
  
  // Materiales secundarios (detalles, componentes)
  secondary_materials?: string[]
  
  // Detalles específicos por componente
  components?: {
    frame_front?: string      // Frente de la montura
    temples?: string          // Varillas/patillas  
    bridge?: string           // Puente
    hinges?: string           // Bisagras
    nose_pads?: string        // Plaquetas nasales
    temple_tips?: string      // Puntas de las varillas
    screws?: string           // Tornillos
    lenses?: string           // Lentes (si vienen incluidos)
  }
  
  // Porcentajes aproximados (opcional)
  composition_percentages?: {
    [material: string]: number  // "acetato": 70, "metal": 25, "caucho": 5
  }
  
  // Descripción textual para clientes
  description?: string  // "Marco de acetato con detalles metálicos en las bisagras"
}

// Extend VariantAttributes to support multi-materials
export interface EnhancedVariantAttributes {
  color: string
  size?: string
  material_composition: MaterialComposition
  style?: string
  
  // Legacy support (para compatibilidad con productos existentes)
  material?: string  // Se convierte automáticamente a primary_material
}

// Helper functions para manejar múltiples materiales
export function createMaterialComposition(
  primary: string, 
  secondary?: string[], 
  description?: string
): MaterialComposition {
  return {
    primary_material: primary,
    secondary_materials: secondary?.filter(m => m !== primary),
    description
  }
}

export function getMaterialDisplayText(composition: MaterialComposition): string {
  const materials = [
    composition.primary_material,
    ...(composition.secondary_materials || [])
  ].filter(Boolean)
  
  if (materials.length === 1) {
    return materials[0]
  }
  
  if (materials.length === 2) {
    return `${materials[0]} y ${materials[1]}`
  }
  
  return `${materials.slice(0, -1).join(', ')} y ${materials[materials.length - 1]}`
}

export function getMaterialTags(composition: MaterialComposition): string[] {
  return [
    composition.primary_material,
    ...(composition.secondary_materials || [])
  ].filter(Boolean)
}

// Para búsqueda y filtrado
export function searchByMaterial(composition: MaterialComposition, searchTerm: string): boolean {
  const allMaterials = getMaterialTags(composition).map(m => m.toLowerCase())
  const search = searchTerm.toLowerCase()
  
  return allMaterials.some(material => material.includes(search)) ||
         (composition.description?.toLowerCase().includes(search) ?? false)
}

// Validación
export function validateMaterialComposition(composition: MaterialComposition): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  if (!composition.primary_material) {
    errors.push('Material principal es requerido')
  }
  
  if (composition.secondary_materials?.includes(composition.primary_material)) {
    errors.push('Material principal no puede estar en materiales secundarios')
  }
  
  if (composition.composition_percentages) {
    const total = Object.values(composition.composition_percentages).reduce((sum, p) => sum + p, 0)
    if (Math.abs(total - 100) > 1) {
      errors.push('Los porcentajes deben sumar aproximadamente 100%')
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}