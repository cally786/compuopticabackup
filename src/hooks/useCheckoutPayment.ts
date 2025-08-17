import { useState, useMemo } from 'react'
import { useCartStore } from '../stores/cartStore'
import { WompiService, type WompiCustomer, type WompiAddress } from '../services/wompi'
import { usePaymentHandlers } from './usePaymentHandlers'

export const useCheckoutPayment = (shippingInfo: any, selectedShippingOption: any) => {
  const { getTotalPrice, items } = useCartStore()
  
  // Payment processing state
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const [transactionId, setTransactionId] = useState<string | null>(null)
  const [stockValidated, setStockValidated] = useState(false)
  
  // Memoized calculations
  const total = useMemo(() => getTotalPrice() / 100, [getTotalPrice, items])
  
  const totalAmountInCents = useMemo(() => {
    const baseTotal = getTotalPrice()
    const shippingCost = selectedShippingOption ? WompiService.pesosTocentavos(selectedShippingOption.price) : 0
    return baseTotal + shippingCost
  }, [getTotalPrice, selectedShippingOption, items])
  
  // Wompi customer data
  const wompiCustomerData: WompiCustomer = useMemo(() => ({
    full_name: `${shippingInfo.firstName || ''} ${shippingInfo.lastName || ''}`.trim(),
    phone_number: WompiService.formatColombianPhone(shippingInfo.phone || ''),
    legal_id: shippingInfo.identificationNumber || '',
    legal_id_type: 'CC'
  }), [shippingInfo.firstName, shippingInfo.lastName, shippingInfo.phone, shippingInfo.identificationNumber])
  
  // Wompi shipping address
  const wompiShippingAddress: WompiAddress = useMemo(() => ({
    address_line_1: `${shippingInfo.address?.street || ''} ${shippingInfo.address?.number || ''}`.trim(),
    address_line_2: shippingInfo.address?.complement || undefined,
    country: 'CO',
    region: shippingInfo.address?.department || '',
    city: shippingInfo.address?.city || '',
    postal_code: shippingInfo.address?.postalCode || undefined
  }), [shippingInfo.address])
  
  // Amazon pattern: No stock validation until payment
  const stockVerified = true
  const isStockVerificationFresh = () => true
  
  // Payment handlers
  const { handlePaymentSuccess, handlePaymentError } = usePaymentHandlers()
  
  // Handle payment pending state
  const handlePaymentPending = (data: any) => {
    setPaymentProcessing(true)
    setTransactionId(data.transactionId || null)
  }

  return {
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
  }
}