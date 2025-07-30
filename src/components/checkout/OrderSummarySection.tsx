import React from 'react'
import { SiigoStockVerification } from '../features/SiigoStockVerification'
import { CartSummary } from './CartSummary'
import { OrderNotes } from './OrderNotes'
import { CheckoutTotals } from './CheckoutTotals'

interface OrderSummarySectionProps {
  orderNotes: string | null | undefined
  total: number
  selectedShippingOption: any
  setStockValidated: (validated: boolean) => void
}

export const OrderSummarySection: React.FC<OrderSummarySectionProps> = ({
  orderNotes,
  total,
  selectedShippingOption,
  setStockValidated
}) => (
  <div className="space-y-4">
    <CartSummary />
    
    <SiigoStockVerification
      onStockVerified={setStockValidated}
      className="mb-4"
    />

    <OrderNotes orderNotes={orderNotes} />

    <CheckoutTotals 
      subtotal={total} 
      shippingOption={selectedShippingOption} 
    />
  </div>
)