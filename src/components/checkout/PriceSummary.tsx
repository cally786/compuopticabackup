import React from 'react'

interface PriceSummaryProps {
  subtotal: number
}

export const PriceSummary: React.FC<PriceSummaryProps> = ({ subtotal }) => (
  <div className="border-t border-gray-200 pt-3 space-y-2">
    <div className="flex justify-between text-sm">
      <span className="text-gray-600">Subtotal</span>
      <span className="text-gray-900">${subtotal.toLocaleString('es-CO')}</span>
    </div>
    <div className="flex justify-between text-lg font-semibold pt-2 border-t border-gray-200">
      <span className="text-gray-900">Total productos</span>
      <span className="text-gray-900">${subtotal.toLocaleString('es-CO')}</span>
    </div>
  </div>
)
