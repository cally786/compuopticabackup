import React, { useState } from 'react'
import type { TabType } from '../../types/inventory'
import { useInventory } from '../../hooks/useInventory'
import { useInventoryFilters } from '../../hooks/useInventoryFilters'
import {
  InventoryFilters,
  InventoryTable,
  InventoryMovements,
  InventoryAlerts,
  InventorySummaryStats,
  InventoryTabs,
  LoadingState
} from '../../components/Inventory'

const InventoryManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('inventory')
  const [showFilters, setShowFilters] = useState(false)
  
  // Custom hooks for data management
  const { 
    inventoryItems, 
    movements, 
    alerts, 
    loading, 
    stats, 
    acknowledgeAlert 
  } = useInventory()
  
  const {
    filters,
    setFilters,
    sortConfig,
    handleSort,
    currentPage,
    setCurrentPage,
    brands,
    categories,
    suppliers,
    currentItems,
    pagination
  } = useInventoryFilters({ items: inventoryItems, itemsPerPage: 20 })

  // Get counts for tabs
  const unacknowledgedAlertsCount = alerts.filter(alert => !alert.acknowledged).length

  if (loading) {
    return <LoadingState />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Inventario</h1>
          <p className="text-gray-600">
            Control completo de stock, movimientos y alertas
          </p>
        </div>
      </div>

      {/* Summary Stats */}
      <InventorySummaryStats stats={stats} />

      {/* Tab Navigation */}
      <InventoryTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        inventoryCount={inventoryItems.length}
        movementsCount={movements.length}
        alertsCount={unacknowledgedAlertsCount}
      />

      {/* Tab Content */}
      {activeTab === 'inventory' && (
        <>
          <InventoryFilters
            filters={filters}
            onFiltersChange={setFilters}
            brands={brands}
            categories={categories}
            suppliers={suppliers}
            showFilters={showFilters}
            onToggleFilters={() => setShowFilters(!showFilters)}
          />
          
          <InventoryTable
            items={currentItems}
            sortConfig={sortConfig}
            onSort={handleSort}
            pagination={pagination}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {activeTab === 'movements' && (
        <InventoryMovements movements={movements} />
      )}

      {activeTab === 'alerts' && (
        <InventoryAlerts
          alerts={alerts}
          onAcknowledgeAlert={acknowledgeAlert}
        />
      )}
    </div>
  )
}

export default InventoryManagement