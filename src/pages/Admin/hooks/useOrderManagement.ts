// useOrderManagement Hook
// Centralized business logic and state management for order operations

import { useState, useEffect, useMemo, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import type { AdminOrder, OrderFilters, SortConfig, OrderStats } from '../types/OrderTypes'
import { calculateOrderStats } from '../utils/OrderUtils'

// Real order service using Supabase
import { orderService } from '../../../services'

interface UseOrderManagementOptions {
  initialItemsPerPage?: number
  enableBulkOperations?: boolean
}

export const useOrderManagement = (options: UseOrderManagementOptions = {}) => {
  const { initialItemsPerPage = 15, enableBulkOperations = false } = options

  // Core state
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filter and search state
  const [filters, setFilters] = useState<OrderFilters>({
    search: '',
    status: 'all',
    paymentStatus: 'all',
    dateRange: 'all'
  })

  // Sorting state
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: 'createdAt',
    direction: 'desc'
  })

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(initialItemsPerPage)

  // Selection state (for bulk operations)
  const [selectedOrders, setSelectedOrders] = useState<string[]>([])

  // Load orders from API
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await orderService.getOrders()
      if (result.success && result.data) {
        setOrders(result.data)
      } else {
        throw new Error(result.error?.message || 'Error fetching orders')
      }
    } catch (err) {
      setError('Error al cargar pedidos')
      toast.error('Error al cargar pedidos')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  // Filter and sort orders
  const filteredAndSortedOrders = useMemo(() => {
    if (!Array.isArray(orders)) return []
    let filtered = [...orders]

    // Apply text search
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(order =>
        order.orderNumber.toLowerCase().includes(searchLower) ||
        order.customer.name.toLowerCase().includes(searchLower) ||
        order.customer.email.toLowerCase().includes(searchLower) ||
        order.customer.phone.includes(filters.search) ||
        order.items.some(item => 
          item.productName.toLowerCase().includes(searchLower) ||
          item.productBrand.toLowerCase().includes(searchLower)
        )
      )
    }

    // Apply status filters
    if (filters.status !== 'all') {
      filtered = filtered.filter(order => order.status === filters.status)
    }

    if (filters.paymentStatus !== 'all') {
      filtered = filtered.filter(order => order.paymentStatus === filters.paymentStatus)
    }

    // Apply date range filter
    if (filters.dateRange !== 'all') {
      const now = new Date()
      let startDate: Date

      switch (filters.dateRange) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
          break
        case 'custom':
          if (filters.customDateStart && filters.customDateEnd) {
            const customStart = new Date(filters.customDateStart)
            const customEnd = new Date(filters.customDateEnd)
            filtered = filtered.filter(order => {
              const orderDate = new Date(order.createdAt)
              return orderDate >= customStart && orderDate <= customEnd
            })
          }
          break
        default:
          startDate = now
      }

      if (filters.dateRange !== 'custom') {
        filtered = filtered.filter(order => new Date(order.createdAt) >= startDate!)
      }
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortConfig.field as keyof AdminOrder]
      let bValue: any = b[sortConfig.field as keyof AdminOrder]

      // Handle nested fields
      if (sortConfig.field === 'customer.name') {
        aValue = a.customer.name
        bValue = b.customer.name
      } else if (sortConfig.field === 'total') {
        aValue = a.total
        bValue = b.total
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
  }, [orders, filters, sortConfig])

  // Pagination calculations
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredAndSortedOrders.slice(startIndex, endIndex)
  }, [filteredAndSortedOrders, currentPage, itemsPerPage])

  // Statistics
  const orderStats: OrderStats = useMemo(() => {
    return calculateOrderStats(orders)
  }, [orders])

  // Event handlers
  const handleSort = useCallback((field: SortConfig['field']) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }, [])

  const handleFiltersChange = useCallback((newFilters: Partial<OrderFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
    setCurrentPage(1) // Reset to first page when filters change
  }, [])

  const handleStatusUpdate = useCallback(async (orderId: string, newStatus: AdminOrder['status']) => {
    try {
      const result = await orderService.updateOrderStatus(orderId, newStatus)
      if (!result.success) {
        throw new Error(result.error?.message || 'Error updating order status')
      }
      
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { ...order, status: newStatus, updatedAt: new Date().toISOString() }
          : order
      ))
      
      toast.success(`Estado actualizado a ${newStatus}`)
    } catch (err) {
      toast.error('Error al actualizar estado')
    }
  }, [])

  const handleBulkStatusUpdate = useCallback(async (orderIds: string[], newStatus: AdminOrder['status']) => {
    try {
      // Update all orders in parallel
      const results = await Promise.all(orderIds.map(id => orderService.updateOrderStatus(id, newStatus)))
      const failures = results.filter(r => !r.success)
      if (failures.length > 0) {
        throw new Error(`Failed to update ${failures.length} orders`)
      }
      
      setOrders(prev => prev.map(order => 
        orderIds.includes(order.id)
          ? { ...order, status: newStatus, updatedAt: new Date().toISOString() }
          : order
      ))
      
      toast.success(`${orderIds.length} pedidos actualizados`)
    } catch (err) {
      toast.error('Error al actualizar pedidos')
    }
  }, [])

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page)
  }, [])

  const handleSelectionChange = useCallback((orderIds: string[]) => {
    setSelectedOrders(orderIds)
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedOrders([])
  }, [])

  // Pagination info
  const totalItems = filteredAndSortedOrders.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)

  return {
    // Data
    orders: paginatedOrders,
    allOrders: orders,
    filteredOrders: filteredAndSortedOrders,
    orderStats,
    loading,
    error,

    // State
    filters,
    sortConfig,
    currentPage,
    itemsPerPage,
    selectedOrders,

    // Pagination info
    totalItems,
    totalPages,

    // Actions
    handleSort,
    handleFiltersChange,
    handleStatusUpdate,
    handleBulkStatusUpdate,
    handlePageChange,
    handleSelectionChange,
    clearSelection,
    refreshOrders: loadOrders,

    // Bulk operations (only available if enabled)
    ...(enableBulkOperations && {
      selectedOrders,
      handleSelectionChange,
      handleBulkStatusUpdate,
      clearSelection
    })
  }
}