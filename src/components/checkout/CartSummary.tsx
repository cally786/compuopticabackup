import React, { useMemo } from 'react'
import { ShoppingBagIcon } from '@heroicons/react/24/outline'
import { useCartStore } from '../../stores/cartStore'
import { OrderItem } from './OrderItem'
import { PriceSummary } from './PriceSummary'

export const CartSummary: React.FC = () => {
  const { items, getSubtotal, getTax, getTotalPrice } = useCartStore()
  
  const { subtotal, tax, total } = useMemo(() => ({
    subtotal: getSubtotal() / 100,
    tax: getTax() / 100,
    total: getTotalPrice() / 100
  }), [getSubtotal, getTax, getTotalPrice])

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
      <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
        <ShoppingBagIcon className="w-5 h-5" />
        Resumen del pedido
      </h3>
      
      <div className="space-y-3 mb-4">
        {items.map((item) => (
          <OrderItem key={`${item.product.id}-${item.addedAt}`} item={item} />
        ))}
      </div>

      <PriceSummary subtotal={subtotal} tax={tax} total={total} />
    </div>
  )
}