import React from 'react'
import {
  PhotoIcon,
  BuildingStorefrontIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import type { InventoryItem } from '../../types/inventory'
import { 
  formatCurrency, 
  formatDate, 
  getStatusColor, 
  getStatusText 
} from '../../utils/inventoryUtils'

interface InventoryTableRowProps {
  item: InventoryItem
}

const InventoryTableRow: React.FC<InventoryTableRowProps> = ({ item }) => {
  const getStatusIcon = (status: InventoryItem['status']) => {
    switch (status) {
      case 'in_stock':
        return <CheckCircleIcon className="h-4 w-4 text-green-500" />
      case 'low_stock':
        return <ExclamationTriangleIcon className="h-4 w-4 text-yellow-500" />
      case 'out_of_stock':
        return <XCircleIcon className="h-4 w-4 text-red-500" />
      case 'discontinued':
        return <XCircleIcon className="h-4 w-4 text-gray-500" />
    }
  }

  return (
    <tr className="hover:bg-gray-50">
      {/* Product Info */}
      <td className="px-6 py-4">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 h-12 w-12">
            {item.productImage ? (
              <img
                src={item.productImage}
                alt={item.productName}
                className="h-12 w-12 object-cover rounded-md border"
              />
            ) : (
              <div className="h-12 w-12 bg-gray-200 rounded-md flex items-center justify-center">
                <PhotoIcon className="h-6 w-6 text-gray-400" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">
              {item.productName}
            </p>
            <p className="text-sm text-gray-500">{item.productBrand}</p>
            <p className="text-xs text-gray-400">{item.location}</p>
          </div>
        </div>
      </td>
      
      {/* Current Stock */}
      <td className="px-6 py-4">
        <div className="text-sm">
          <p className="font-semibold text-gray-900">{item.currentStock}</p>
          {item.reservedStock > 0 && (
            <p className="text-xs text-orange-600">
              {item.reservedStock} reservado
            </p>
          )}
        </div>
      </td>
      
      {/* Available Stock */}
      <td className="px-6 py-4">
        <p className="text-sm font-semibold text-gray-900">{item.availableStock}</p>
      </td>
      
      {/* Min/Max */}
      <td className="px-6 py-4">
        <div className="text-sm text-gray-600">
          <p>Min: {item.minStock}</p>
          <p>Max: {item.maxStock}</p>
        </div>
      </td>
      
      {/* Total Value */}
      <td className="px-6 py-4">
        <div className="text-sm">
          <p className="font-semibold text-gray-900">
            {formatCurrency(item.totalValue)}
          </p>
          <p className="text-xs text-gray-500">
            {formatCurrency(item.unitCost)} c/u
          </p>
        </div>
      </td>
      
      {/* Supplier */}
      <td className="px-6 py-4">
        <div className="flex items-center space-x-2">
          <BuildingStorefrontIcon className="h-4 w-4 text-gray-400" />
          <span className="text-sm text-gray-900">{item.supplier}</span>
        </div>
      </td>
      
      {/* Status */}
      <td className="px-6 py-4">
        <div className="flex items-center space-x-2">
          {getStatusIcon(item.status)}
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
            {getStatusText(item.status)}
          </span>
        </div>
      </td>
      
      {/* Last Restocked */}
      <td className="px-6 py-4 text-sm text-gray-500">
        {formatDate(item.lastRestocked)}
      </td>
    </tr>
  )
}

export default React.memo(InventoryTableRow)