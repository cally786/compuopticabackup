import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { WompiPaymentService } from '../services/wompiPayments'
import { useSiigoCheckout } from './useSiigoCheckout'
import { useCheckoutStore } from '../stores/checkoutStore'

export const usePaymentHandlers = () => {
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const [transactionId, setTransactionId] = useState<string | null>(null)

  const { createSiigoInvoice } = useSiigoCheckout()
  const { createOrder } = useCheckoutStore()

  const handlePaymentSuccess = async (data: any) => {
    setPaymentProcessing(true)
    
    try {
      const { transaction } = data
      setTransactionId(transaction.id)
      
      // Verify payment with Wompi API
      const confirmation = await WompiPaymentService.confirmPayment(
        transaction.id, 
        transaction.reference
      )
      
      if (confirmation.success) {
        // Create order after successful payment
        const orderId = await createOrder()
        
        if (orderId) {
          // Create invoice in SIIGO after successful order creation
          const invoiceResult = await createSiigoInvoice(orderId, transaction.id)
          
          setPaymentCompleted(true)
          
          if (invoiceResult.success) {
            toast.success('¡Pago procesado y factura creada exitosamente!')
          } else {
            toast.success('¡Pago procesado exitosamente!')
            toast.error('Nota: La factura se procesará manualmente')
            // Invoice creation failed - handled gracefully for user
          }
          
          // Redirect to order confirmation with transaction and invoice info
          const invoiceParam = invoiceResult.success 
            ? `&invoice=${invoiceResult.siigo_invoice_id}` 
            : ''
          
          setTimeout(() => {
            window.location.href = `/order-confirmation/${orderId}?transaction=${transaction.id}${invoiceParam}`
          }, 2000)
        } else {
          throw new Error('Error al crear la orden')
        }
      } else {
        throw new Error(confirmation.message)
      }
      
    } catch (error) {
      toast.error('Error al confirmar el pago. Contacta soporte.')
      setPaymentProcessing(false)
    }
  }

  const handlePaymentError = (error: string) => {
    toast.error(`Error en el pago: ${error}`)
    setPaymentProcessing(false)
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