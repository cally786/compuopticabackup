/**
 * SIIGO Invoice Service - Production Ready with Mock Mode
 * 
 * CONFIGURACIÓN PARA ACTIVAR FACTURACIÓN REAL:
 * 1. Reemplazar credenciales en .env:
 *    VITE_SIIGO_USERNAME=tu_email@empresa.com
 *    VITE_SIIGO_ACCESS_KEY=tu_access_key_siigo
 *    VITE_SIIGO_ENVIRONMENT=production
 *    VITE_SIIGO_INVOICE_ENABLED=true
 * 
 * 2. Obtener Access Key en SIIGO:
 *    SIIGO Nube → Configuración → API → Generar Access Key
 * 
 * 3. Campos obligatorios según SIIGO API:
 *    - document.id: Tipo de comprobante (1 = Factura venta)
 *    - date: Fecha actual (YYYY-MM-DD)
 *    - customer.identification: Cédula o NIT del cliente
 *    - items.code: SKU del producto (debe existir en SIIGO)
 *    - items.quantity: Cantidad
 *    - items.price: Precio unitario
 *    - payments.id: Método de pago (consultar /payment-types)
 *    - payments.value: Valor total
 * 
 * 4. Para eliminar facturas de prueba:
 *    - Solo se pueden eliminar si NO tienen CUFE
 *    - Solo si NO fueron enviadas a DIAN
 *    - Usar deleteInvoice() inmediatamente después de crear
 */

// Environment helper for Vite
const getEnvVar = (key: string): string => {
  try {
    // @ts-ignore - Vite injects import.meta.env
    const val = import.meta?.env?.[key]
    if (val) return String(val)
  } catch (e) {
    console.error(`Error reading env var ${key}:`, e)
  }
  return ''
}

// SIIGO Configuration for development
export const SIIGO_DEV_CONFIG = {
  ENVIRONMENT: getEnvVar('VITE_SIIGO_ENVIRONMENT') || 'sandbox',
  USERNAME: getEnvVar('VITE_SIIGO_USERNAME') || 'sandbox@siigoapi.com',
  ACCESS_KEY: getEnvVar('VITE_SIIGO_ACCESS_KEY') || 'NDllMzI0NmEtNjExZC00NGM3LWE3OTQtMWUyNTNlZWU0ZTM0OkosU2MwLD4xQ08=',
  API_URL: getEnvVar('VITE_SIIGO_API_URL') || 'https://api.siigo.com',
  INVOICE_ENABLED: getEnvVar('VITE_SIIGO_INVOICE_ENABLED') === 'true'
} as const

// Types
interface SiigoTokenResponse {
  access_token: string
  expires_in: number
  token_type: string
  scope: string
}

interface SiigoInvoiceRequest {
  document: {
    id: number
  }
  date: string
  customer: {
    identification: string
    name: string
    email?: string
    phone?: string
  }
  seller?: number
  observations?: string
  items: Array<{
    code: string
    description: string
    quantity: number
    price: number
    warehouse?: {
      id: number
    }
    taxes?: Array<{
      id: number
      percentage: number
    }>
  }>
  payments: Array<{
    id: number
    value: number
    due_date: string
  }>
  stamp?: {
    send: boolean
  }
  mail?: {
    send: boolean
  }
}

interface SiigoInvoiceResponse {
  id: string
  document: {
    id: number
    name: string
  }
  number: number
  name: string
  date: string
  customer: {
    identification: string
    name: string
  }
  total: number
  balance: number
  status: string
}

interface InvoiceCreationResult {
  success: boolean
  invoiceId?: string
  invoiceNumber?: string
  siigoId?: string
  error?: string
  canDelete?: boolean
}

export class SiigoInvoiceService {
  private static instance: SiigoInvoiceService
  private accessToken: string | null = null
  private tokenExpiry: number = 0

  private constructor() {}

  static getInstance(): SiigoInvoiceService {
    if (!SiigoInvoiceService.instance) {
      SiigoInvoiceService.instance = new SiigoInvoiceService()
    }
    return SiigoInvoiceService.instance
  }

  /**
   * Check if we're in development/sandbox mode
   */
  static isDevelopment(): boolean {
    return SIIGO_DEV_CONFIG.ENVIRONMENT === 'sandbox' || 
           import.meta.env.DEV || 
           !SIIGO_DEV_CONFIG.INVOICE_ENABLED
  }

  /**
   * Check if invoice can be safely deleted 
   * (only if not sent to DIAN and doesn't have CUFE)
   */
  static canDeleteInvoice(invoiceStatus: string, hasCUFE: boolean): boolean {
    // Can only delete if NOT sent to DIAN and NO CUFE
    const notSentStatuses = ['draft', 'saved', 'error', 'pending']
    return notSentStatuses.includes(invoiceStatus.toLowerCase()) && !hasCUFE
  }

