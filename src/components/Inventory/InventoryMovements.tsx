import React from 'react'
import {
  ArrowUpIcon,
  ArrowDownIcon,
  AdjustmentsHorizontalIcon,
  TruckIcon
} from '@heroicons/react/24/outline'
import type { InventoryMovement } from '../../types/inventory'
import { 
  formatDate, 
  getMovementTypeText,
  formatMovementQuantity,
  getMovementQuantityColor
} from '../../utils/inventoryUtils'

interface InventoryMovementsProps {
  movements: InventoryMovement[]
}

const InventoryMovements: React.FC<InventoryMovementsProps> = ({ movements }) => {
  const getMovementTypeIcon = (type: InventoryMovement['type']) => {
    switch (type) {
      case 'purchase':
        return <ArrowUpIcon className="h-4 w-4 text-green-500" />
      case 'sale':
        return <ArrowDownIcon className="h-4 w-4 text-blue-500" />
      case 'adjustment':
        return <AdjustmentsHorizontalIcon className="h-4 w-4 text-purple-500" />
      case 'return':
        return <ArrowUpIcon className="h-4 w-4 text-orange-500" />
      case 'damaged':
        return <ArrowDownIcon className="h-4 w-4 text-red-500" />
      case 'transfer':
        return <TruckIcon className="h-4 w-4 text-indigo-500" />
    }
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Movimientos de Inventario</h3>
        <p className="text-sm text-gray-600">Historial completo de todos los movimientos</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Producto
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tipo
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Cantidad
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Stock Anterior/Nuevo
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Motivo
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Usuario
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Fecha
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {movements.map((movement) => (
              <tr key={movement.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <p className="text-sm font-medium text-gray-900">{movement.productName}</p>
                </td>
                
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-2">
                    {getMovementTypeIcon(movement.type)}
                    <span className="text-sm text-gray-900">{getMovementTypeText(movement.type)}</span>
                  </div>
                </td>
                
                <td className="px-6 py-4">
                  <span className={`text-sm font-semibold ${getMovementQuantityColor(movement.quantity)}`}>
                    {formatMovementQuantity(movement.quantity)}
                  </span>
                </td>
                
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-600">
                    {movement.previousStock} → {movement.newStock}
                  </div>
                </td>
                
                <td className="px-6 py-4">
                  <div>
                    <p className="text-sm text-gray-900">{movement.reason}</p>
                    {movement.reference && (
                      <p className="text-xs text-gray-500">Ref: {movement.reference}</p>
                    )}
                  </div>
                </td>
                
                <td className="px-6 py-4">
                  <p className="text-sm text-gray-900">{movement.createdBy}</p>
                </td>
                
                <td className="px-6 py-4">
                  <p className="text-sm text-gray-500">{formatDate(movement.createdAt)}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default React.memo(InventoryMovements)