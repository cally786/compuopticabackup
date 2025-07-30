// ================================================================
// ARRAY VALIDATION - Verificar duplicados y problemas en arrays
// ================================================================

import {
  EYEWEAR_COLORS,
  EYEWEAR_SIZES, 
  EYEWEAR_MATERIALS,
  EYEWEAR_STYLES
} from '../constants/eyewearVariants'

export function findDuplicates<T>(array: T[], keyExtractor: (item: T) => string): {
  hasDuplicates: boolean
  duplicates: string[]
  duplicateItems: T[]
} {
  const seen = new Map<string, T[]>()
  const duplicates: string[] = []
  const duplicateItems: T[] = []

  // Group items by key
  array.forEach(item => {
    const key = keyExtractor(item)
    if (!seen.has(key)) {
      seen.set(key, [])
    }
    seen.get(key)!.push(item)
  })

  // Find duplicates
  seen.forEach((items, key) => {
    if (items.length > 1) {
      duplicates.push(key)
      duplicateItems.push(...items)
    }
  })

  return {
    hasDuplicates: duplicates.length > 0,
    duplicates,
    duplicateItems
  }
}

export function validateEyewearConstants() {
  const results = {
    colors: findDuplicates(EYEWEAR_COLORS, item => item.value),
    sizes: findDuplicates(EYEWEAR_SIZES, item => item.value), 
    materials: findDuplicates(EYEWEAR_MATERIALS, item => item.value),
    styles: findDuplicates(EYEWEAR_STYLES, item => item.value)
  }

  // Log results
  Object.entries(results).forEach(([category, result]) => {
    if (result.hasDuplicates) {
      console.error(`❌ Duplicates found in ${category.toUpperCase()}:`, result.duplicates)
      console.error(`Duplicate items:`, result.duplicateItems)
    } else {
      console.log(`✅ No duplicates in ${category.toUpperCase()} (${
        category === 'colors' ? EYEWEAR_COLORS.length :
        category === 'sizes' ? EYEWEAR_SIZES.length :
        category === 'materials' ? EYEWEAR_MATERIALS.length :
        EYEWEAR_STYLES.length
      } items)`)
    }
  })

  return results
}

// Check for empty or invalid values
export function validateEyewearData() {
  const issues: string[] = []

  // Check colors
  EYEWEAR_COLORS.forEach((color, index) => {
    if (!color.value || !color.label) {
      issues.push(`Color at index ${index} has missing value or label`)
    }
    if (!color.cssClass) {
      issues.push(`Color '${color.value}' has missing cssClass`)
    }
  })

  // Check sizes  
  EYEWEAR_SIZES.forEach((size, index) => {
    if (!size.value || !size.label) {
      issues.push(`Size at index ${index} has missing value or label`)
    }
  })

  // Check materials
  EYEWEAR_MATERIALS.forEach((material, index) => {
    if (!material.value || !material.label) {
      issues.push(`Material at index ${index} has missing value or label`)
    }
  })

  // Check styles
  EYEWEAR_STYLES.forEach((style, index) => {
    if (!style.value || !style.label) {
      issues.push(`Style at index ${index} has missing value or label`)
    }
  })

  if (issues.length > 0) {
    console.error('❌ Data validation issues found:', issues)
  } else {
    console.log('✅ All eyewear data is valid')
  }

  return issues
}