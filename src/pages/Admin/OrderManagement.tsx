import React, { useMemo } from 'react'
import { 
  OrderFilters, 
  OrderTable, 
  OrderCardView, 
  OrderPagination, 
  BulkOrderActions 
} from './components'
import { useOrderManagement } from './hooks/useOrderManagement'

// Component for responsive order management with mobile-first design
interface OrderManagementProps {
  enableBulkOperations?: boolean
  itemsPerPage?: number
}

const OrderManagement: React.FC<OrderManagementProps> = ({ 
  enableBulkOperations = false,
  itemsPerPage = 15 
}) => {
  // Use centralized hook for all order management logic
  const {
    orders,
    orderStats,
    loading,
    error,
    filters,
    sortConfig,
    currentPage,
    totalItems,
    totalPages,
    selectedOrders,
    handleSort,
    handleFiltersChange,
    handleStatusUpdate,
    handleBulkStatusUpdate,
    handlePageChange,
    handleSelectionChange,
    clearSelection,
    refreshOrders
  } = useOrderManagement({ 
    initialItemsPerPage: itemsPerPage, 
    enableBulkOperations 
  })

  // Memoized mobile detection for performance - MUST be called before any early returns
  const isMobile = useMemo(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768
  }, [])

  // Handle error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Error al cargar pedidos</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={refreshOrders}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="h-12 bg-gray-200 rounded mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Bulk Actions */}
      {enableBulkOperations && selectedOrders.length > 0 && (
        <BulkOrderActions
          selectedOrderIds={selectedOrders}
          onBulkStatusUpdate={handleBulkStatusUpdate}
          onClearSelection={clearSelection}
        />
      )}

      {/* Filters Component */}
      <OrderFilters
        filters={filters}
        onFiltersChange={handleFiltersChange}
        totalOrders={orderStats.total}
        pendingOrders={orderStats.pending}
        deliveredOrders={orderStats.delivered}
      />

      {/* Orders Display - Responsive */}
      {isMobile ? (
        <OrderCardView
          orders={orders}
          onStatusUpdate={handleStatusUpdate}
          loading={loading}
        />
      ) : (
        <OrderTable
          orders={orders}
          sortConfig={sortConfig}
          onSort={handleSort}
          onStatusUpdate={handleStatusUpdate}
          selectedOrders={enableBulkOperations ? selectedOrders : undefined}
          onSelectionChange={enableBulkOperations ? handleSelectionChange : undefined}
          loading={loading}
        />
      )}

      {/* Pagination */}
      <OrderPagination
        currentPage={currentPage}
        totalItems={totalItems}
        itemsPerPage={itemsPerPage}
        onPageChange={handlePageChange}
      />
    </div>
  )
}

export default OrderManagement