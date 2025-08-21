import React from 'react'
import { 
  ShoppingCartIcon, 
  CreditCardIcon, 
  CogIcon, 
  TruckIcon, 
  CheckCircleIcon,
  XCircleIcon 
} from '@heroicons/react/24/outline'
import { 
  ShoppingCartIcon as ShoppingCartSolid,
  CreditCardIcon as CreditCardSolid,
  CogIcon as CogSolid,
  TruckIcon as TruckSolid,
  CheckCircleIcon as CheckCircleSolid
} from '@heroicons/react/24/solid'

export interface OrderProgressStep {
  id: string
  label: string
  icon: React.ComponentType<any>
  iconSolid: React.ComponentType<any>
  status: 'completed' | 'current' | 'pending' | 'cancelled'
  date?: string
  description?: string
}

interface OrderProgressTrackerProps {
  currentStatus: string
  statusHistory?: Array<{
    status: string
    created_at: string
    notes?: string
  }>
  className?: string
}

export const OrderProgressTracker: React.FC<OrderProgressTrackerProps> = ({
  currentStatus,
  statusHistory = [],
  className = ''
}) => {
  
  const getSteps = (): OrderProgressStep[] => {
    const steps: OrderProgressStep[] = [
      {
        id: 'pending',
        label: 'Pedido Confirmado',
        icon: ShoppingCartIcon,
        iconSolid: ShoppingCartSolid,
        status: 'pending',
        description: 'Tu pedido ha sido recibido y confirmado'
      },
      {
        id: 'processing',
        label: 'Preparando',
        icon: CogIcon,
        iconSolid: CogSolid,
        status: 'pending',
        description: 'Estamos preparando tu pedido'
      },
      {
        id: 'shipped',
        label: 'En Camino',
        icon: TruckIcon,
        iconSolid: TruckSolid,
        status: 'pending',
        description: 'Tu pedido está en camino'
      },
      {
        id: 'delivered',
        label: 'Entregado',
        icon: CheckCircleIcon,
        iconSolid: CheckCircleSolid,
        status: 'pending',
        description: 'Tu pedido ha sido entregado'
      }
    ]

    // Determinar el estado de cada paso
    // Mapear también 'confirmed' a 'pending' para compatibilidad
    const statusOrder = ['pending', 'processing', 'shipped', 'delivered']
    let mappedStatus = currentStatus
    if (currentStatus === 'confirmed') {
      mappedStatus = 'pending'
    }
    const currentIndex = statusOrder.indexOf(mappedStatus)
    
    if (currentStatus === 'cancelled') {
      return steps.map((step, index) => ({
        ...step,
        status: index === 0 ? 'cancelled' : 'pending'
      }))
    }

    return steps.map((step, index) => {
      const stepIndex = statusOrder.indexOf(step.id)
      
      if (stepIndex < currentIndex) {
        return { ...step, status: 'completed' as const }
      } else if (stepIndex === currentIndex) {
        return { ...step, status: 'current' as const }
      } else {
        return { ...step, status: 'pending' as const }
      }
    })
  }

  const steps = getSteps()

  const getStepStyles = (status: OrderProgressStep['status']) => {
    switch (status) {
      case 'completed':
        return {
          container: 'bg-green-50 border-green-200',
          icon: 'bg-green-500 text-white',
          line: 'bg-green-500',
          text: 'text-green-800',
          description: 'text-green-600'
        }
      case 'current':
        return {
          container: 'bg-blue-50 border-blue-200 ring-2 ring-blue-500 ring-opacity-20',
          icon: 'bg-blue-500 text-white animate-pulse',
          line: 'bg-gray-300',
          text: 'text-blue-800 font-semibold',
          description: 'text-blue-600'
        }
      case 'cancelled':
        return {
          container: 'bg-red-50 border-red-200',
          icon: 'bg-red-500 text-white',
          line: 'bg-gray-300',
          text: 'text-red-800',
          description: 'text-red-600'
        }
      default: // pending
        return {
          container: 'bg-gray-50 border-gray-200',
          icon: 'bg-gray-300 text-gray-600',
          line: 'bg-gray-300',
          text: 'text-gray-500',
          description: 'text-gray-400'
        }
    }
  }

  if (currentStatus === 'cancelled') {
    return (
      <div className={`bg-white rounded-lg shadow-sm p-6 ${className}`}>
        <div className="text-center">
          <XCircleIcon className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-800 mb-2">Pedido Cancelado</h3>
          <p className="text-red-600">Este pedido ha sido cancelado</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Estado del Pedido</h3>
      
      <div className="relative">
        {steps.map((step, index) => {
          const styles = getStepStyles(step.status)
          const IconComponent = step.status === 'completed' ? step.iconSolid : step.icon
          const isLast = index === steps.length - 1
          
          return (
            <div key={step.id} className="relative">
              {/* Connection Line */}
              {!isLast && (
                <div className="absolute left-6 top-12 w-0.5 h-24 -translate-x-0.5">
                  <div 
                    className={`w-full transition-all duration-1000 ease-in-out ${styles.line}`}
                    style={{
                      height: step.status === 'completed' ? '100%' : '0%',
                      ...(step.status === 'current' && {
                        height: '100%',
                        background: 'linear-gradient(to bottom, #3b82f6 0%, #d1d5db 50%, #d1d5db 100%)'
                      })
                    }}
                  />
                </div>
              )}
              
              {/* Step Content */}
              <div className={`relative flex items-start space-x-4 p-6 rounded-lg border transition-all duration-300 mb-6 ${styles.container}`}>
                {/* Icon */}
                <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${styles.icon}`}>
                  <IconComponent className="h-6 w-6" />
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-medium transition-colors duration-300 ${styles.text}`}>
                    {step.label}
                  </h4>
                  <p className={`text-sm mt-1 transition-colors duration-300 ${styles.description}`}>
                    {step.description}
                  </p>
                  
                  {/* Date from status history */}
                  {statusHistory.find(h => h.status === step.id) && (
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(statusHistory.find(h => h.status === step.id)!.created_at).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  )}
                </div>
                
                {/* Status Indicator */}
                {step.status === 'current' && (
                  <div className="flex-shrink-0">
                    <div className="animate-ping absolute right-4 top-6 inline-flex h-3 w-3 rounded-full bg-blue-400 opacity-75"></div>
                    <div className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      
      {/* Progress Bar */}
      <div className="mt-6">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Progreso del pedido</span>
          <span>{Math.round((steps.filter(s => s.status === 'completed' || s.status === 'current').length / steps.length) * 100)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-1000 ease-out"
            style={{ 
              width: `${(steps.filter(s => s.status === 'completed' || s.status === 'current').length / steps.length) * 100}%` 
            }}
          />
        </div>
      </div>
      
      {/* Estimated Delivery (if shipped) */}
      {currentStatus === 'shipped' && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>📦 Entrega estimada:</strong> 2-3 días hábiles
          </p>
        </div>
      )}
    </div>
  )
}

export default OrderProgressTracker