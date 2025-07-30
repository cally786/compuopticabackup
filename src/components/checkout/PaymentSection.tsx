import React from 'react'
import { WompiWidget } from '../payment/WompiWidget'
import type { WompiCustomer, WompiAddress } from '../../services/wompi'

interface PaymentSectionProps {
  acceptTerms: boolean
  acceptPrivacy: boolean
  stockVerified: boolean
  isStockVerificationFresh: () => boolean
  totalAmountInCents: number
  customerEmail: string
  customerData: WompiCustomer
  shippingAddress: WompiAddress
  handlePaymentSuccess: (data: any) => void
  handlePaymentError: (error: any) => void
  handlePaymentPending: (data: any) => void
  isLoading: boolean
  setCurrentStep: (step: string) => void
}

export const PaymentSection: React.FC<PaymentSectionProps> = ({
  acceptTerms,
  acceptPrivacy,
  stockVerified,
  isStockVerificationFresh,
  totalAmountInCents,
  customerEmail,
  customerData,
  shippingAddress,
  handlePaymentSuccess,
  handlePaymentError,
  handlePaymentPending,
  isLoading,
  setCurrentStep
}) => {
  const canProceedPayment = acceptTerms && acceptPrivacy && stockVerified && isStockVerificationFresh()

  return (
    <>
      {/* Back button */}
      <div className="flex justify-start pt-4">
        <button
          onClick={() => setCurrentStep('payment')}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
        >
          ← Volver a método de pago
        </button>
      </div>

      {/* Wompi Payment Widget */}
      {canProceedPayment && (
        <div className="space-y-4">
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
              Proceder al Pago
            </h3>
            <WompiWidget
              amountInCents={totalAmountInCents}
              customerEmail={customerEmail}
              customerData={customerData}
              shippingAddress={shippingAddress}
              onSuccess={handlePaymentSuccess}
              onError={handlePaymentError}
              onPending={handlePaymentPending}
              disabled={isLoading}
              className="max-w-2xl mx-auto"
            />
          </div>
        </div>
      )}
    </>
  )
}