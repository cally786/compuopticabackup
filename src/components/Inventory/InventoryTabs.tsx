import React from 'react'
import {
  CubeIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import type { TabType } from '../../types/inventory'

interface InventoryTabsProps {
  activeTab: TabType
  onTabChange: (tab: TabType) => void
  inventoryCount: number
  movementsCount: number
  alertsCount: number
}

const InventoryTabs: React.FC<InventoryTabsProps> = ({
  activeTab,
  onTabChange,
  inventoryCount,
  movementsCount,
  alertsCount
}) => {
  const tabs = [
    { 
      id: 'inventory' as const, 
      name: 'Inventario', 
      icon: CubeIcon, 
      count: inventoryCount 
    },
    { 
      id: 'movements' as const, 
      name: 'Movimientos', 
      icon: DocumentTextIcon, 
      count: movementsCount 
    },
    { 
      id: 'alerts' as const, 
      name: 'Alertas', 
      icon: ExclamationTriangleIcon, 
      count: alertsCount 
    }
  ]

  return (
    <div className="border-b border-gray-200">
      <nav className="-mb-px flex space-x-8">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
              activeTab === tab.id
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.name}</span>
            {tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                activeTab === tab.id ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default React.memo(InventoryTabs)