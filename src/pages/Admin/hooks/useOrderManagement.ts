// useOrderManagement Hook
// Centralized business logic and state management for order operations

import { useState, useEffect, useMemo, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import type { AdminOrder, OrderFilters, SortConfig, OrderStats } from '../types/OrderTypes'
import { calculateOrderStats } from '../utils/OrderUtils'

// Mock data service - in real implementation, this would use MCP Supabase calls
const mockOrderService = {
  async fetchOrders(): Promise<AdminOrder[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500))
    
    return [
      {
        id: "order-001",
        orderNumber: "ORD-2025-001234",
        customer: {
          id: "customer-001",
          name: "María González Pérez",
          email: "maria.gonzalez@email.com",
          phone: "+57 300 123 4567",
          address: {
            street: "Carrera 15 #85-42, Apartamento 501",
            city: "Bogotá",
            department: "Cundinamarca",
            zipCode: "110221"
          }
        },
        items: [
          {
            id: "item-001",
            productId: "352714fd-ad96-4c72-afb3-f3ebf01662a4",
            productName: "Ray-Ban Aviator Classic RB3025",
            productBrand: "Ray-Ban",
            productImage: "https://cdn.compuoptica.co/images/rayban-aviator-classic-rb3025-front.jpg",
            quantity: 1,
            unitPrice: 32000000,
            totalPrice: 32000000
          }
        ],
        status: "pending",
        paymentStatus: "paid",
        paymentMethod: "wompi",
        subtotal: 32000000,
        shipping: 1500000,
        tax: 6080000,
        total: 39580000,
        createdAt: "2025-01-26T10:30:00Z",
        updatedAt: "2025-01-26T10:30:00Z",
        notes: "Cliente solicitó entrega en horario de oficina"
      },
      {
        id: "order-002",
        orderNumber: "ORD-2025-001233",
        customer: {
          id: "customer-002",
          name: "Carlos Rodríguez Silva",
          email: "carlos.rodriguez@empresa.com",
          phone: "+57 301 987 6543",
          address: {
            street: "Calle 100 #11A-27, Oficina 8B",
            city: "Medellín",
            department: "Antioquia",
            zipCode: "050021"
          }
        },
        items: [
          {
            id: "item-003",
            productId: "0cc34957-9586-43db-b8a5-2a44af2f56a9",
            productName: "Tom Ford Dimitry TF334",
            productBrand: "Tom Ford",
            productImage: "https://cdn.compuoptica.co/images/tomford-dimitry-tf334-front.jpg",
            quantity: 1,
            unitPrice: 67500000,
            totalPrice: 67500000
          }
        ],
        status: "processing",
        paymentStatus: "paid",
        paymentMethod: "wompi",
        subtotal: 67500000,
        shipping: 2000000,
        tax: 12825000,
        total: 82325000,
        createdAt: "2025-01-26T09:15:00Z",
        updatedAt: "2025-01-26T11:45:00Z",
        notes: "Pedido urgente - envío express solicitado"
      },
      {
        id: "order-003",
        orderNumber: "ORD-2025-001232",
        customer: {
          id: "customer-003",
          name: "Ana Sofía Martínez",
          email: "ana.martinez@gmail.com",
          phone: "+57 302 456 7890",
          address: {
            street: "Transversal 45 #22-18",
            city: "Cali",
            department: "Valle del Cauca",
            zipCode: "760042"
          }
        },
        items: [
          {
            id: "item-004",
            productId: "513dff26-5ed4-4b7b-978d-c9892bb49520",
            productName: "Ray-Ban Wayfarer Classic RB2140",
            productBrand: "Ray-Ban",
            productImage: "https://cdn.compuoptica.co/images/rayban-wayfarer-classic-rb2140-front.jpg",
            quantity: 1,
            unitPrice: 29500000,
            totalPrice: 29500000
          }
        ],
        status: "delivered",
        paymentStatus: "paid",
        paymentMethod: "wompi",
        subtotal: 29500000,
        shipping: 1500000,
        tax: 5605000,
        total: 36605000,
        createdAt: "2025-01-26T08:45:00Z",
        updatedAt: "2025-01-26T16:20:00Z",
        trackingNumber: "TCC987654321",
        shippingCarrier: "TCC (Coordinadora)",
        estimatedDelivery: "2025-01-28T18:00:00Z",
        deliveredAt: "2025-01-26T16:20:00Z",
        notes: "Paquete enviado con seguimiento"
      }
    ]
  },

  async updateOrderStatus(orderId: string, newStatus: AdminOrder['status']): Promise<void> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300))
    // In real implementation, this would be an MCP call to Supabase
  }
}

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
      const fetchedOrders = await mockOrderService.fetchOrders()
      setOrders(fetchedOrders)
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
      await mockOrderService.updateOrderStatus(orderId, newStatus)
      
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
      await Promise.all(orderIds.map(id => mockOrderService.updateOrderStatus(id, newStatus)))
      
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