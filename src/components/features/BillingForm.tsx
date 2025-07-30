import React, { useState, useEffect } from 'react'
import { 
  BuildingOfficeIcon,
  DocumentTextIcon,
  UserIcon,
  EnvelopeIcon,
  MapPinIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { useCheckoutStore } from '../../stores/checkoutStore'

// Same data as shipping form
const colombianDepartments = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bolívar', 'Boyacá', 'Caldas',
  'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca',
  'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño',
  'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia',
  'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada'
]

const majorCitiesByDepartment: Record<string, string[]> = {
  'Antioquia': ['Medellín', 'Bello', 'Itagüí', 'Envigado', 'Apartadó', 'Turbo'],
  'Cundinamarca': ['Bogotá', 'Soacha', 'Girardot', 'Zipaquirá', 'Facatativá', 'Chía'],
  'Valle del Cauca': ['Cali', 'Palmira', 'Buenaventura', 'Tuluá', 'Cartago', 'Buga'],
  'Atlántico': ['Barranquilla', 'Soledad', 'Malambo', 'Sabanagrande', 'Galapa'],
  'Bolívar': ['Cartagena', 'Magangué', 'Turbaco', 'El Carmen de Bolívar'],
  'Santander': ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta', 'Barrancabermeja']
}

const identificationTypes = [
  { value: 'CC', label: 'Cédula de Ciudadanía' },
  { value: 'CE', label: 'Cédula de Extranjería' },
  { value: 'NIT', label: 'NIT' },
  { value: 'PP', label: 'Pasaporte' }
]

interface InputFieldProps {
  label: string
  error?: string
  required?: boolean
  icon?: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}

