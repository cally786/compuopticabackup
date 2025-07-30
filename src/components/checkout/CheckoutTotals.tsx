import React from 'react'

interface CheckoutTotalsProps {
  subtotal: number
  shippingOption: {
    name: string
    price: number
  } | null
}

export const CheckoutTotals: React.FC<CheckoutTotalsProps> = ({ subtotal, shippingOption }) => {
  if (!shippingOption) return null

  const finalTotal = subtotal + shippingOption.price

  return (
    <div className="bg-gray-900 text-white rounded-lg p-4">
      <div className="space-y-2">
        <div className="flex justify-between">
          <span>Subtotal productos</span>
          <span>${subtotal.toLocaleString('es-CO')}</span>
        </div>
        <div className="flex justify-between">
          <span>Envío</span>
          <span>${shippingOption.price.toLocaleString('es-CO')}</span>
        </div>
        <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-700">
          <span>Total final</span>
          <span>${finalTotal.toLocaleString('es-CO')}</span>
        </div>
      </div>
    </div>
  )
}