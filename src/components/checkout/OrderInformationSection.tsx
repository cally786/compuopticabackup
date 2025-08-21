import React from 'react'
import { TruckIcon, CreditCardIcon, DocumentTextIcon } from '@heroicons/react/24/outline'
import { ReviewSection } from './ReviewSection'
import { ShippingInfoDisplay } from './ShippingInfoDisplay'
import { BillingInfoDisplay } from './BillingInfoDisplay'
import { PaymentMethodDisplay } from './PaymentMethodDisplay'
import { ShippingMethodDisplay } from './ShippingMethodDisplay'

interface OrderInformationSectionProps {
  shippingInfo: any
  billingInfo: any
  paymentInfo: any
  selectedShippingOption: any
  setCurrentStep: (step: string) => void
}

export const OrderInformationSection: React.FC<OrderInformationSectionProps> = ({
  shippingInfo,
  billingInfo,
  paymentInfo,
  selectedShippingOption,
  setCurrentStep
}) => (
  <div className="space-y-4">
    {/* Shipping Information */}
    <ReviewSection
      title="Información de envío"
      icon={TruckIcon}
      onEdit={() => setCurrentStep('shipping')}
      isComplete={!!shippingInfo.firstName && !!shippingInfo.address?.city}
    >
      <ShippingInfoDisplay shippingInfo={shippingInfo} />
    </ReviewSection>

    {/* Billing Information */}
    <ReviewSection
      title="Información de facturación"
      icon={DocumentTextIcon}
      onEdit={() => setCurrentStep('billing')}
      isComplete={billingInfo.sameAsShipping || (!!billingInfo.firstName && !!billingInfo.address?.city)}
    >
      <BillingInfoDisplay billingInfo={billingInfo} />
    </ReviewSection>

    {/* Payment Information */}
    <ReviewSection
      title="Método de pago"
      icon={CreditCardIcon}
      onEdit={() => setCurrentStep('payment')}
      isComplete={!!paymentInfo.method}
    >
      <PaymentMethodDisplay paymentInfo={paymentInfo} />
    </ReviewSection>

    <ShippingMethodDisplay shippingOption={selectedShippingOption} />
  </div>
)