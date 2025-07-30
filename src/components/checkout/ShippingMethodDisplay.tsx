import React from 'react'
import { TruckIcon } from '@heroicons/react/24/outline'

interface ShippingMethodDisplayProps {
  shippingOption: {
    name: string
    description: string
    carrier: string
    price: number
  } | null
}

export const ShippingMethodDisplay: React.FC<ShippingMethodDisplayProps> = ({ shippingOption }) => {
  if (!shippingOption) return null

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
      <h3 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
        <TruckIcon className="w-5 h-5" />
        Método de envío
      </h3>
      <div className="text-sm text-blue-800">
        <p className="font-medium">{shippingOption.name}</p>
        <p>{shippingOption.description}</p>
        <p className="text-xs mt-1">
          Transportadora: {shippingOption.carrier}
        </p>
        <p className="font-medium mt-2">
          Costo: ${shippingOption.price.toLocaleString('es-CO')}
        </p>
      </div>
    </div>
  )
}