import { useState, useCallback } from 'react'
import { useCartStore } from '../stores/cartStore'
import { useCheckoutStore } from '../stores/checkoutStore'
import { SiigoDirectServiceUltrathink } from '../services/siigoDirectServiceUltrathink'
import { SiigoInvoiceService } from '../services/siigoInvoiceService'
import { toast } from 'react-hot-toast'

interface StockVerificationResult {
  success: boolean
  errors: Array<{
    productCode: string
    productName: string
    requested: number
    available: number
    error: string
  }>
}

interface SiigoInvoiceResult {
  success: boolean
  siigo_invoice_id?: string
  invoice_number?: string
  error?: string
}

export const useSiigoCheckout = () => {
  const [verifyingStock, setVerifyingStock] = useState(false)
  const [creatingInvoice, setCreatingInvoice] = useState(false)
  const [stockVerified, setStockVerified] = useState(false)
  const [lastStockCheck, setLastStockCheck] = useState<Date | null>(null)

  const { items } = useCartStore()
  const { shippingInfo, billingInfo, orderNotes } = useCheckoutStore()
  
  // Get ULTRATHINK singleton instance for stock management
  const siigoService = SiigoDirectServiceUltrathink.getInstance()
  
  // Get SIIGO Invoice service for development invoicing
  const invoiceService = SiigoInvoiceService.getInstance()

  // Verify stock availability for all cart items
  const verifyStock = useCallback(async (): Promise<StockVerificationResult> => {
    if (items.length === 0) {
      return { success: true, errors: [] }
    }

    setVerifyingStock(true)
    const errors: StockVerificationResult['errors'] = []

    try {
      // Check stock for each item in parallel
      const stockChecks = items.map(async (item) => {
        try {
          const productCode = item.product.sku || item.product.id || 'UNKNOWN'

          // Generate session ID for stock reservation
          const sessionId = `checkout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          
          // Use ULTRATHINK stock verification with reservation
          const result = await siigoService.verifyStockWithReservation(
            item.product.id, 
            item.quantity, 
            sessionId
          )

          if (!result.available) {
            errors.push({
              productCode,
              productName: item.product.name,
              requested: item.quantity,
              available: result.availableStock,
              error: result.message
            })
          }

        } catch (error: any) {
          console.error(`Stock verification failed for ${item.product.name}:`, error)
          errors.push({
            productCode: item.product.sku || item.product.id || 'UNKNOWN',
            productName: item.product.name,
            requested: item.quantity,
            available: 0,
            error: error.message || 'Error al verificar disponibilidad'
          })
        }
      })

      await Promise.all(stockChecks)

      const success = errors.length === 0
      setStockVerified(success)
      setLastStockCheck(new Date())

      if (success) {
        toast.success('✅ Stock verificado - Todos los productos disponibles')
      } else {
        toast.error(`❌ ${errors.length} producto(s) con problemas de stock`)
      }

      return { success, errors }

    } catch (error: any) {
      console.error('Stock verification failed:', error)
      toast.error('Error general al verificar stock')
      return {
        success: false,
        errors: [{
          productCode: 'SYSTEM',
          productName: 'Verificación general',
          requested: 0,
          available: 0,
          error: error.message || 'Error de sistema'
        }]
      }
    } finally {
      setVerifyingStock(false)
    }
  }, [items])

  // Create invoice in SIIGO after successful payment
  const createSiigoInvoice = useCallback(async (
    orderNumber: string,
    transactionId?: string
  ): Promise<SiigoInvoiceResult> => {
    setCreatingInvoice(true)

    try {
      // Validate required data
      if (!shippingInfo.firstName || !shippingInfo.email) {
        throw new Error('Información de cliente incompleta')
      }

      if (items.length === 0) {
        throw new Error('No hay productos en el pedido')
      }

      // Prepare invoice data
      const invoiceData = {
        customer: {
          identification: shippingInfo.identificationNumber || shippingInfo.email,
          name: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
          email: shippingInfo.email,
          phone: shippingInfo.phone,
          address: shippingInfo.address ? 
            `${shippingInfo.address.street} ${shippingInfo.address.number}` : 
            undefined,
          city: shippingInfo.address?.city,
          department: shippingInfo.address?.department
        },
        items: items.map(item => {
          const productCode = item.product.sku
          if (!productCode) {
            throw new Error(`Producto ${item.product.name} sin código SKU`)
          }

          const unitPrice = Math.round((item.product.sale_price_cents || item.product.price_cents) / 100)
          const taxAmount = Math.round(unitPrice * 0.19) // 19% IVA Colombia
          const total = Math.round((unitPrice + taxAmount) * item.quantity)

          return {
            product_code: productCode,
            quantity: item.quantity,
            unit_price: unitPrice,
            tax_amount: taxAmount,
            total
          }
        }),
        payment_method: 'online',
        payment_reference: transactionId || orderNumber,
        notes: orderNotes || `Pedido web CompuÓptica #${orderNumber}`,
        order_number: orderNumber
      }

      // Calculate total
      const totalCents = items.reduce((sum, item) => {
        return sum + ((item.product.sale_price_cents || item.product.price_cents) * item.quantity)
      }, 0)
      const total = Math.round(totalCents / 100)

      // Use new SIIGO Invoice Service for development
      const result = await invoiceService.createInvoice({
        orderId: orderNumber,
        transactionId: transactionId,
        customer: {
          identification: invoiceData.customer.identification,
          name: invoiceData.customer.name,
          email: invoiceData.customer.email,
          phone: invoiceData.customer.phone
        },
        items: invoiceData.items,
        total: total,
        notes: invoiceData.notes
      })

      if (result.success) {
        toast.success('✅ Factura creada exitosamente en SIIGO')
        return {
          success: true,
          siigo_invoice_id: result.siigoId,
          invoice_number: result.invoiceNumber
        }
      } else {
        throw new Error(result.error || 'Error desconocido al crear factura')
      }

    } catch (error: any) {
      console.error('SIIGO invoice creation failed:', error)
      toast.error(`Error al crear factura: ${error.message}`)
      
      return {
        success: false,
        error: error.message
      }
    } finally {
      setCreatingInvoice(false)
    }
  }, [items, shippingInfo, billingInfo, orderNotes])

  // Check if stock verification is recent (within 5 minutes)
  const isStockVerificationFresh = useCallback((): boolean => {
    if (!lastStockCheck || !stockVerified) return false
    
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    return lastStockCheck > fiveMinutesAgo
  }, [lastStockCheck, stockVerified])

  // Get stock verification status for UI
  const getStockStatus = useCallback(() => {
    if (verifyingStock) {
      return {
        status: 'checking' as const,
        message: 'Verificando disponibilidad...',
        color: 'text-blue-600'
      }
    }

    if (!stockVerified) {
      return {
        status: 'pending' as const,
        message: 'Stock no verificado',
        color: 'text-yellow-600'
      }
    }

    if (!isStockVerificationFresh()) {
      return {
        status: 'stale' as const,
        message: 'Verificación expirada (>5 min)',
        color: 'text-orange-600'
      }
    }

    return {
      status: 'verified' as const,
      message: 'Stock verificado ✓',
      color: 'text-green-600'
    }
  }, [verifyingStock, stockVerified, isStockVerificationFresh])

  return {
    // State
    verifyingStock,
    creatingInvoice,
    stockVerified,
    lastStockCheck,
    
    // Actions
    verifyStock,
    createSiigoInvoice,
    
    // Computed
    isStockVerificationFresh,
    getStockStatus
  }
}
