import React from 'react'

interface OrderNotesProps {
  orderNotes: string | null | undefined
}

export const OrderNotes: React.FC<OrderNotesProps> = ({ orderNotes }) => {
  if (!orderNotes) return null

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
      <h3 className="font-medium text-yellow-900 mb-2">
        Notas del pedido
      </h3>
      <p className="text-sm text-yellow-800">{orderNotes}</p>
    </div>
  )
}