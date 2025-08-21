import React from 'react'
import { useCheckoutStore } from '../../stores/checkoutStore'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'

interface PaymentRequirementsProps {
  acceptTerms: boolean
  acceptPrivacy: boolean
  stockVerified: boolean
  isStockVerificationFresh: () => boolean
}

export const PaymentRequirements: React.FC<PaymentRequirementsProps> = ({
  acceptTerms,
  acceptPrivacy,
  stockVerified,
  isStockVerificationFresh
}) => {
  const requirements = []
  const { paymentInfo } = useCheckoutStore()

  if (!acceptTerms) {
    requirements.push('• Debes aceptar los términos y condiciones')
  }
  if (!acceptPrivacy) {
    requirements.push('• Debes aceptar la política de privacidad')
  }
  // SIIGO stock verification disabled
  if (!paymentInfo.method) {
    requirements.push('• Debes seleccionar un método de pago')
  }

  if (requirements.length === 0) return null

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
        <div>
          <h4 className="text-sm font-medium text-yellow-900">
            Requisitos para proceder al pago
          </h4>
          <div className="text-sm text-yellow-700 mt-1 space-y-1">
            {requirements.map((requirement, index) => (
              <p key={index}>{requirement}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
