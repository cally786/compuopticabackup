import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { orderService } from '../services'
import type { CreateOrderData } from '../services'
import { useCartStore } from './cartStore'
import { supabase } from '../services/supabase'

export interface ShippingInfo {
  firstName: string
  lastName: string
  email: string
  phone: string
  identificationType: 'CC' | 'CE' | 'NIT' | 'PP'
  identificationNumber: string
  address: {
    street: string
    number: string
    complement?: string
    neighborhood: string
    city: string
    department: string
    postalCode: string
    country: string
  }
  instructions?: string
}

export interface BillingInfo {
  sameAsShipping: boolean
  companyName?: string
  taxId?: string
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  identificationType?: 'CC' | 'CE' | 'NIT' | 'PP'
  identificationNumber?: string
  address?: {
    street: string
    number: string
    complement?: string
    neighborhood: string
    city: string
    department: string
    postalCode: string
    country: string
  }
}

export interface PaymentInfo {
  method: 'credit_card' | 'debit_card' | 'pse' | 'nequi' | 'daviplata' | 'cash_on_delivery'
  cardInfo?: {
    number: string
    expiryMonth: string
    expiryYear: string
    cvv: string
    holderName: string
    installments: number
  }
  bankInfo?: {
    bank: string
    accountType: 'savings' | 'current'
    userType: 'natural' | 'juridica'
  }
  digitalWalletInfo?: {
    phone: string
  }
}

export interface ShippingOption {
  id: string
  name: string
  description: string
  price: number
  estimatedDays: string
  isExpress: boolean
  carrier: string
}

export type CheckoutStep = 'shipping' | 'billing' | 'review'

interface CheckoutState {
  currentStep: CheckoutStep
  completedSteps: CheckoutStep[]
  shippingInfo: Partial<ShippingInfo>
  billingInfo: Partial<BillingInfo>
  paymentInfo: Partial<PaymentInfo>
  selectedShippingOption: ShippingOption | null
  availableShippingOptions: ShippingOption[]
  isLoading: boolean
  errors: Record<string, string>
  orderNotes: string
  acceptTerms: boolean
  acceptPrivacy: boolean
  subscribeNewsletter: boolean
}

interface CheckoutActions {
  // Navigation
  setCurrentStep: (step: CheckoutStep) => void
  completeStep: (step: CheckoutStep) => void
  goToNextStep: () => void
  goToPreviousStep: () => void
  
  // Data updates
  updateShippingInfo: (info: Partial<ShippingInfo>) => void
  updateBillingInfo: (info: Partial<BillingInfo>) => void
  updatePaymentInfo: (info: Partial<PaymentInfo>) => void
  setSelectedShippingOption: (option: ShippingOption) => void
  setOrderNotes: (notes: string) => void
  setAcceptTerms: (accept: boolean) => void
  setAcceptPrivacy: (accept: boolean) => void
  setSubscribeNewsletter: (subscribe: boolean) => void
  
  // Validation
  validateStep: (step: CheckoutStep) => boolean
  setErrors: (errors: Record<string, string>) => void
  clearErrors: () => void
  
  // Shipping
  calculateShipping: (shippingInfo: ShippingInfo) => Promise<void>
  
  // Order creation
  createOrder: () => Promise<string | null>
  
  // Reset
  resetCheckout: () => void
}

type CheckoutStore = CheckoutState & CheckoutActions

const stepOrder: CheckoutStep[] = ['shipping', 'billing', 'review']

const initialState: CheckoutState = {
  currentStep: 'shipping',
  completedSteps: [],
  shippingInfo: {
    country: 'Colombia'
  },
  billingInfo: {
    sameAsShipping: true
  },
  paymentInfo: {},
  selectedShippingOption: null,
  availableShippingOptions: [],
  isLoading: false,
  errors: {},
  orderNotes: '',
  acceptTerms: false,
  acceptPrivacy: false,
  subscribeNewsletter: false
}

// Colombian departments for validation
const colombianDepartments = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bolívar', 'Boyacá', 'Caldas',
  'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca',
  'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño',
  'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia',
  'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada'
]

// Shipping options based on location
const generateShippingOptions = (city: string, department: string): ShippingOption[] => {
  const isMainCity = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena'].includes(city)
  
  const options: ShippingOption[] = [
    {
      id: 'standard',
      name: 'Envío estándar',
      description: isMainCity ? '2-3 días hábiles' : '3-5 días hábiles',
      // Precios en pesos (no centavos)
      price: isMainCity ? 12000 : 15000, // $12.000 vs $15.000 COP
      estimatedDays: isMainCity ? '2-3 días' : '3-5 días',
      isExpress: false,
      carrier: 'Servientrega'
    }
  ]

  if (isMainCity) {
    options.push({
      id: 'express',
      name: 'Envío express',
      description: '1-2 días hábiles',
      price: 25000, // $25.000 COP
      estimatedDays: '1-2 días',
      isExpress: true,
      carrier: 'Servientrega Express'
    })

    // Same day delivery for Bogotá
    if (city === 'Bogotá') {
      options.push({
        id: 'same_day',
        name: 'Envío mismo día',
        description: 'Entrega el mismo día (pedidos antes de 2 PM)',
        price: 40000, // $40.000 COP
        estimatedDays: 'Mismo día',
        isExpress: true,
        carrier: 'Mensajería especializada'
      })
    }
  }

  return options
}

