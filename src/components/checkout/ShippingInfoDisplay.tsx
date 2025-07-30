import React from 'react'
import { formatAddress } from '../../utils/addressFormatter'

interface ShippingInfoDisplayProps {
  shippingInfo: {
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
    identificationType?: string
    identificationNumber?: string
    address?: any
    instructions?: string
  }
}

export const ShippingInfoDisplay: React.FC<ShippingInfoDisplayProps> = ({ shippingInfo }) => (
  <div className="space-y-2">
    <p>
      <strong>{shippingInfo.firstName} {shippingInfo.lastName}</strong>
    </p>
    <p>{shippingInfo.email}</p>
    <p>{shippingInfo.phone}</p>
    <p className="text-xs">
      {shippingInfo.identificationType}: {shippingInfo.identificationNumber}
    </p>
    <div className="mt-2 pt-2 border-t border-green-200">
      <p className="font-medium">Dirección:</p>
      <p>{formatAddress(shippingInfo.address)}</p>
      {shippingInfo.instructions && (
        <p className="text-xs mt-1 italic">
          Instrucciones: {shippingInfo.instructions}
        </p>
      )}
    </div>
  </div>
)