  /**
   * Get authentication token from SIIGO
   */
  private async getAuthToken(): Promise<string> {
    // Check if current token is still valid
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken
    }

    try {
      console.log('🔐 Getting SIIGO authentication token...')
      
      const response = await fetch(`${SIIGO_DEV_CONFIG.API_URL}/auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Partner-Id': 'CompuOptica-Ecommerce'
        },
        body: JSON.stringify({
          username: SIIGO_DEV_CONFIG.USERNAME,
          access_key: SIIGO_DEV_CONFIG.ACCESS_KEY
        })
      })

      if (!response.ok) {
        throw new Error(`SIIGO Auth failed: ${response.status} ${response.statusText}`)
      }

      const tokenData: SiigoTokenResponse = await response.json()
      
      this.accessToken = tokenData.access_token
      this.tokenExpiry = Date.now() + (tokenData.expires_in * 1000) - 300000 // 5 min buffer

      console.log('✅ SIIGO authentication successful')
      return this.accessToken

    } catch (error) {
      console.error('❌ SIIGO authentication failed:', error)
      throw new Error(`Error al autenticar con SIIGO: ${error instanceof Error ? error.message : 'Error desconocido'}`)
    }
  }

  /**
   * Create invoice in SIIGO (development mode)
   */
  async createInvoice(invoiceData: {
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
  }): Promise<InvoiceCreationResult> {
    
    // Log detailed information about what would be sent to SIIGO
    console.log('\n🧾 ========== SIIGO INVOICE CREATION ==========')
    console.log('🔧 Environment:', SIIGO_DEV_CONFIG.ENVIRONMENT)
    console.log('✅ Invoice Enabled:', SIIGO_DEV_CONFIG.INVOICE_ENABLED)
    console.log('👤 SIIGO Username:', SIIGO_DEV_CONFIG.USERNAME)
    console.log('🔑 Has Access Key:', SIIGO_DEV_CONFIG.ACCESS_KEY ? 'YES' : 'NO')
    
    // Prepare the exact payload that would be sent to SIIGO API
    const siigoPayload = {
      document: {
        id: 1 // 1 = Factura de venta
      },
      date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      customer: {
        identification: invoiceData.customer.identification,
        // Si el cliente no existe en SIIGO, se puede crear automáticamente:
        // person_type: "Person", // o "Company"
        // id_type: "13", // 13 = Cédula, 31 = NIT
        // name: invoiceData.customer.name,
        // address: { ... },
        // phones: [ ... ],
        // contacts: [ ... ]
      },
      observations: invoiceData.notes || `Pedido CompuÓptica #${invoiceData.orderId}`,
      items: invoiceData.items.map(item => ({
        code: item.code, // DEBE existir en inventario SIIGO
        description: item.description,
        quantity: item.quantity,
        price: item.price,
        taxes: [{
          id: 13156 // IVA 19% - consultar /taxes para obtener IDs reales
        }]
      })),
      payments: [{
        id: 5636, // Pago online - consultar /payment-types para obtener IDs reales
        value: invoiceData.total,
        due_date: new Date().toISOString().split('T')[0]
      }],
      stamp: {
        send: false // true para enviar a DIAN automáticamente
      },
      mail: {
        send: false // true para enviar por email al cliente
      }
    }
    
    console.log('\n📋 PAYLOAD QUE SE ENVIARÍA A SIIGO:')
    console.log(JSON.stringify(siigoPayload, null, 2))
    
    console.log('\n🔄 API CALL QUE SE HARÍA:')
    console.log('POST', `${SIIGO_DEV_CONFIG.API_URL}/invoices`)
    console.log('Headers:')
    console.log('  Content-Type: application/json')
    console.log('  Authorization: Bearer [TOKEN_FROM_AUTH]')
    console.log('  Partner-Id: CompuOptica-Ecommerce')
    
    // If not enabled or in development, return mock success
    if (!SIIGO_DEV_CONFIG.INVOICE_ENABLED || SiigoInvoiceService.isDevelopment()) {
      console.log('\n🎭 MODO MOCK - Factura NO enviada a SIIGO real')
      console.log('   Para activar: VITE_SIIGO_INVOICE_ENABLED=true + credenciales reales')
      console.log('=====================================\n')
      
      return {
        success: true,
        invoiceId: `MOCK-${Date.now()}`,
        invoiceNumber: `FAC-MOCK-${Math.floor(Math.random() * 9999).toString().padStart(4, '0')}`,
        siigoId: `siigo-mock-${invoiceData.orderId}`,
        canDelete: true
      }
    }

    try {
      const token = await this.getAuthToken()
      
      // Prepare invoice request para facturación electrónica
      const invoiceRequest: SiigoInvoiceRequest = {
        document: {
          id: 1 // Factura de venta - usar ID más común
        },
        date: new Date().toISOString().split('T')[0],
        customer: {
          identification: invoiceData.customer.identification,
          name: invoiceData.customer.name,
          email: invoiceData.customer.email,
          phone: invoiceData.customer.phone
        },
        observations: invoiceData.notes || `Venta CompuÓptica - Pedido #${invoiceData.orderId} - Ecommerce`,
        items: invoiceData.items.map(item => ({
          code: item.code,
          description: item.description,
          quantity: item.quantity,
          price: item.price,
          // Solo agregar warehouse si está configurado
          ...(SIIGO_DEV_CONFIG.ENVIRONMENT === 'production' && {
            warehouse: {
              id: 1 // Usar bodega principal ID 1 (más común)
            }
          }),
          taxes: [{
            id: 1, // IVA - usar ID más común
            percentage: 19
          }]
        })),
        payments: [{
          id: 1, // Forma de pago - usar ID más común  
          value: invoiceData.total,
          due_date: new Date().toISOString().split('T')[0]
        }],
        // Configuración para facturación electrónica
        stamp: {
          send: false // Para pruebas: NO enviar automáticamente a DIAN
        },
        mail: {
          send: true // SÍ enviar por email al cliente
        }
      }

      console.log('📝 Creating SIIGO invoice...', invoiceRequest)

      const response = await fetch(`${SIIGO_DEV_CONFIG.API_URL}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Partner-Id': 'CompuOptica-Ecommerce'
        },
        body: JSON.stringify(invoiceRequest)
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`SIIGO API Error: ${response.status} - ${errorText}`)
      }

      const invoice: SiigoInvoiceResponse = await response.json()

      console.log('✅ SIIGO invoice created successfully:', invoice)

      return {
        success: true,
        invoiceId: invoice.id,
        invoiceNumber: invoice.number.toString(),
        siigoId: invoice.id,
        canDelete: true // En sandbox se puede eliminar
      }

    } catch (error) {
      console.error('❌ SIIGO invoice creation failed:', error)
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido al crear factura'
      }
    }
  }

  /**
   * Delete invoice (only works in sandbox)
   */
  async deleteInvoice(invoiceId: string): Promise<{ success: boolean; error?: string }> {
    if (!SiigoInvoiceService.isDevelopment()) {
      return {
        success: false,
        error: 'Delete only available in development mode'
      }
    }

    try {
      const token = await this.getAuthToken()

      console.log(`🗑️ Deleting SIIGO invoice: ${invoiceId}`)

      const response = await fetch(`${SIIGO_DEV_CONFIG.API_URL}/invoices/${invoiceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Partner-Id': 'CompuOptica-Dev'
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Delete failed: ${response.status} - ${errorText}`)
      }

      console.log('✅ SIIGO invoice deleted successfully')
      
      return { success: true }

    } catch (error) {
      console.error('❌ SIIGO invoice deletion failed:', error)
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al eliminar factura'
      }
    }
  }

  /**
   * Annul invoice (alternative to delete)
   */
  async annulInvoice(invoiceId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const token = await this.getAuthToken()

      console.log(`🚫 Annulling SIIGO invoice: ${invoiceId}`)

      const response = await fetch(`${SIIGO_DEV_CONFIG.API_URL}/invoices/${invoiceId}/annul`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Partner-Id': 'CompuOptica-Dev'
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Annul failed: ${response.status} - ${errorText}`)
      }

      console.log('✅ SIIGO invoice annulled successfully')
      
      return { success: true }

    } catch (error) {
      console.error('❌ SIIGO invoice annul failed:', error)
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al anular factura'
      }
    }
  }

  /**
   * Get invoice status
   */
  async getInvoiceStatus(invoiceId: string): Promise<{
    success: boolean
    status?: string
    canDelete?: boolean
    canAnnul?: boolean
    error?: string
  }> {
    try {
      const token = await this.getAuthToken()

      const response = await fetch(`${SIIGO_DEV_CONFIG.API_URL}/invoices/${invoiceId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Partner-Id': 'CompuOptica-Dev'
        }
      })

      if (!response.ok) {
        throw new Error(`Failed to get invoice: ${response.status}`)
      }

      const invoice: SiigoInvoiceResponse = await response.json()

      const canDelete = SiigoInvoiceService.isDevelopment() && 
                       !invoice.status.includes('CUFE') && 
                       !invoice.status.includes('DIAN')

      const canAnnul = !invoice.status.includes('CUFE') && 
                      !invoice.status.includes('DIAN')

      return {
        success: true,
        status: invoice.status,
        canDelete,
        canAnnul
      }

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al consultar factura'
      }
    }
  }
}

export default SiigoInvoiceService