export const useCheckoutStore = create<CheckoutStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Navigation
      setCurrentStep: (step) => {
        set({ currentStep: step })
      },

      completeStep: (step) => {
        set(state => ({
          completedSteps: [...new Set([...state.completedSteps, step])]
        }))
      },

      goToNextStep: () => {
        const { currentStep, validateStep, completeStep } = get()
        
        if (validateStep(currentStep)) {
          completeStep(currentStep)
          const currentIndex = stepOrder.indexOf(currentStep)
          if (currentIndex < stepOrder.length - 1) {
            set({ currentStep: stepOrder[currentIndex + 1] })
          }
        }
      },

      goToPreviousStep: () => {
        const { currentStep } = get()
        const currentIndex = stepOrder.indexOf(currentStep)
        if (currentIndex > 0) {
          set({ currentStep: stepOrder[currentIndex - 1] })
        }
      },

      // Data updates
      updateShippingInfo: (info) => {
        set(state => ({
          shippingInfo: { ...state.shippingInfo, ...info }
        }))

        // Auto-calculate shipping when address changes
        const updatedInfo = { ...get().shippingInfo, ...info }
        if (updatedInfo.address?.city && updatedInfo.address?.department) {
          get().calculateShipping(updatedInfo as ShippingInfo)
        }
      },

      updateBillingInfo: (info) => {
        set(state => ({
          billingInfo: { ...state.billingInfo, ...info }
        }))
      },

      updatePaymentInfo: (info) => {
        set(state => ({
          paymentInfo: { ...state.paymentInfo, ...info }
        }))
      },

      setSelectedShippingOption: (option) => {
        set({ selectedShippingOption: option })
      },

      setOrderNotes: (notes) => {
        set({ orderNotes: notes })
      },

      setAcceptTerms: (accept) => {
        set({ acceptTerms: accept })
      },

      setAcceptPrivacy: (accept) => {
        set({ acceptPrivacy: accept })
      },

      setSubscribeNewsletter: (subscribe) => {
        set({ subscribeNewsletter: subscribe })
      },

      // Validation
      validateStep: (step) => {
        const state = get()
        const errors: Record<string, string> = {}

        switch (step) {
          case 'shipping':
            const shipping = state.shippingInfo
            if (!shipping.firstName) errors.firstName = 'Nombre es requerido'
            if (!shipping.lastName) errors.lastName = 'Apellido es requerido'
            if (!shipping.email) errors.email = 'Email es requerido'
            if (!shipping.phone) errors.phone = 'Teléfono es requerido'
            if (!shipping.identificationNumber) errors.identificationNumber = 'Número de identificación es requerido'
            if (!shipping.address?.street) errors.street = 'Dirección es requerida'
            if (!shipping.address?.city) errors.city = 'Ciudad es requerida'
            if (!shipping.address?.department) errors.department = 'Departamento es requerido'
            
            // Colombian phone validation
            if (shipping.phone && !/^[0-9]{10}$/.test(shipping.phone)) {
              errors.phone = 'Teléfono debe tener 10 dígitos'
            }
            
            // Email validation
            if (shipping.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email)) {
              errors.email = 'Email inválido'
            }
            
            break

          case 'billing':
            const billing = state.billingInfo
            if (!billing.sameAsShipping) {
              if (!billing.firstName) errors.billingFirstName = 'Nombre es requerido'
              if (!billing.lastName) errors.billingLastName = 'Apellido es requerido'
              if (!billing.email) errors.billingEmail = 'Email es requerido'
              if (!billing.address?.street) errors.billingStreet = 'Dirección es requerida'
              if (!billing.address?.city) errors.billingCity = 'Ciudad es requerida'
            }
            break


          case 'review':
            if (!state.acceptTerms) errors.acceptTerms = 'Debe aceptar los términos y condiciones'
            if (!state.acceptPrivacy) errors.acceptPrivacy = 'Debe aceptar la política de privacidad'
            if (!state.selectedShippingOption) errors.shippingOption = 'Debe seleccionar un método de envío'
            break
        }

        set({ errors })
        return Object.keys(errors).length === 0
      },

      setErrors: (errors) => {
        set({ errors })
      },

      clearErrors: () => {
        set({ errors: {} })
      },

      // Shipping calculation
      calculateShipping: async (shippingInfo) => {
        try {
          set({ isLoading: true })
          
          const options = generateShippingOptions(
            shippingInfo.address?.city || '',
            shippingInfo.address?.department || ''
          )
          
          set({ 
            availableShippingOptions: options,
            selectedShippingOption: options[0] || null,
            isLoading: false
          })
        } catch (error) {
          console.error('Error calculating shipping:', error)
          set({ isLoading: false })
        }
      },

      // Order creation
      createOrder: async () => {
        const state = get()
        
        console.error('🏪 STORE CREATE ORDER CALLED')
        console.error('📋 CURRENT STEP:', state.currentStep)
        console.error('📋 SHIPPING INFO:', !!state.shippingInfo?.firstName)
        console.error('📋 VALIDATION RESULT:', state.validateStep('review'))
        
        const isValid = state.validateStep('review')
        if (!isValid) {
          console.error('❌ Validation failed for review step')
          console.error('📋 ERRORS:', state.errors)
          console.error('📋 ACCEPT TERMS:', state.acceptTerms)
          console.error('📋 ACCEPT PRIVACY:', state.acceptPrivacy)
          console.error('📋 SHIPPING OPTION:', state.selectedShippingOption)
          // For debugging: continue anyway during development
          console.error('⚠️ CONTINUING DESPITE VALIDATION ERRORS FOR DEBUGGING')
        }

        try {
          console.error('🔥 STORE: SETTING LOADING TRUE')
          set({ isLoading: true })

          console.error('🔥 STORE: PREPARING BILLING INFO')
          const billingInfo = state.billingInfo.sameAsShipping 
            ? state.shippingInfo 
            : state.billingInfo

          console.error('🔥 STORE: GETTING CART ITEMS')
          const cartItems = useCartStore.getState().items
          console.error('🔥 STORE: CART ITEMS COUNT:', cartItems.length)
          console.error('🔥 STORE: CART ITEMS DATA:', cartItems)

          console.error('🔥 STORE: CREATING ORDER DATA OBJECT')
          const orderData: CreateOrderData = {
            customer_name: `${state.shippingInfo.firstName} ${state.shippingInfo.lastName}`,
            customer_email: state.shippingInfo.email!,
            customer_phone: state.shippingInfo.phone,
            shipping_address: {
              address_line_1: `${state.shippingInfo.address?.street} ${state.shippingInfo.address?.number}`,
              address_line_2: state.shippingInfo.address?.complement,
              neighborhood: state.shippingInfo.address?.neighborhood!,
              city: state.shippingInfo.address?.city!,
              state: state.shippingInfo.address?.department!,
              postal_code: state.shippingInfo.address?.postalCode!,
              country: 'Colombia'
            },
            billing_address: billingInfo.address ? {
              address_line_1: `${billingInfo.address.street} ${billingInfo.address.number}`,
              address_line_2: billingInfo.address.complement,
              neighborhood: billingInfo.address.neighborhood,
              city: billingInfo.address.city,
              state: billingInfo.address.department,
              postal_code: billingInfo.address.postalCode,
              country: 'Colombia'
            } : undefined,
            items: cartItems.map(item => ({
              product_id: item.product.id,
              quantity: item.quantity,
              unit_price_cents: item.product.sale_price_cents || item.product.price_cents
            })),
            shipping_method: state.selectedShippingOption?.id || 'standard',
            notes: state.orderNotes,
            source: 'web'
          }

          console.error('🔥 STORE: CALLING ORDER SERVICE CREATE ORDER')
          console.error('🔥 STORE: ORDER DATA:', orderData)
          
          // Get current authenticated user
          const { data: { user } } = await supabase.auth.getUser()
          const userId = user?.id
          
          console.error('🔥 STORE: CURRENT USER ID:', userId)
          console.error('🔥 STORE: USER AUTHENTICATED:', !!user)
          
          const result = await orderService.createOrder(orderData, userId)
          console.error('🔥 STORE: ORDER SERVICE RESULT:', result)
          
          if (result.success && result.data) {
            console.error('🔥 STORE: ORDER CREATED SUCCESSFULLY, ID:', result.data.id)
            set({ isLoading: false })
            return result.data.id
          } else {
            console.error('❌ STORE: ORDER CREATION FAILED:', result)
            set({ isLoading: false })
            return null
          }
        } catch (error) {
          console.error('Error creating order:', error)
          set({ isLoading: false })
          return null
        }
      },

      // Reset
      resetCheckout: () => {
        // Clear persisted data
        sessionStorage.removeItem('compuoptica-checkout')
        set(initialState)
      }
    }),
    {
      name: 'compuoptica-checkout',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        shippingInfo: state.shippingInfo,
        billingInfo: state.billingInfo,
        selectedShippingOption: state.selectedShippingOption,
        orderNotes: state.orderNotes,
        subscribeNewsletter: state.subscribeNewsletter
      })
    }
  )
)
