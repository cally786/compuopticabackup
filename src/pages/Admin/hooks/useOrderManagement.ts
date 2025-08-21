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

  // Session storage keys
  const SESSION_KEYS = {
    filters: 'compuoptica_admin_order_filters',
    page: 'compuoptica_admin_order_page',
    sortConfig: 'compuoptica_admin_order_sort',
    lastSync: 'compuoptica_admin_order_last_sync'
  }

  // Load persisted state from sessionStorage
  const loadPersistedState = <T>(key: string, defaultValue: T): T => {
    try {
      const stored = sessionStorage.getItem(key)
      return stored ? JSON.parse(stored) : defaultValue
    } catch {
      return defaultValue
    }
  }

  // Save state to sessionStorage
  const saveToSession = <T>(key: string, value: T) => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Silent fail if sessionStorage is not available
    }
  }

  // Core state
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filter and search state with persistence
  const [filters, setFilters] = useState<OrderFilters>(() => 
    loadPersistedState(SESSION_KEYS.filters, {
      search: '',
      status: 'all',
      paymentStatus: 'all',
      dateRange: 'all'
    })
  )

  // Sorting state with persistence
  const [sortConfig, setSortConfig] = useState<SortConfig>(() =>
    loadPersistedState(SESSION_KEYS.sortConfig, {
      field: 'createdAt',
      direction: 'desc'
    })
  )

  // Pagination state with persistence
  const [currentPage, setCurrentPage] = useState(() =>
    loadPersistedState(SESSION_KEYS.page, 1)
  )
  const [itemsPerPage] = useState(initialItemsPerPage)

  // Selection state (for bulk operations)
  const [selectedOrders, setSelectedOrders] = useState<string[]>([])

  // Last sync timestamp for incremental updates
  const [lastSync, setLastSync] = useState(() =>
    loadPersistedState(SESSION_KEYS.lastSync, Date.now())
  )

  // Load orders from API with incremental updates support
  // Transform raw order data to expected format
  const transformOrder = (rawOrder: any) => ({
    ...rawOrder,
    orderNumber: rawOrder.order_number,
    user_id: rawOrder.user_id, // Include user_id for anon vs registered detection
    customer: {
      name: rawOrder.customer_name,
      email: rawOrder.customer_email
    },
    items: (rawOrder.order_items || []).map((item: any) => ({
      id: item.id,
      productId: item.product_id,
      productName: item.product?.name || 'Producto',
      productBrand: item.product?.brand?.name || 'Sin marca',
      quantity: item.quantity,
      unitPrice: item.unit_price_cents / 100,
      totalPrice: item.total_price_cents / 100
    })),
    total: rawOrder.total_cents,
    status: rawOrder.status,
    paymentStatus: rawOrder.payment_status,
    createdAt: rawOrder.created_at,
    updatedAt: rawOrder.updated_at
  })

  const loadOrders = useCallback(async (incremental = false) => {
    try {
      setLoading(!incremental) // Don't show loading for incremental updates
      setError(null)
      
      const syncTimestamp = incremental ? lastSync : undefined
      const result = await orderService.getOrders({}, {}, syncTimestamp)
      
      if (result.success && result.data) {
        if (incremental && result.data.data.length > 0) {
          // Merge incremental updates with existing orders
          setOrders(prev => {
            const updatedOrdersMap = new Map()
            
            // Add existing orders to map
            prev.forEach(order => updatedOrdersMap.set(order.id, order))
            
            // Update/add new orders
            result.data!.data.forEach(order => {
              updatedOrdersMap.set(order.id, transformOrder(order))
            })
            
            return Array.from(updatedOrdersMap.values())
          })
          
          console.log(`🔄 Incremental update: merged ${result.data.data.length} updated orders`)
          toast.success(`${result.data.data.length} pedidos actualizados`)
        } else {
          // Full reload
          setOrders(result.data.data.map(transformOrder))
          if (!incremental) {
            console.log(`📦 Full reload: loaded ${result.data.data.length} orders`)
          }
        }
        
        // Update lastSync timestamp
        const newLastSync = Date.now()
        setLastSync(newLastSync)
        saveToSession(SESSION_KEYS.lastSync, newLastSync)
      } else {
        throw new Error(result.error?.message || 'Error fetching orders')
      }
    } catch (err) {
      setError('Error al cargar pedidos')
      if (!incremental) toast.error('Error al cargar pedidos')
    } finally {
      setLoading(false)
    }
  }, [lastSync, SESSION_KEYS.lastSync])

  // Initial load
  useEffect(() => {
    loadOrders(false) // Full load on mount
  }, []) // Remove loadOrders dependency to prevent loops

  // Set up periodic incremental updates (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      console.log('⏰ Periodic incremental update triggered')
      loadOrders(true) // Incremental update
    }, 5 * 60 * 1000) // 5 minutes

    return () => clearInterval(interval)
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
    const newSortConfig = {
      field,
      direction: (sortConfig.field === field && sortConfig.direction === 'asc' ? 'desc' : 'asc') as 'asc' | 'desc'
    }
    setSortConfig(newSortConfig)
    
    // Persist sort config to sessionStorage
    saveToSession(SESSION_KEYS.sortConfig, newSortConfig)
  }, [sortConfig, SESSION_KEYS.sortConfig])

  const handleFiltersChange = useCallback((newFilters: Partial<OrderFilters>) => {
    const updatedFilters = { ...filters, ...newFilters }
    setFilters(updatedFilters)
    setCurrentPage(1) // Reset to first page when filters change
    
    // Persist filters and page to sessionStorage
    saveToSession(SESSION_KEYS.filters, updatedFilters)
    saveToSession(SESSION_KEYS.page, 1)
  }, [filters, SESSION_KEYS.filters, SESSION_KEYS.page])

  const handleStatusUpdate = useCallback(async (orderId: string, newStatus: AdminOrder['status']) => {
    try {
      // Optimistic update - update UI immediately
      const updatedTimestamp = new Date().toISOString()
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { ...order, status: newStatus, updatedAt: updatedTimestamp }
          : order
      ))
      
      // Update lastSync timestamp for incremental updates
      const newLastSync = Date.now()
      setLastSync(newLastSync)
      saveToSession(SESSION_KEYS.lastSync, newLastSync)
      
      toast.success(`Estado actualizado a ${newStatus}`)
      
      // Perform actual API call in background
      const result = await orderService.updateOrderStatus(orderId, newStatus)
      if (!result.success) {
        // Revert optimistic update on failure
        setOrders(prev => prev.map(order => 
          order.id === orderId 
            ? { ...order, status: order.status, updatedAt: order.updatedAt }
            : order
        ))
        throw new Error(result.error?.message || 'Error updating order status')
      }
    } catch (err) {
      toast.error('Error al actualizar estado')
    }
  }, [SESSION_KEYS.lastSync])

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
    
    // Persist current page to sessionStorage
    saveToSession(SESSION_KEYS.page, page)
  }, [SESSION_KEYS.page])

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
    refreshOrders: () => loadOrders(false), // Force full reload
    refreshIncremental: () => loadOrders(true), // Force incremental update

    // Bulk operations (only available if enabled)
    ...(enableBulkOperations && {
      selectedOrders,
      handleSelectionChange,
      handleBulkStatusUpdate,
      clearSelection
    })
  }
}