import React, { memo } from 'react'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import type { CustomerAddress } from '../types'
import { CSS_CLASSES } from '../utils'

interface AddressSectionProps {
  addresses: CustomerAddress[]
}

export const AddressSection: React.FC<AddressSectionProps> = memo(({ addresses }) => {
  return (
    <div className={CSS_CLASSES.card}>
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Mis Direcciones</h2>
            <p className="text-gray-600">Administra tus direcciones de envío y facturación</p>
          </div>
          <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
            <PlusIcon className="h-4 w-4" />
            <span>Agregar Dirección</span>
          </button>
        </div>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {addresses.map((address) => (
            <AddressCard key={address.id} address={address} />
          ))}
        </div>
      </div>
    </div>
  )
})

interface AddressCardProps {
  address: CustomerAddress
}

const AddressCard: React.FC<AddressCardProps> = ({ address }) => {
  const getAddressTypeBadge = (type: CustomerAddress['type']) => {
    return type === 'billing' 
      ? `px-2 py-1 rounded-full text-xs font-medium ${CSS_CLASSES.badge.billing}`
      : `px-2 py-1 rounded-full text-xs font-medium ${CSS_CLASSES.badge.shipping}`
  }

  const getAddressTypeLabel = (type: CustomerAddress['type']) => {
    return type === 'billing' ? 'Facturación' : 'Envío'
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <span className={getAddressTypeBadge(address.type)}>
            {getAddressTypeLabel(address.type)}
          </span>
          {address.isDefault && (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${CSS_CLASSES.badge.default}`}>
              Predeterminada
            </span>
          )}
        </div>
        <div className="flex space-x-2">
          <button className="text-gray-400 hover:text-gray-600">
            <PencilIcon className="h-4 w-4" />
          </button>
          <button className="text-red-400 hover:text-red-600">
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="space-y-1 text-sm text-gray-900">
        <p className="font-medium">{address.firstName} {address.lastName}</p>
        <p>{address.street}</p>
        <p>{address.city}, {address.department}</p>
        <p>{address.zipCode}</p>
        <p>{address.phone}</p>
      </div>
    </div>
  )
}