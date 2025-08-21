import React from 'react'
import { ExclamationTriangleIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import type { StockAlert } from '../../types/inventory'
import { 
  formatDate, 
  getAlertPriorityColor, 
  getAlertPriorityText,
  getAlertTypeText 
} from '../../utils/inventoryUtils'

interface InventoryAlertsProps {
  alerts: StockAlert[]
  onAcknowledgeAlert: (alertId: string) => void
}

const InventoryAlerts: React.FC<InventoryAlertsProps> = ({ 
  alerts, 
  onAcknowledgeAlert 
}) => {
  const unacknowledgedAlerts = alerts.filter(alert => !alert.acknowledged)

  if (unacknowledgedAlerts.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No hay alertas pendientes
        </h3>
        <p className="text-gray-600">
          Todas las alertas de inventario han sido reconocidas
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {unacknowledgedAlerts.map((alert) => (
        <div key={alert.id} className={`border rounded-lg p-6 ${getAlertPriorityColor(alert.priority)}`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <ExclamationTriangleIcon className="h-6 w-6 flex-shrink-0" />
              <div>
                <h4 className="font-semibold">
                  {getAlertTypeText(alert.alertType)}
                </h4>
                <p className="font-medium">{alert.productName}</p>
                <p className="text-sm opacity-75">{alert.productBrand}</p>
                <div className="mt-2 text-sm">
                  <p>Stock actual: <span className="font-semibold">{alert.currentStock}</span></p>
                  <p>Stock mínimo: <span className="font-semibold">{alert.minStock}</span></p>
                  <p className="text-xs opacity-75 mt-1">
                    Creada: {formatDate(alert.createdAt)}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                alert.priority === 'critical' ? 'bg-red-100 text-red-800' :
                alert.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                alert.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {getAlertPriorityText(alert.priority)}
              </span>
              <button
                onClick={() => onAcknowledgeAlert(alert.id)}
                className="px-3 py-1 bg-white border border-current rounded-md text-sm font-medium hover:bg-opacity-20 transition-colors"
              >
                Reconocer
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default React.memo(InventoryAlerts)