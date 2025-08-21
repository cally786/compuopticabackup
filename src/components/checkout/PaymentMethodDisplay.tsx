import React from 'react'

interface PaymentMethodDisplayProps {
  paymentInfo: {
    method?: string
    cardInfo?: {
      number?: string
      holderName?: string
      installments?: number
    }
    bankInfo?: {
      bank?: string
      accountType?: 'savings' | 'current'
    }
    digitalWalletInfo?: {
      phone?: string
    }
  }
}

export const PaymentMethodDisplay: React.FC<PaymentMethodDisplayProps> = ({ paymentInfo }) => {
  const formatPaymentMethod = (method: string) => {
    const methods = {
      credit_card: 'Tarjeta de crédito',
      debit_card: 'Tarjeta débito',
      pse: 'PSE - Pagos Seguros en Línea',
      nequi: 'Nequi',
      daviplata: 'DaviPlata',
      cash_on_delivery: 'Pago contra entrega'
    }
    return methods[method as keyof typeof methods] || method
  }

  if (!paymentInfo.method) return null

  return (
    <div className="space-y-2">
      <p className="font-medium">
        {formatPaymentMethod(paymentInfo.method)}
      </p>
      
      {(paymentInfo.method === 'credit_card' || paymentInfo.method === 'debit_card') && paymentInfo.cardInfo && (
        <div className="text-xs space-y-1">
          <p>**** **** **** {paymentInfo.cardInfo.number?.slice(-4)}</p>
          <p>{paymentInfo.cardInfo.holderName}</p>
          {paymentInfo.method === 'credit_card' && (
            <p>{paymentInfo.cardInfo.installments} cuota{paymentInfo.cardInfo.installments !== 1 ? 's' : ''}</p>
          )}
        </div>
      )}
      
      {paymentInfo.method === 'pse' && paymentInfo.bankInfo && (
        <div className="text-xs">
          <p>{paymentInfo.bankInfo.bank}</p>
          <p>{paymentInfo.bankInfo.accountType === 'savings' ? 'Ahorros' : 'Corriente'}</p>
        </div>
      )}
      
      {(paymentInfo.method === 'nequi' || paymentInfo.method === 'daviplata') && paymentInfo.digitalWalletInfo && (
        <p className="text-xs">{paymentInfo.digitalWalletInfo.phone}</p>
      )}
    </div>
  )
}