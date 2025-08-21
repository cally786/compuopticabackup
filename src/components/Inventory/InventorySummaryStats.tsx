import React from 'react'
import {
  CubeIcon,
  ChartBarIcon,
  ExclamationTriangleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import type { InventoryStats } from '../../types/inventory'
import { formatCurrency } from '../../utils/inventoryUtils'

interface InventorySummaryStatsProps {
  stats: InventoryStats
}

const InventorySummaryStats: React.FC<InventorySummaryStatsProps> = ({ stats }) => {
  // Safe access to stats with fallbacks
  const safeStats = {
    totalValue: stats?.totalValue || 0,
    totalProducts: stats?.totalProducts || 0,
    lowStockItems: stats?.lowStockItems || 0,
    outOfStockItems: stats?.outOfStockItems || 0,
    inStockItems: stats?.inStockItems || 0,
    totalQuantity: stats?.totalQuantity || 0,
    averageStockLevel: stats?.averageStockLevel || 0
  }

  const statCards = [
    {
      title: 'Valor Total Inventario',
      value: formatCurrency(safeStats.totalValue),
      icon: CubeIcon,
      bgColor: 'bg-green-100',
      iconColor: 'text-green-600'
    },
    {
      title: 'Total Productos',
      value: safeStats.totalProducts.toString(),
      icon: ChartBarIcon,
      bgColor: 'bg-blue-100',
      iconColor: 'text-blue-600'
    },
    {
      title: 'Stock Bajo',
      value: safeStats.lowStockItems.toString(),
      icon: ExclamationTriangleIcon,
      bgColor: 'bg-yellow-100',
      iconColor: 'text-yellow-600',
      valueColor: 'text-yellow-600'
    },
    {
      title: 'Agotados',
      value: safeStats.outOfStockItems.toString(),
      icon: XCircleIcon,
      bgColor: 'bg-red-100',
      iconColor: 'text-red-600',
      valueColor: 'text-red-600'
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      {statCards.map((card, index) => (
        <div key={index} className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{card.title}</p>
              <p className={`text-2xl font-bold ${card.valueColor || 'text-gray-900'}`}>
                {card.value}
              </p>
            </div>
            <div className={`p-3 ${card.bgColor} rounded-full`}>
              <card.icon className={`h-6 w-6 ${card.iconColor}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default React.memo(InventorySummaryStats)