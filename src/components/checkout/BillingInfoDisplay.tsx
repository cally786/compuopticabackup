import React from 'react'
import { formatAddress } from '../../utils/addressFormatter'

interface BillingInfoDisplayProps {
  billingInfo: {
    sameAsShipping?: boolean
    firstName?: string
    lastName?: string
    email?: string
    address?: any
    companyName?: string
    taxId?: string
  }
}

export const BillingInfoDisplay: React.FC<BillingInfoDisplayProps> = ({ billingInfo }) => {
  if (billingInfo.sameAsShipping) {
    return <p>Misma información de envío</p>
  }

  return (
    <div className="space-y-2">
      <p>
        <strong>{billingInfo.firstName} {billingInfo.lastName}</strong>
      </p>
      <p>{billingInfo.email}</p>
      <p>{formatAddress(billingInfo.address)}</p>
      
      {(billingInfo.companyName || billingInfo.taxId) && (
        <div className="mt-2 pt-2 border-t border-green-200">
          <p className="font-medium">Información empresarial:</p>
          {billingInfo.companyName && <p>{billingInfo.companyName}</p>}
          {billingInfo.taxId && <p>NIT: {billingInfo.taxId}</p>}
        </div>
      )}
    </div>
  )
}