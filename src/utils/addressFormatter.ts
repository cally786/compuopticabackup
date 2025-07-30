export interface Address {
  street?: string
  number?: string
  complement?: string
  neighborhood?: string
  city?: string
  department?: string
  postalCode?: string
}

export const formatAddress = (address?: Address): string => {
  if (!address) return 'No especificada'
  
  const parts = []
  
  // Street and number
  if (address.street && address.number) {
    parts.push(`${address.street} ${address.number}`)
  } else if (address.street) {
    parts.push(address.street)
  }
  
  // Complement
  if (address.complement) {
    parts.push(address.complement)
  }
  
  // Neighborhood
  if (address.neighborhood) {
    parts.push(address.neighborhood)
  }
  
  // City
  if (address.city) {
    parts.push(address.city)
  }
  
  // Department
  if (address.department) {
    parts.push(address.department)
  }
  
  return parts.length > 0 ? parts.join(', ') : 'No especificada'
}

export const formatShortAddress = (address?: Address): string => {
  if (!address) return 'No especificada'
  
  const parts = []
  
  if (address.street && address.number) {
    parts.push(`${address.street} ${address.number}`)
  }
  
  if (address.city) {
    parts.push(address.city)
  }
  
  return parts.length > 0 ? parts.join(', ') : 'No especificada'
}