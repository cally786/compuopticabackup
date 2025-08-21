import React from 'react'
import { TruckIcon } from '@heroicons/react/24/outline'

interface FreeShippingProgressProps {
  currentAmount: number
  threshold?: number
  className?: string
}

export const FreeShippingProgress: React.FC<FreeShippingProgressProps> = ({
  currentAmount,
  threshold = 20000000, // $200,000 COP
  className = ''
}) => {
  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  const progress = Math.min((currentAmount / threshold) * 100, 100)
  const remaining = Math.max(threshold - currentAmount, 0)
  const isEligible = currentAmount >= threshold

  return (
    <div className={`bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-full ${isEligible ? 'bg-green-100' : 'bg-blue-100'}`}>
          <TruckIcon className={`w-5 h-5 ${isEligible ? 'text-green-600' : 'text-blue-600'}`} />
        </div>
        
        <div className="flex-1">
          {isEligible ? (
            <div>
              <p className="text-sm font-medium text-green-800 mb-1">
                🎉 ¡Felicitaciones! Tienes envío gratis
              </p>
              <p className="text-xs text-green-600">
                Tu pedido califica para envío gratuito a toda Colombia
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium text-gray-900 mb-1">
                🚚 Envío gratis en {formatPrice(threshold)}
              </p>
              <p className="text-xs text-gray-600 mb-3">
                Agrega {formatPrice(remaining)} más para obtener envío gratis
              </p>
              
              {/* Progress bar */}
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-blue-600 to-green-600 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-gray-500">
                  {formatPrice(currentAmount)}
                </span>
                <span className="text-xs font-medium text-gray-700">
                  {Math.round(progress)}%
                </span>
                <span className="text-xs text-gray-500">
                  {formatPrice(threshold)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}