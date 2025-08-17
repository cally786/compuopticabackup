import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { WompiPaymentService } from '../services/wompiPayments'
import { useSiigoInvoiceOnly } from './useSiigoInvoiceOnly'
import { useCheckoutStore } from '../stores/checkoutStore'
import { useCartStore } from '../stores/cartStore'
import { stockReservationService } from '../services/StockReservationService'

export const usePaymentHandlers = () => {
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const [transactionId, setTransactionId] = useState<string | null>(null)

  const { createSiigoInvoice } = useSiigoInvoiceOnly()
  const { createOrder, shippingInfo } = useCheckoutStore()
  const { items } = useCartStore()

  const handlePaymentSuccess = async (data: any) => {
    console.error('🔥 HANDLE PAYMENT SUCCESS STARTED')
    setPaymentProcessing(true)
    
    try {
      console.error('🔥 EXTRACTING TRANSACTION DATA')
      const { transaction } = data
      setTransactionId(transaction.id)
      
      console.error('💳 PAYMENT SUCCESS DATA:', transaction)
      
      // Try to verify payment with Wompi API
      console.error('🔥 STARTING PAYMENT VERIFICATION')
      let confirmation
      try {
        confirmation = await WompiPaymentService.confirmPayment(
          transaction.id, 
          transaction.reference
        )
        console.error('🔥 PAYMENT VERIFICATION SUCCESS:', confirmation)
      } catch (verificationError) {
        console.error('⚠️ Frontend verification failed (CORS/Auth), proceeding with transaction data:', verificationError)
        // If verification fails due to CORS, use transaction data from widget
        confirmation = {
          success: transaction.status === 'APPROVED',
          data: transaction,
          message: transaction.status === 'APPROVED' ? 'Payment approved by widget' : 'Payment not approved'
        }
        console.error('🔥 USING FALLBACK CONFIRMATION:', confirmation)
      }
      
      if (confirmation.success) {
        // Create order after successful payment
        console.error('📝 CREATING ORDER...')
        console.error('📋 SHIPPING INFO AVAILABLE:', !!shippingInfo?.firstName)
        console.error('📋 ITEMS IN CART:', items?.length || 0)
        
        // Add timeout to createOrder to prevent hanging
        console.error('🔥 CALLING CREATE ORDER FUNCTION')
        const orderPromise = createOrder()
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Order creation timeout after 10 seconds')), 10000)
        )
        
        console.error('🔥 WAITING FOR ORDER CREATION (MAX 10 SECONDS)')
        const orderId = await Promise.race([orderPromise, timeoutPromise])
        console.error('📝 ORDER CREATION RESULT:', orderId)
        console.error('📝 ORDER CREATION RESULT TYPE:', typeof orderId)
        
        if (!orderId) {
          console.error('❌ createOrder returned null - validation failed')
          throw new Error('Error al crear la orden - datos incompletos')
        }
        
        if (orderId) {
          console.error('✅ ORDER ID EXISTS:', orderId)
          console.error('🔥 STARTING STOCK RESERVATION COMMIT')
          // Commit payment reservations (convert to actual sales)
          try {
            const reservationsJson = sessionStorage.getItem('payment_reservations')
            if (reservationsJson) {
              console.error('🔥 FOUND PAYMENT RESERVATIONS TO COMMIT')
              const reservationIds: string[] = JSON.parse(reservationsJson)
              console.error('🔥 COMMITTING RESERVATIONS:', reservationIds)
              const commitResult = await stockReservationService.commitPaymentReservations(reservationIds)
              console.error('✅ PAYMENT RESERVATIONS COMMIT RESULT:', commitResult)
              
              if (commitResult.success) {
                console.error('✅ STOCK SHOULD NOW BE REDUCED FOR PRODUCTS IN ORDER')
                // Clear reservations immediately after successful commit
                sessionStorage.removeItem('payment_reservations')
                console.error('🔥 CLEARED PAYMENT RESERVATIONS FROM SESSION AFTER COMMIT')
              } else {
                console.error('❌ STOCK COMMIT FAILED - STOCK NOT REDUCED')
              }
            } else {
              console.error('🔥 NO PAYMENT RESERVATIONS FOUND')
            }
          } catch (commitError) {
            console.error('❌ ERROR COMMITTING PAYMENT RESERVATIONS:', commitError)
            // Continue with order processing even if stock commit fails
            // Don't clear reservations on error - they can be released later
          }
          
          // Show immediate success and start redirect - don't wait for SIIGO
          console.error('🔥 SETTING PAYMENT COMPLETED')
          setPaymentCompleted(true)
          
          console.error('🔥 SHOWING SUCCESS TOAST')
          toast.success('¡Pago procesado exitosamente! Redirigiendo...', { 
            duration: 4000,
            icon: '✅'
          })
          
          // Start immediate redirect - don't wait for SIIGO
          console.error('🎯 STARTING IMMEDIATE REDIRECT TO ORDER CONFIRMATION:', {
            orderId,
            transactionId: transaction.id
          })
          
          // Redirect immediately - SIIGO invoice creation in background
          const redirectUrl = `/order-confirmation/${orderId}?transaction=${transaction.id}`
          console.error('🔀 IMMEDIATE REDIRECT URL:', redirectUrl)
          
          console.error('🔥 SETTING TIMEOUT FOR REDIRECT (500ms)')
          setTimeout(() => {
            console.error('🔀 REDIRECTING NOW...')
            window.location.href = redirectUrl
          }, 500)
          
          // Create SIIGO invoice in background (non-blocking)
          console.log('🧾 Creating SIIGO invoice in background...')
          
          // Prepare invoice data
          const invoiceData = {
            orderId,
            transactionId: transaction.id,
            customer: {
              identification: shippingInfo.identificationNumber || shippingInfo.email || transaction.id,
              name: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
              email: shippingInfo.email,
              phone: shippingInfo.phone
            },
            items: items.map(item => ({
              code: item.product.sku || item.product.id,
              description: item.product.name,
              quantity: item.quantity,
              price: Math.round((item.product.sale_price_cents || item.product.price_cents) / 100)
            })),
            total: Math.round(items.reduce((sum, item) => 
              sum + ((item.product.sale_price_cents || item.product.price_cents) * item.quantity), 0) / 100),
            notes: `Pedido web CompuÓptica #${orderId} - Transacción Wompi: ${transaction.id}`
          }

          Promise.race([
            createSiigoInvoice(orderId, transaction.id, invoiceData),
            new Promise((_, reject) => setTimeout(() => reject(new Error('SIIGO timeout')), 3000))
          ]).then(invoiceResult => {
            console.log('🧾 Background SIIGO invoice result:', invoiceResult)
            if (invoiceResult.success) {
              console.log('✅ SIIGO invoice created successfully in background')
            }
          }).catch(siigoError => {
            console.warn('⚠️ Background SIIGO invoice creation failed:', siigoError)
            // This is non-blocking - user already redirected
          })
        } else {
          throw new Error('Error al crear la orden')
        }
      } else {
        throw new Error(confirmation.message || 'Payment verification failed')
      }
      
    } catch (error: any) {
      console.error('❌ PAYMENT PROCESSING ERROR:', error)
      console.error('❌ ERROR MESSAGE:', error.message)
      console.error('❌ ERROR STACK:', error.stack)
      toast.error(`Error al procesar el pago: ${error.message || 'Error desconocido'}`)
      setPaymentProcessing(false)
      
      // Release payment reservations on payment error
      try {
        const reservationsJson = sessionStorage.getItem('payment_reservations')
        if (reservationsJson) {
          const reservationIds: string[] = JSON.parse(reservationsJson)
          await stockReservationService.releasePaymentReservations(reservationIds)
          sessionStorage.removeItem('payment_reservations')
          console.log('✅ Payment reservations released after error')
        }
      } catch (releaseError) {
        console.error('Failed to release payment reservations:', releaseError)
      }
    }
  }

  const handlePaymentError = async (error: string) => {
    toast.error(`Error en el pago: ${error}`)
    setPaymentProcessing(false)
    
    // Release payment reservations on payment error
    try {
      const reservationsJson = sessionStorage.getItem('payment_reservations')
      if (reservationsJson) {
        const reservationIds: string[] = JSON.parse(reservationsJson)
        await stockReservationService.releasePaymentReservations(reservationIds)
        sessionStorage.removeItem('payment_reservations')
        console.log('✅ Payment reservations released after payment error')
      }
      
      // Also cleanup any other expired reservations that might exist
      await stockReservationService.cleanupExpiredReservations()
      console.log('🧹 Cleaned up expired reservations after payment error')
    } catch (releaseError) {
      console.error('Failed to release payment reservations after error:', releaseError)
    }
  }

  const handlePaymentPending = async (data: any) => {
    const { transaction } = data
    setTransactionId(transaction.id)
    
    toast.loading('Pago en verificación. Te notificaremos el resultado.', {
      duration: 5000
    })
    
    // For pending payments, still create the order but with pending status
    try {
      const orderId = await createOrder()
      if (orderId) {
        // For pending payments, keep reservations active
        // They will expire automatically or be confirmed when payment is verified
        // No need to do anything special here
        setTimeout(() => {
          window.location.href = `/order-confirmation/${orderId}?transaction=${transaction.id}&status=pending`
        }, 2000)
      }
    } catch (error) {
      toast.error('Error al procesar el pedido. Contacta soporte.')
    }
  }

  return {
    paymentProcessing,
    paymentCompleted,
    transactionId,
    handlePaymentSuccess,
    handlePaymentError,
    handlePaymentPending
  }
}
