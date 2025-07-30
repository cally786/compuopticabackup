import React from 'react'
import { 
  CheckIcon,
  TruckIcon,
  CreditCardIcon,
  DocumentCheckIcon,
  ShoppingBagIcon
} from '@heroicons/react/24/outline'

export type CheckoutStep = 'shipping' | 'billing' | 'payment' | 'review'

interface CheckoutStepsProps {
  currentStep: CheckoutStep
  completedSteps: CheckoutStep[]
  onStepClick?: (step: CheckoutStep) => void
  className?: string
}

interface StepConfig {
  id: CheckoutStep
  label: string
  shortLabel: string
  icon: React.ComponentType<{ className?: string }>
  description: string
}

const steps: StepConfig[] = [
  {
    id: 'shipping',
    label: 'Información de envío',
    shortLabel: 'Envío',
    icon: TruckIcon,
    description: 'Dirección de entrega'
  },
  {
    id: 'billing',
    label: 'Información de facturación',
    shortLabel: 'Facturación',
    icon: DocumentCheckIcon,
    description: 'Datos de facturación'
  },
  {
    id: 'payment',
    label: 'Método de pago',
    shortLabel: 'Pago',
    icon: CreditCardIcon,
    description: 'Forma de pago'
  },
  {
    id: 'review',
    label: 'Revisar pedido',
    shortLabel: 'Revisar',
    icon: ShoppingBagIcon,
    description: 'Confirmar compra'
  }
]

export const CheckoutSteps: React.FC<CheckoutStepsProps> = ({
  currentStep,
  completedSteps,
  onStepClick,
  className = ''
}) => {
  const currentStepIndex = steps.findIndex(step => step.id === currentStep)

  const getStepStatus = (step: StepConfig, index: number) => {
    if (completedSteps && completedSteps.includes(step.id)) {
      return 'completed'
    }
    if (step.id === currentStep) {
      return 'current'
    }
    if (index < currentStepIndex) {
      return 'completed'
    }
    return 'upcoming'
  }

  const getStepClasses = (status: string, isClickable: boolean) => {
    const baseClasses = "flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200"
    
    switch (status) {
      case 'completed':
        return `${baseClasses} bg-green-600 text-white ${isClickable ? 'hover:bg-green-700 cursor-pointer' : ''}`
      case 'current':
        return `${baseClasses} bg-blue-600 text-white ring-4 ring-blue-100`
      case 'upcoming':
        return `${baseClasses} bg-gray-100 text-gray-400 border-2 border-gray-200`
      default:
        return baseClasses
    }
  }

  const getConnectorClasses = (prevStatus: string, currentStatus: string) => {
    const baseClasses = "flex-1 h-0.5 transition-all duration-500"
    
    if (prevStatus === 'completed' && (currentStatus === 'completed' || currentStatus === 'current')) {
      return `${baseClasses} bg-green-600`
    }
    if (prevStatus === 'completed' || prevStatus === 'current') {
      return `${baseClasses} bg-gradient-to-r from-green-600 to-gray-200`
    }
    return `${baseClasses} bg-gray-200`
  }

  const handleStepClick = (step: StepConfig, status: string) => {
    if (onStepClick && (status === 'completed' || status === 'current')) {
      onStepClick(step.id)
    }
  }

  return (
    <div className={`bg-white border-b border-gray-200 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Desktop view */}
        <div className="hidden md:block">
          <nav className="flex items-center justify-between">
            {steps.map((step, index) => {
              const status = getStepStatus(step, index)
              const isClickable = onStepClick && (status === 'completed' || status === 'current')
              const Icon = step.icon

              return (
                <React.Fragment key={step.id}>
                  <div className="flex flex-col items-center flex-1">
                    <button
                      onClick={() => handleStepClick(step, status)}
                      disabled={!isClickable}
                      className={`
                        group flex flex-col items-center
                        ${isClickable ? 'cursor-pointer' : 'cursor-default'}
                      `}
                    >
                      <div className={getStepClasses(status, isClickable)}>
                        {status === 'completed' ? (
                          <CheckIcon className="w-5 h-5" />
                        ) : (
                          <Icon className="w-5 h-5" />
                        )}
                      </div>
                      
                      <div className="mt-3 text-center">
                        <p className={`
                          text-sm font-medium
                          ${status === 'current' ? 'text-blue-600' : ''}
                          ${status === 'completed' ? 'text-green-600' : ''}
                          ${status === 'upcoming' ? 'text-gray-400' : ''}
                          ${isClickable ? 'group-hover:text-blue-700' : ''}
                        `}>
                          {step.label}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {step.description}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Connector line */}
                  {index < steps.length - 1 && (
                    <div className="flex items-center flex-1 mx-4">
                      <div className={getConnectorClasses(
                        getStepStatus(step, index),
                        getStepStatus(steps[index + 1], index + 1)
                      )} />
                    </div>
                  )}
                </React.Fragment>
              )
            })}
          </nav>
        </div>

        {/* Mobile view */}
        <div className="md:hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Checkout
            </h2>
            <span className="text-sm text-gray-500">
              Paso {currentStepIndex + 1} de {steps.length}
            </span>
          </div>

          {/* Progress bar */}
          <div className="mb-4">
            <div className="bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Current step info */}
          {currentStepIndex >= 0 && steps[currentStepIndex] && (
            <div className="flex items-center gap-3">
              <div className={getStepClasses('current', false)}>
                {React.createElement(steps[currentStepIndex].icon, { className: 'w-5 h-5' })}
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  {steps[currentStepIndex].label}
                </p>
                <p className="text-sm text-gray-500">
                  {steps[currentStepIndex].description}
                </p>
              </div>
            </div>
          )}

          {/* Mini step indicators */}
          <div className="flex justify-center gap-2 mt-4">
            {steps.map((step, index) => {
              const status = getStepStatus(step, index)
              return (
                <div
                  key={step.id}
                  className={`
                    w-2 h-2 rounded-full transition-all duration-200
                    ${status === 'completed' ? 'bg-green-600' : ''}
                    ${status === 'current' ? 'bg-blue-600' : ''}
                    ${status === 'upcoming' ? 'bg-gray-200' : ''}
                  `}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}