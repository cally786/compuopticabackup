/**
 * Simple SIIGO Invoice Hook - Development Only
 * Separado del hook principal para evitar conflictos
 */

import { useState, useCallback } from 'react'
import { SiigoInvoiceService } from '../services/siigoInvoiceService'
import { toast } from 'react-hot-toast'

interface SiigoInvoiceResult {
  success: boolean
  siigo_invoice_id?: string
  invoice_number?: string
  error?: string
}

interface InvoiceData {
  orderId: string
  transactionId?: string
  customer: {
    identification: string
    name: string
    email?: string
    phone?: string
  }
  items: Array<{
    code: string
    description: string
    quantity: number
    price: number
  }>
  total: number
  notes?: string
}

export const useSiigoInvoiceOnly = () => {
  const [creatingInvoice, setCreatingInvoice] = useState(false)
  const invoiceService = SiigoInvoiceService.getInstance()

  const createSiigoInvoice = useCallback(async (
    orderNumber: string,
    transactionId?: string,
    invoiceData?: InvoiceData
  ): Promise<SiigoInvoiceResult> => {
    setCreatingInvoice(true)

    try {
      if (!invoiceData) {
        throw new Error('Datos de factura requeridos')
      }

      const result = await invoiceService.createInvoice({
        orderId: orderNumber,
        transactionId: transactionId,
        customer: invoiceData.customer,
        items: invoiceData.items,
        total: invoiceData.total,
        notes: invoiceData.notes
      })

      if (result.success) {
        toast.success('✅ Factura SIIGO creada exitosamente')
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
  }, [invoiceService])

  const deleteInvoice = useCallback(async (invoiceId: string) => {
    try {
      const result = await invoiceService.deleteInvoice(invoiceId)
      if (result.success) {
        toast.success('✅ Factura eliminada exitosamente')
      } else {
        toast.error(`Error: ${result.error}`)
      }
      return result
    } catch (error: any) {
      toast.error(`Error al eliminar factura: ${error.message}`)
      return { success: false, error: error.message }
    }
  }, [invoiceService])

  const annulInvoice = useCallback(async (invoiceId: string) => {
    try {
      const result = await invoiceService.annulInvoice(invoiceId)
      if (result.success) {
        toast.success('✅ Factura anulada exitosamente')
      } else {
        toast.error(`Error: ${result.error}`)
      }
      return result
    } catch (error: any) {
      toast.error(`Error al anular factura: ${error.message}`)
      return { success: false, error: error.message }
    }
  }, [invoiceService])

  return {
    creatingInvoice,
    createSiigoInvoice,
    deleteInvoice,
    annulInvoice,
    isDevelopment: SiigoInvoiceService.isDevelopment()
  }
}

export default useSiigoInvoiceOnly