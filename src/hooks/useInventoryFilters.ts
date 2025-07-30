import { useState, useEffect, useMemo } from 'react'
import type { 
  InventoryItem, 
  InventoryFilters, 
  SortConfig,
  PaginationConfig 
} from '../types/inventory'
import { 
  matchesSearch, 
  getStockLevel,
  getUniqueValues
} from '../utils/inventoryUtils'

interface UseInventoryFiltersParams {
  items: InventoryItem[]
  itemsPerPage?: number
}

export const useInventoryFilters = ({ 
  items, 
  itemsPerPage = 20 
}: UseInventoryFiltersParams) => {
  const [filters, setFilters] = useState<InventoryFilters>({
    search: '',
    brand: 'all',
    category: 'all',
    status: 'all',
    supplier: 'all',
    stockLevel: 'all'
  })

  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: 'updatedAt',
    direction: 'desc'
  })

  const [currentPage, setCurrentPage] = useState(1)

  // Get unique values for filter dropdowns
  const brands = useMemo(() => 
    getUniqueValues(items, 'productBrand'), 
    [items]
  )
  
  const categories = useMemo(() => 
    getUniqueValues(items, 'productCategory'), 
    [items]
  )
  
  const suppliers = useMemo(() => 
    getUniqueValues(items, 'supplier'), 
    [items]
  )

  // Apply filters and sorting
  const filteredItems = useMemo(() => {
    let filtered = [...items]

    // Apply search filter
    if (filters.search) {
      filtered = filtered.filter(item => matchesSearch(item, filters.search))
    }

    // Apply brand filter
    if (filters.brand !== 'all') {
      filtered = filtered.filter(item => item.productBrand === filters.brand)
    }

    // Apply category filter
    if (filters.category !== 'all') {
      filtered = filtered.filter(item => item.productCategory === filters.category)
    }

    // Apply status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(item => item.status === filters.status)
    }

    // Apply supplier filter
    if (filters.supplier !== 'all') {
      filtered = filtered.filter(item => item.supplier === filters.supplier)
    }

    // Apply stock level filter
    if (filters.stockLevel !== 'all') {
      filtered = filtered.filter(item => {
        const stockLevel = getStockLevel(item)
        return stockLevel === filters.stockLevel
      })
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortConfig.field as keyof InventoryItem]
      let bValue: any = b[sortConfig.field as keyof InventoryItem]

      // Handle special fields
      if (sortConfig.field === 'availableStock') {
        aValue = a.availableStock
        bValue = b.availableStock
      } else if (sortConfig.field === 'totalValue') {
        aValue = a.totalValue
        bValue = b.totalValue
      }

      // Handle null values
      if (aValue === null || aValue === undefined) aValue = 0
      if (bValue === null || bValue === undefined) bValue = 0

      // Sort comparison
      if (typeof aValue === 'string') {
        return sortConfig.direction === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue)
      } else {
        return sortConfig.direction === 'asc' 
          ? aValue - bValue
          : bValue - aValue
      }
    })

    return filtered
  }, [items, filters, sortConfig])

  // Pagination
  const pagination = useMemo<PaginationConfig>(() => {
    const totalItems = filteredItems.length
    const totalPages = Math.ceil(totalItems / itemsPerPage)
    
    return {
      currentPage,
      itemsPerPage,
      totalItems,
      totalPages
    }
  }, [filteredItems.length, itemsPerPage, currentPage])

  // Get current page items
  const currentItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredItems.slice(startIndex, endIndex)
  }, [filteredItems, currentPage, itemsPerPage])

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [filters, sortConfig])

  const handleSort = (field: SortConfig['field']) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  return {
    filters,
    setFilters,
    sortConfig,
    handleSort,
    currentPage,
    setCurrentPage,
    brands,
    categories,
    suppliers,
    filteredItems,
    currentItems,
    pagination
  }
}