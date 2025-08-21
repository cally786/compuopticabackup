import React, { useState } from 'react'
import { 
  CreditCardIcon,
  BanknotesIcon,
  DevicePhoneMobileIcon,
  TruckIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'
import { useCheckoutStore } from '../../stores/checkoutStore'

// Colombian banks for PSE
const colombianBanks = [
  'Bancolombia',
  'Banco de Bogotá',
  'Davivienda',
  'BBVA Colombia',
  'Banco Popular',
  'Banco Falabella',
  'Banco AV Villas',
  'Banco Caja Social',
  'Banco Agrario',
  'Banco de Occidente',
  'Banco Pichincha',
  'Banco Santander',
  'Banco GNB Sudameris',
  'Banco Cooperativo Coopcentral',
  'Banco Mundo Mujer'
]

interface PaymentMethodCardProps {
  id: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  isSelected: boolean
  isPopular?: boolean
  onSelect: () => void
  children?: React.ReactNode
}

const PaymentMethodCard: React.FC<PaymentMethodCardProps> = ({
  id,
  title,
  description,
  icon: Icon,
  isSelected,
  isPopular,
  onSelect,
  children
}) => (
  <div 
    className={`
      relative border rounded-lg p-4 cursor-pointer transition-all
      ${isSelected 
        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200' 
        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
      }
    `}
    onClick={onSelect}
  >
    {isPopular && (
      <div className="absolute -top-2 left-4 bg-green-500 text-white text-xs px-2 py-1 rounded">
        Más popular
      </div>
    )}
    
    <div className="flex items-start gap-3">
      <div className={`
        p-2 rounded-lg
        ${isSelected ? 'bg-blue-100' : 'bg-gray-100'}
      `}>
        <Icon className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`} />
      </div>
      
      <div className="flex-1">
        <h3 className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
          {title}
        </h3>
        <p className={`text-sm mt-1 ${isSelected ? 'text-blue-700' : 'text-gray-600'}`}>
          {description}
        </p>
        
        {children && isSelected && (
          <div className="mt-4 space-y-4" onClick={(e) => e.stopPropagation()}>
            {children}
          </div>
        )}
      </div>
      
      <div className={`
        w-5 h-5 rounded-full border-2 flex items-center justify-center
        ${isSelected 
          ? 'border-blue-500 bg-blue-500' 
          : 'border-gray-300'
        }
      `}>
        {isSelected && <CheckCircleIcon className="w-3 h-3 text-white" />}
      </div>
    </div>
  </div>
)

interface InputFieldProps {
  label: string
  error?: string
  required?: boolean
  children: React.ReactNode
}

const InputField: React.FC<InputFieldProps> = ({ label, error, required, children }) => (
  <div className="space-y-1">
    <label className="text-sm font-medium text-gray-700">
      {label}
      {required && <span className="text-red-500 ml-1">*</span>}
    </label>
    {children}
    {error && (
      <p className="text-sm text-red-600 flex items-center gap-1">
        <InformationCircleIcon className="w-4 h-4" />
        {error}
      </p>
    )}
  </div>
)

export const PaymentForm: React.FC = () => {
  const {
    paymentInfo,
    updatePaymentInfo,
    errors,
    clearErrors
  } = useCheckoutStore()

  const [cardNumber, setCardNumber] = useState('')
  const [showCardDetails, setShowCardDetails] = useState(false)

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '')
    const matches = v.match(/\d{4,16}/g)
    const match = matches && matches[0] || ''
    const parts = []

    for (let i = 0; i < match.length; i += 4) {
      parts.push(match.substring(i, i + 4))
    }

    if (parts.length) {
      return parts.join(' ')
    } else {
      return v
    }
  }

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '')
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4)
    }
    return v
  }

  const handlePaymentMethodSelect = (method: string) => {
    clearErrors()
    updatePaymentInfo({ method })
    
    if (method === 'credit_card' || method === 'debit_card') {
      setShowCardDetails(true)
    } else {
      setShowCardDetails(false)
    }
  }

  const handleCardInfoUpdate = (field: string, value: string) => {
    clearErrors()
    updatePaymentInfo({
      cardInfo: {
        ...paymentInfo.cardInfo,
        [field]: value
      }
    })
  }

  const handleBankInfoUpdate = (field: string, value: string) => {
    clearErrors()
    updatePaymentInfo({
      bankInfo: {
        ...paymentInfo.bankInfo,
        [field]: value
      }
    })
  }

  const handleDigitalWalletUpdate = (field: string, value: string) => {
    clearErrors()
    updatePaymentInfo({
      digitalWalletInfo: {
        ...paymentInfo.digitalWalletInfo,
        [field]: value
      }
    })
  }

  const getCardType = (number: string) => {
    const firstDigit = number.charAt(0)
    const firstTwoDigits = number.substring(0, 2)
    
    if (firstDigit === '4') return 'visa'
    if (['51', '52', '53', '54', '55'].includes(firstTwoDigits)) return 'mastercard'
    if (['34', '37'].includes(firstTwoDigits)) return 'amex'
    return null
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Método de pago
        </h2>
        <p className="text-sm text-gray-600">
          Selecciona cómo quieres pagar tu pedido
        </p>
      </div>

      <div className="space-y-4">
        {/* Credit Card */}
        <PaymentMethodCard
          id="credit_card"
          title="Tarjeta de crédito"
          description="Visa, Mastercard, American Express - Hasta 36 cuotas"
          icon={CreditCardIcon}
          isSelected={paymentInfo.method === 'credit_card'}
          isPopular={true}
          onSelect={() => handlePaymentMethodSelect('credit_card')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <InputField
                label="Número de tarjeta"
                error={errors.cardNumber}
                required
              >
                <div className="relative">
                  <input
                    type="text"
                    value={formatCardNumber(paymentInfo.cardInfo?.number || '')}
                    onChange={(e) => {
                      const formatted = formatCardNumber(e.target.value)
                      handleCardInfoUpdate('number', formatted.replace(/\s/g, ''))
                    }}
                    maxLength={19}
                    className="w-full px-3 py-2 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="1234 5678 9012 3456"
                  />
                  <div className="absolute right-3 top-2">
                    {getCardType(paymentInfo.cardInfo?.number || '') === 'visa' && (
                      <div className="w-8 h-5 bg-blue-600 rounded text-white text-xs flex items-center justify-center font-bold">VISA</div>
                    )}
                    {getCardType(paymentInfo.cardInfo?.number || '') === 'mastercard' && (
                      <div className="w-8 h-5 bg-red-500 rounded text-white text-xs flex items-center justify-center font-bold">MC</div>
                    )}
                  </div>
                </div>
              </InputField>
            </div>

            <InputField
              label="Nombre del titular"
              error={errors.holderName}
              required
            >
              <input
                type="text"
                value={paymentInfo.cardInfo?.holderName || ''}
                onChange={(e) => handleCardInfoUpdate('holderName', e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="NOMBRE APELLIDO"
              />
            </InputField>

            <div className="grid grid-cols-2 gap-2">
              <InputField
                label="MM/AA"
                error={errors.expiryMonth || errors.expiryYear}
                required
              >
                <input
                  type="text"
                  value={formatExpiry(`${paymentInfo.cardInfo?.expiryMonth || ''}${paymentInfo.cardInfo?.expiryYear || ''}`)}
                  onChange={(e) => {
                    const formatted = formatExpiry(e.target.value)
                    const [month, year] = formatted.split('/')
                    handleCardInfoUpdate('expiryMonth', month || '')
                    handleCardInfoUpdate('expiryYear', year || '')
                  }}
                  maxLength={5}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="12/28"
                />
              </InputField>

              <InputField
                label="CVV"
                error={errors.cvv}
                required
              >
                <input
                  type="text"
                  value={paymentInfo.cardInfo?.cvv || ''}
                  onChange={(e) => handleCardInfoUpdate('cvv', e.target.value.replace(/\D/g, ''))}
                  maxLength={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="123"
                />
              </InputField>
            </div>

            <InputField
              label="Cuotas"
              required
            >
              <select
                value={paymentInfo.cardInfo?.installments || 1}
                onChange={(e) => handleCardInfoUpdate('installments', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={1}>1 cuota (Sin intereses)</option>
                <option value={3}>3 cuotas</option>
                <option value={6}>6 cuotas</option>
                <option value={12}>12 cuotas</option>
                <option value={18}>18 cuotas</option>
                <option value={24}>24 cuotas</option>
                <option value={36}>36 cuotas</option>
              </select>
            </InputField>
          </div>
        </PaymentMethodCard>

        {/* Debit Card */}
        <PaymentMethodCard
          id="debit_card"
          title="Tarjeta débito"
          description="Pago inmediato desde tu cuenta bancaria"
          icon={CreditCardIcon}
          isSelected={paymentInfo.method === 'debit_card'}
          onSelect={() => handlePaymentMethodSelect('debit_card')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <InputField
                label="Número de tarjeta"
                error={errors.cardNumber}
                required
              >
                <input
                  type="text"
                  value={formatCardNumber(paymentInfo.cardInfo?.number || '')}
                  onChange={(e) => {
                    const formatted = formatCardNumber(e.target.value)
                    handleCardInfoUpdate('number', formatted.replace(/\s/g, ''))
                  }}
                  maxLength={19}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="1234 5678 9012 3456"
                />
              </InputField>
            </div>

            <InputField
              label="Nombre del titular"
              error={errors.holderName}
              required
            >
              <input
                type="text"
                value={paymentInfo.cardInfo?.holderName || ''}
                onChange={(e) => handleCardInfoUpdate('holderName', e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="NOMBRE APELLIDO"
              />
            </InputField>

            <div className="grid grid-cols-2 gap-2">
              <InputField
                label="MM/AA"
                error={errors.expiryMonth || errors.expiryYear}
                required
              >
                <input
                  type="text"
                  value={formatExpiry(`${paymentInfo.cardInfo?.expiryMonth || ''}${paymentInfo.cardInfo?.expiryYear || ''}`)}
                  onChange={(e) => {
                    const formatted = formatExpiry(e.target.value)
                    const [month, year] = formatted.split('/')
                    handleCardInfoUpdate('expiryMonth', month || '')
                    handleCardInfoUpdate('expiryYear', year || '')
                  }}
                  maxLength={5}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="12/28"
                />
              </InputField>

              <InputField
                label="CVV"
                error={errors.cvv}
                required
              >
                <input
                  type="text"
                  value={paymentInfo.cardInfo?.cvv || ''}
                  onChange={(e) => handleCardInfoUpdate('cvv', e.target.value.replace(/\D/g, ''))}
                  maxLength={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="123"
                />
              </InputField>
            </div>
          </div>
        </PaymentMethodCard>

        {/* PSE */}
        <PaymentMethodCard
          id="pse"
          title="PSE - Pagos Seguros en Línea"
          description="Paga directamente desde tu banco online"
          icon={BanknotesIcon}
          isSelected={paymentInfo.method === 'pse'}
          onSelect={() => handlePaymentMethodSelect('pse')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Banco"
              error={errors.bank}
              required
            >
              <select
                value={paymentInfo.bankInfo?.bank || ''}
                onChange={(e) => handleBankInfoUpdate('bank', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecciona tu banco</option>
                {colombianBanks.map(bank => (
                  <option key={bank} value={bank}>{bank}</option>
                ))}
              </select>
            </InputField>

            <InputField
              label="Tipo de cuenta"
              error={errors.accountType}
              required
            >
              <select
                value={paymentInfo.bankInfo?.accountType || ''}
                onChange={(e) => handleBankInfoUpdate('accountType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecciona el tipo</option>
                <option value="savings">Cuenta de ahorros</option>
                <option value="current">Cuenta corriente</option>
              </select>
            </InputField>

            <InputField
              label="Tipo de usuario"
              error={errors.userType}
              required
            >
              <select
                value={paymentInfo.bankInfo?.userType || ''}
                onChange={(e) => handleBankInfoUpdate('userType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecciona el tipo</option>
                <option value="natural">Persona natural</option>
                <option value="juridica">Persona jurídica</option>
              </select>
            </InputField>
          </div>
        </PaymentMethodCard>

        {/* Nequi */}
        <PaymentMethodCard
          id="nequi"
          title="Nequi"
          description="Paga con tu billetera digital Nequi"
          icon={DevicePhoneMobileIcon}
          isSelected={paymentInfo.method === 'nequi'}
          onSelect={() => handlePaymentMethodSelect('nequi')}
        >
          <InputField
            label="Número de celular"
            error={errors.nequiPhone}
            required
          >
            <input
              type="tel"
              value={paymentInfo.digitalWalletInfo?.phone || ''}
              onChange={(e) => handleDigitalWalletUpdate('phone', e.target.value.replace(/\D/g, ''))}
              maxLength={10}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="3001234567"
            />
          </InputField>
        </PaymentMethodCard>

        {/* Daviplata */}
        <PaymentMethodCard
          id="daviplata"
          title="DaviPlata"
          description="Paga con tu billetera digital DaviPlata"
          icon={DevicePhoneMobileIcon}
          isSelected={paymentInfo.method === 'daviplata'}
          onSelect={() => handlePaymentMethodSelect('daviplata')}
        >
          <InputField
            label="Número de celular"
            error={errors.daviPlataPhone}
            required
          >
            <input
              type="tel"
              value={paymentInfo.digitalWalletInfo?.phone || ''}
              onChange={(e) => handleDigitalWalletUpdate('phone', e.target.value.replace(/\D/g, ''))}
              maxLength={10}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="3001234567"
            />
          </InputField>
        </PaymentMethodCard>

        {/* Cash on Delivery */}
        <PaymentMethodCard
          id="cash_on_delivery"
          title="Pago contra entrega"
          description="Paga en efectivo cuando recibas tu pedido"
          icon={TruckIcon}
          isSelected={paymentInfo.method === 'cash_on_delivery'}
          onSelect={() => handlePaymentMethodSelect('cash_on_delivery')}
        >
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <InformationCircleIcon className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm text-yellow-800 font-medium mb-1">
                  Información importante
                </p>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Disponible solo en ciudades principales</li>
                  <li>• Recargo adicional de $5.000 por el servicio</li>
                  <li>• Debes tener el dinero exacto</li>
                  <li>• No aplica para pedidos superiores a $500.000</li>
                </ul>
              </div>
            </div>
          </div>
        </PaymentMethodCard>
      </div>

      {/* Security information */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <ShieldCheckIcon className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-medium text-green-900 mb-2">
              Tu pago está protegido
            </h4>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• Encriptación SSL de 256 bits</li>
              <li>• Procesamiento seguro con Wompi</li>
              <li>• No almacenamos datos de tarjetas</li>
              <li>• Certificación PCI DSS</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Payment method error */}
      {errors.paymentMethod && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <InformationCircleIcon className="w-5 h-5 text-red-600" />
            <p className="text-sm text-red-700 font-medium">
              {errors.paymentMethod}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}