const InputField: React.FC<InputFieldProps> = ({ 
  label, 
  error, 
  required, 
  icon: Icon, 
  children 
}) => (
  <div className="space-y-1">
    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
      {Icon && <Icon className="w-4 h-4" />}
      {label}
      {required && <span className="text-red-500">*</span>}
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

export const BillingForm: React.FC = () => {
  const {
    shippingInfo,
    billingInfo,
    updateBillingInfo,
    errors,
    clearErrors
  } = useCheckoutStore()

  const [availableCities, setAvailableCities] = useState<string[]>([])

  // Update cities when department changes
  useEffect(() => {
    if (billingInfo.address?.department) {
      const cities = majorCitiesByDepartment[billingInfo.address.department] || []
      setAvailableCities(cities)
      
      // Clear city if it's not in the new department
      if (billingInfo.address.city && !cities.includes(billingInfo.address.city)) {
        updateBillingInfo({
          address: {
            ...billingInfo.address,
            city: ''
          }
        })
      }
    }
  }, [billingInfo.address?.department])

  // Auto-copy shipping info when "same as shipping" is checked
  useEffect(() => {
    if (billingInfo.sameAsShipping && shippingInfo.firstName) {
      updateBillingInfo({
        firstName: shippingInfo.firstName,
        lastName: shippingInfo.lastName,
        email: shippingInfo.email,
        phone: shippingInfo.phone,
        identificationType: shippingInfo.identificationType,
        identificationNumber: shippingInfo.identificationNumber,
        address: shippingInfo.address
      })
    }
  }, [billingInfo.sameAsShipping, shippingInfo])

  const handleSameAsShippingChange = (checked: boolean) => {
    clearErrors()
    updateBillingInfo({ sameAsShipping: checked })
    
    if (checked) {
      // Copy shipping info
      updateBillingInfo({
        firstName: shippingInfo.firstName,
        lastName: shippingInfo.lastName,
        email: shippingInfo.email,
        phone: shippingInfo.phone,
        identificationType: shippingInfo.identificationType,
        identificationNumber: shippingInfo.identificationNumber,
        address: shippingInfo.address
      })
    } else {
      // Clear billing info except company details
      updateBillingInfo({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        identificationType: undefined,
        identificationNumber: '',
        address: {
          street: '',
          number: '',
          complement: '',
          neighborhood: '',
          city: '',
          department: '',
          postalCode: '',
          country: 'Colombia'
        }
      })
    }
  }

  const handleInputChange = (field: string, value: string) => {
    clearErrors()
    updateBillingInfo({ [field]: value })
  }

  const handleAddressChange = (field: string, value: string) => {
    clearErrors()
    updateBillingInfo({
      address: {
        ...billingInfo.address,
        [field]: value
      }
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Información de facturación
        </h2>
        <p className="text-sm text-gray-600">
          Especifica los datos para la factura de tu compra
        </p>
      </div>

      {/* Same as shipping checkbox */}
      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center h-5">
          <input
            id="same-as-shipping"
            type="checkbox"
            checked={billingInfo.sameAsShipping}
            onChange={(e) => handleSameAsShippingChange(e.target.checked)}
            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          />
        </div>
        <div className="ml-3 text-sm">
          <label htmlFor="same-as-shipping" className="font-medium text-gray-700 cursor-pointer">
            Usar la misma información de envío
          </label>
          <p className="text-gray-500">
            Los datos de facturación serán iguales a los del envío
          </p>
        </div>
      </div>

      {/* Company information (always visible for potential business customers) */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
          <BuildingOfficeIcon className="w-5 h-5" />
          Información empresarial (Opcional)
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField
            label="Razón social"
            icon={BuildingOfficeIcon}
          >
            <input
              type="text"
              value={billingInfo.companyName || ''}
              onChange={(e) => handleInputChange('companyName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Nombre de la empresa"
            />
          </InputField>

          <InputField
            label="NIT o RUT"
            icon={DocumentTextIcon}
          >
            <input
              type="text"
              value={billingInfo.taxId || ''}
              onChange={(e) => handleInputChange('taxId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="123456789-1"
            />
          </InputField>
        </div>
      </div>

      {/* Personal information (only if not same as shipping) */}
      {!billingInfo.sameAsShipping && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            Datos personales
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Nombres"
              error={errors.billingFirstName}
              required
              icon={UserIcon}
            >
              <input
                type="text"
                value={billingInfo.firstName || ''}
                onChange={(e) => handleInputChange('firstName', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ingresa los nombres"
              />
            </InputField>

            <InputField
              label="Apellidos"
              error={errors.billingLastName}
              required
              icon={UserIcon}
            >
              <input
                type="text"
                value={billingInfo.lastName || ''}
                onChange={(e) => handleInputChange('lastName', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ingresa los apellidos"
              />
            </InputField>

            <InputField
              label="Correo electrónico"
              error={errors.billingEmail}
              required
              icon={EnvelopeIcon}
            >
              <input
                type="email"
                value={billingInfo.email || ''}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="correo@ejemplo.com"
              />
            </InputField>

            <InputField
              label="Teléfono"
              error={errors.billingPhone}
              required
            >
              <input
                type="tel"
                value={billingInfo.phone || ''}
                onChange={(e) => handleInputChange('phone', e.target.value.replace(/\D/g, ''))}
                maxLength={10}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="3001234567"
              />
            </InputField>

            <InputField
              label="Tipo de identificación"
              required
            >
              <select
                value={billingInfo.identificationType || ''}
                onChange={(e) => handleInputChange('identificationType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecciona el tipo</option>
                {identificationTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </InputField>

            <InputField
              label="Número de identificación"
              required
            >
              <input
                type="text"
                value={billingInfo.identificationNumber || ''}
                onChange={(e) => handleInputChange('identificationNumber', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Número de documento"
              />
            </InputField>
          </div>
        </div>
      )}

      {/* Address (only if not same as shipping) */}
      {!billingInfo.sameAsShipping && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <MapPinIcon className="w-5 h-5" />
            Dirección de facturación
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Departamento"
              error={errors.billingDepartment}
              required
            >
              <select
                value={billingInfo.address?.department || ''}
                onChange={(e) => handleAddressChange('department', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecciona el departamento</option>
                {colombianDepartments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </InputField>

            <InputField
              label="Ciudad"
              error={errors.billingCity}
              required
            >
              {availableCities.length > 0 ? (
                <select
                  value={billingInfo.address?.city || ''}
                  onChange={(e) => handleAddressChange('city', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Selecciona la ciudad</option>
                  {availableCities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                  <option value="other">Otra ciudad</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={billingInfo.address?.city || ''}
                  onChange={(e) => handleAddressChange('city', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Nombre de la ciudad"
                />
              )}
            </InputField>

            <InputField
              label="Dirección"
              error={errors.billingStreet}
              required
            >
              <input
                type="text"
                value={billingInfo.address?.street || ''}
                onChange={(e) => handleAddressChange('street', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Calle, Carrera, Avenida"
              />
            </InputField>

            <InputField
              label="Número"
              error={errors.billingNumber}
              required
            >
              <input
                type="text"
                value={billingInfo.address?.number || ''}
                onChange={(e) => handleAddressChange('number', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="# 123-45"
              />
            </InputField>

            <InputField
              label="Barrio"
              error={errors.billingNeighborhood}
              required
            >
              <input
                type="text"
                value={billingInfo.address?.neighborhood || ''}
                onChange={(e) => handleAddressChange('neighborhood', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Nombre del barrio"
              />
            </InputField>

            <InputField
              label="Código postal"
              error={errors.billingPostalCode}
            >
              <input
                type="text"
                value={billingInfo.address?.postalCode || ''}
                onChange={(e) => handleAddressChange('postalCode', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="110111"
              />
            </InputField>

            <div className="md:col-span-2">
              <InputField
                label="Complemento (Opcional)"
                error={errors.billingComplement}
              >
                <input
                  type="text"
                  value={billingInfo.address?.complement || ''}
                  onChange={(e) => handleAddressChange('complement', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Apto 101, Torre A, Edificio..."
                />
              </InputField>
            </div>
          </div>
        </div>
      )}

      {/* Tax information note */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <DocumentTextIcon className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-medium text-yellow-900 mb-1">
              Información sobre facturación
            </h4>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Si eres persona natural, puedes dejar vacíos los campos empresariales</li>
              <li>• Si requieres factura empresarial, completa razón social y NIT</li>
              <li>• La factura electrónica será enviada al correo especificado</li>
              <li>• Recuerda que el IVA (19%) ya está incluido en el precio final</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}