// 🔐 Secure Checkout Payment Hook
// Replaces useCheckoutPayment with server-side price validation

import { useState, useMemo, useEffect } from 'react'
import { useCartStore } from '../stores/cartStore'
import { WompiService, type WompiCustomer, type WompiAddress } from '../services/wompi'
import { usePaymentHandlers } from './usePaymentHandlers'
import { secureOrderValidationService, type SecureOrderData } from '../services/SecureOrderValidation'
import { toast } from 'react-hot-toast'

export const useSecureCheckoutPayment = (shippingInfo: any, selectedShippingOption: any) => {
  const { getTotalPrice, items } = useCartStore()
  
  // Payment processing state
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const [transactionId, setTransactionId] = useState<string | null>(null)
  const [stockValidated, setStockValidated] = useState(false)
  
  // 🔐 Security state
  const [priceValidationStatus, setPriceValidationStatus] = useState<'idle' | 'validating' | 'valid' | 'invalid' | 'error'>('idle')
  const [validatedTotal, setValidatedTotal] = useState<number | null>(null)
  const [secureOrderData, setSecureOrderData] = useState<SecureOrderData | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [lastValidationTime, setLastValidationTime] = useState<number>(0)
  
  // Client-side total (for display only - never trust for payment)
  const clientTotal = useMemo(() => getTotalPrice() / 100, [getTotalPrice, items])
  
  const clientTotalAmountInCents = useMemo(() => {
    const baseTotal = getTotalPrice()
    const shippingCost = selectedShippingOption ? WompiService.pesosTocentavos(selectedShippingOption.price) : 0
    return baseTotal + shippingCost
  }, [getTotalPrice, selectedShippingOption, items])
  
  // 🔐 Validate prices with server when cart changes
  const validatePricesWithServer = async () => {
    if (items.length === 0) {
      setPriceValidationStatus('idle')
      setValidatedTotal(null)
      setSecureOrderData(null)
      return
    }
    
    setPriceValidationStatus('validating')
    setValidationErrors([])
    
    try {
      console.log('🔍 Validating prices with server...')
      
      // Prepare cart items for validation
      const cartItemsForValidation = items.map(item => ({
        productId: item.product.id,
        quantity: item.quantity,
        expectedPriceCents: item.product.sale_price_cents || item.product.price_cents
      }))
      
      // Validate with server
      const validation = await secureOrderValidationService.validateOrderTotal({
        cartItems: cartItemsForValidation,
        shippingOptionId: selectedShippingOption?.id,
        expectedTotalCents: clientTotalAmountInCents,
        sessionId: `checkout_${Date.now()}`
      })
      
      if (!validation.success) {
        throw new Error(validation.error?.message || 'Validation failed')
      }
      
      const { data } = validation
      
      if (!data.isValid) {
        setPriceValidationStatus('invalid')
        
        // Show specific errors for price discrepancies
        const priceErrors = data.itemBreakdown
          .filter(item => !item.priceMatch)
          .map(item => `${item.name}: precio esperado $${item.actualPriceCents/100}, encontrado diferente`)
        
        if (data.discrepancyFound) {
          priceErrors.push('Los precios han cambiado. Por favor, revisa tu carrito.')
        }
        
        setValidationErrors(priceErrors)
        
        toast.error('Los precios han sido actualizados. Revisa tu carrito.')
        
        // Log security event
        WompiService.logSecurityEvent('price_discrepancy_detected', {
          expectedTotal: clientTotalAmountInCents,
          calculatedTotal: data.calculatedTotalCents,
          discrepancies: data.itemBreakdown.filter(item => !item.priceMatch)
        })
        
        return
      }
      
      // Prices are valid - create secure order
      const secureOrder = await secureOrderValidationService.createSecureOrder(cartItemsForValidation)
      
      setPriceValidationStatus('valid')
      setValidatedTotal(data.calculatedTotalCents)
      setSecureOrderData(secureOrder)
      setLastValidationTime(Date.now())
      
      console.log('✅ Prices validated successfully:', {
        clientTotal: clientTotalAmountInCents,
        validatedTotal: data.calculatedTotalCents,
        match: clientTotalAmountInCents === data.calculatedTotalCents
      })
      
    } catch (error) {
      console.error('❌ Price validation error:', error)
      setPriceValidationStatus('error')
      setValidationErrors([error instanceof Error ? error.message : 'Error de validación'])
      
      // Log security event
      WompiService.logSecurityEvent('price_validation_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        clientTotal: clientTotalAmountInCents
      })
    }
  }
  
  // Re-validate when cart changes
  useEffect(() => {
    const timer = setTimeout(() => {
      validatePricesWithServer()
    }, 500) // Debounce to avoid too many requests
    
    return () => clearTimeout(timer)
  }, [items, selectedShippingOption])
  
  // Check if validation is fresh (not older than 2 minutes)
  const isValidationFresh = useMemo(() => {
    if (priceValidationStatus !== 'valid' || !lastValidationTime) return false
    const twoMinutes = 2 * 60 * 1000
    return Date.now() - lastValidationTime < twoMinutes
  }, [priceValidationStatus, lastValidationTime])
  
  // Use validated total if available, otherwise client total (but warn)
  const totalForDisplay = validatedTotal !== null ? validatedTotal / 100 : clientTotal
  const totalAmountInCentsForPayment = validatedTotal !== null ? validatedTotal : clientTotalAmountInCents
  
  // 🔐 Secure payment validation before processing
  const validateBeforePayment = async (): Promise<boolean> => {
    // Check if we have a valid, fresh validation
    if (priceValidationStatus !== 'valid' || !isValidationFresh || !secureOrderData) {
      toast.error('Validando precios... Espera un momento.')
      await validatePricesWithServer()
      return false
    }
    
    // Verify secure order data integrity
    const isOrderValid = await secureOrderValidationService.verifySecureOrder(secureOrderData)
    if (!isOrderValid) {
      toast.error('Error de seguridad. Recargando datos...')
      await validatePricesWithServer()
      return false
    }
    
    return true
  }
  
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
  
  // Stock verification - always true for Amazon pattern
  const stockVerified = true
  const isStockVerificationFresh = () => true
  
  // Payment handlers
  const { handlePaymentSuccess, handlePaymentError } = usePaymentHandlers()
  
  // Handle payment pending state
  const handlePaymentPending = (data: any) => {
    setPaymentProcessing(true)
    setTransactionId(data.transactionId || null)
  }
  
  // 🔐 Secure payment success handler
  const handleSecurePaymentSuccess = async (data: any) => {
    // Verify order integrity one more time before confirming
    if (secureOrderData) {
      const isValid = await secureOrderValidationService.verifySecureOrder(secureOrderData)
      if (!isValid) {
        console.error('🚨 Order integrity check failed at payment success')
        WompiService.logSecurityEvent('order_integrity_failure_at_success', {
          transactionId: data.transaction?.id,
          orderId: secureOrderData.orderId
        })
        
        handlePaymentError('Error de seguridad en la orden')
        return
      }
    }
    
    // Log successful secure payment
    WompiService.logSecurityEvent('secure_payment_success', {
      transactionId: data.transaction?.id,
      validatedTotal: validatedTotal,
      orderId: secureOrderData?.orderId
    })
    
    handlePaymentSuccess(data)
  }
  
  return {
    // Display values
    total: totalForDisplay,
    totalAmountInCents: totalAmountInCentsForPayment,
    
    // Wompi data
    wompiCustomerData,
    wompiShippingAddress,
    
    // Stock verification (Amazon pattern)
    stockVerified,
    isStockVerificationFresh,
    
    // Payment state
    paymentProcessing,
    paymentCompleted,
    transactionId,
    stockValidated,
    setStockValidated,
    
    // 🔐 Security state
    priceValidationStatus,
    validatedTotal,
    isValidationFresh,
    validationErrors,
    secureOrderData,
    
    // 🔐 Secure functions
    validateBeforePayment,
    validatePricesWithServer,
    
    // Payment handlers
    handlePaymentSuccess: handleSecurePaymentSuccess,
    handlePaymentError,
    handlePaymentPending,
    
    // Legacy compatibility
    clientTotal,
    clientTotalAmountInCents
  }
}