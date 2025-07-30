import React from 'react'
import { useCheckoutStore } from '../../stores/checkoutStore'
import { useCheckoutPayment } from '../../hooks/useCheckoutPayment'
import {
  TermsAndConditions,
  PaymentProcessingStatus,
  SecurityInfo,
  PaymentRequirements,
  ValidationErrors,
  PaymentSection,
  OrderInformationSection,
  OrderSummarySection
} from '../checkout'

export const CheckoutReview: React.FC = () => {
  const {
    shippingInfo,
    billingInfo,
    paymentInfo,
    selectedShippingOption,
    orderNotes,
    acceptTerms,
    acceptPrivacy,
    subscribeNewsletter,
    errors,
    isLoading,
    setCurrentStep,
    setAcceptTerms,
    setAcceptPrivacy,
    setSubscribeNewsletter,
    createOrder
  } = useCheckoutStore()
  
  const {
    total,
    totalAmountInCents,
    wompiCustomerData,
    wompiShippingAddress,
    stockVerified,
    isStockVerificationFresh,
    paymentProcessing,
    paymentCompleted,
    transactionId,
    stockValidated,
    setStockValidated,
    handlePaymentSuccess,
    handlePaymentError,
    handlePaymentPending
  } = useCheckoutPayment(shippingInfo, selectedShippingOption)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Confirmar pedido
        </h2>
        <p className="text-sm text-gray-600">
          Revisa toda la información antes de finalizar tu compra
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OrderInformationSection
          shippingInfo={shippingInfo}
          billingInfo={billingInfo}
          paymentInfo={paymentInfo}
          selectedShippingOption={selectedShippingOption}
          setCurrentStep={setCurrentStep}
        />
        
        <OrderSummarySection
          orderNotes={orderNotes}
          total={total}
          selectedShippingOption={selectedShippingOption}
          setStockValidated={setStockValidated}
        />
      </div>

      <TermsAndConditions
        acceptTerms={acceptTerms}
        acceptPrivacy={acceptPrivacy}
        subscribeNewsletter={subscribeNewsletter}
        errors={errors}
        onAcceptTermsChange={setAcceptTerms}
        onAcceptPrivacyChange={setAcceptPrivacy}
        onSubscribeNewsletterChange={setSubscribeNewsletter}
      />

      <SecurityInfo />

      <PaymentProcessingStatus
        isProcessing={paymentProcessing}
        isCompleted={paymentCompleted}
        transactionId={transactionId}
      />

      {!paymentProcessing && !paymentCompleted && (
        <>
          <PaymentSection
            acceptTerms={acceptTerms}
            acceptPrivacy={acceptPrivacy}
            stockVerified={stockVerified}
            isStockVerificationFresh={isStockVerificationFresh}
            totalAmountInCents={totalAmountInCents}
            customerEmail={shippingInfo.email}
            customerData={wompiCustomerData}
            shippingAddress={wompiShippingAddress}
            handlePaymentSuccess={handlePaymentSuccess}
            handlePaymentError={handlePaymentError}
            handlePaymentPending={handlePaymentPending}
            isLoading={isLoading}
            setCurrentStep={setCurrentStep}
          />
          
          {!(acceptTerms && acceptPrivacy && stockVerified && isStockVerificationFresh()) && (
            <PaymentRequirements
              acceptTerms={acceptTerms}
              acceptPrivacy={acceptPrivacy}
              stockVerified={stockVerified}
              isStockVerificationFresh={isStockVerificationFresh}
            />
          )}
        </>
      )}

      <ValidationErrors errors={errors} />
    </div>
  )
}