import React from 'react'
import { CartSummary } from './CartSummary'
import { OrderNotes } from './OrderNotes'
import { CheckoutTotals } from './CheckoutTotals'

interface OrderSummarySectionProps {
  orderNotes: string | null | undefined
  total: number
  selectedShippingOption: any
}

export const OrderSummarySection: React.FC<OrderSummarySectionProps> = ({
  orderNotes,
  total,
  selectedShippingOption
}) => (
  <div className="space-y-4">
    <CartSummary />

    <OrderNotes orderNotes={orderNotes} />

    <CheckoutTotals 
      subtotal={total} 
      shippingOption={selectedShippingOption} 
    />
  </div>
)
