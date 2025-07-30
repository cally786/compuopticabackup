import React, { useState, useEffect } from 'react'
import { 
  UserIcon, 
  EnvelopeIcon, 
  PhoneIcon, 
  IdentificationIcon,
  MapPinIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { useCheckoutStore } from '../../stores/checkoutStore'

// Colombian departments and major cities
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

export const ShippingForm: React.FC = () => {
  const {
    shippingInfo,
    updateShippingInfo,
    errors,
    validateStep,
    clearErrors
  } = useCheckoutStore()

  const [availableCities, setAvailableCities] = useState<string[]>([])

  // Update cities when department changes
  useEffect(() => {
    if (shippingInfo.address?.department) {
      const cities = majorCitiesByDepartment[shippingInfo.address.department] || []
      setAvailableCities(cities)
      
      // Clear city if it's not in the new department
      if (shippingInfo.address.city && !cities.includes(shippingInfo.address.city)) {
        updateShippingInfo({
          address: {
            ...shippingInfo.address,
            city: ''
          }
        })
      }
    }
  }, [shippingInfo.address?.department])

  const handleInputChange = (field: string, value: string) => {
    clearErrors()
    
    if (field.includes('.')) {
      const [parent, child] = field.split('.')
      updateShippingInfo({
        [parent]: {
          ...shippingInfo[parent as keyof typeof shippingInfo],
          [child]: value
        }
      })
    } else {
      updateShippingInfo({ [field]: value })
    }
  }

  const handleAddressChange = (field: string, value: string) => {
    clearErrors()
    updateShippingInfo({
      address: {
        ...shippingInfo.address,
        [field]: value
      }
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Información de contacto
        </h2>
        <p className="text-sm text-gray-600">
          Proporciona tus datos para el envío de tu pedido
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* First Name */}
        <InputField
          label="Nombres"
          error={errors.firstName}
          required
          icon={UserIcon}
        >
          <input
            type="text"
            value={shippingInfo.firstName || ''}
            onChange={(e) => handleInputChange('firstName', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Ingresa tus nombres"
          />
        </InputField>

        {/* Last Name */}
        <InputField
          label="Apellidos"
          error={errors.lastName}
          required
          icon={UserIcon}
        >
          <input
            type="text"
            value={shippingInfo.lastName || ''}
            onChange={(e) => handleInputChange('lastName', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Ingresa tus apellidos"
          />
        </InputField>

        {/* Email */}
        <InputField
          label="Correo electrónico"
          error={errors.email}
          required
          icon={EnvelopeIcon}
        >
          <input
            type="email"
            value={shippingInfo.email || ''}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="correo@ejemplo.com"
          />
        </InputField>

        {/* Phone */}
        <InputField
          label="Teléfono celular"
          error={errors.phone}
          required
          icon={PhoneIcon}
        >
          <input
            type="tel"
            value={shippingInfo.phone || ''}
            onChange={(e) => handleInputChange('phone', e.target.value.replace(/\D/g, ''))}
            maxLength={10}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="3001234567"
          />
          <p className="text-xs text-gray-500 mt-1">
            Número de 10 dígitos sin espacios ni guiones
          </p>
        </InputField>

        {/* Identification Type */}
        <InputField
          label="Tipo de identificación"
          error={errors.identificationType}
          required
          icon={IdentificationIcon}
        >
          <select
            value={shippingInfo.identificationType || ''}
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

        {/* Identification Number */}
        <InputField
          label="Número de identificación"
          error={errors.identificationNumber}
          required
          icon={IdentificationIcon}
        >
          <input
            type="text"
            value={shippingInfo.identificationNumber || ''}
            onChange={(e) => handleInputChange('identificationNumber', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Número de documento"
          />
        </InputField>
      </div>

      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
          <MapPinIcon className="w-5 h-5" />
          Dirección de envío
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Department */}
          <InputField
            label="Departamento"
            error={errors.department}
            required
          >
            <select
              value={shippingInfo.address?.department || ''}
              onChange={(e) => handleAddressChange('department', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Selecciona el departamento</option>
              {colombianDepartments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </InputField>

          {/* City */}
          <InputField
            label="Ciudad"
            error={errors.city}
            required
          >
            {availableCities.length > 0 ? (
              <select
                value={shippingInfo.address?.city || ''}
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
                value={shippingInfo.address?.city || ''}
                onChange={(e) => handleAddressChange('city', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Nombre de la ciudad"
              />
            )}
          </InputField>

          {/* Street */}
          <InputField
            label="Dirección"
            error={errors.street}
            required
          >
            <input
              type="text"
              value={shippingInfo.address?.street || ''}
              onChange={(e) => handleAddressChange('street', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Calle, Carrera, Avenida"
            />
          </InputField>

          {/* Number */}
          <InputField
            label="Número"
            error={errors.number}
            required
          >
            <input
              type="text"
              value={shippingInfo.address?.number || ''}
              onChange={(e) => handleAddressChange('number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="# 123-45"
            />
          </InputField>

          {/* Neighborhood */}
          <InputField
            label="Barrio"
            error={errors.neighborhood}
            required
          >
            <input
              type="text"
              value={shippingInfo.address?.neighborhood || ''}
              onChange={(e) => handleAddressChange('neighborhood', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Nombre del barrio"
            />
          </InputField>

          {/* Postal Code */}
          <InputField
            label="Código postal"
            error={errors.postalCode}
          >
            <input
              type="text"
              value={shippingInfo.address?.postalCode || ''}
              onChange={(e) => handleAddressChange('postalCode', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="110111"
            />
          </InputField>

          {/* Complement */}
          <div className="md:col-span-2">
            <InputField
              label="Complemento (Opcional)"
              error={errors.complement}
            >
              <input
                type="text"
                value={shippingInfo.address?.complement || ''}
                onChange={(e) => handleAddressChange('complement', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Apto 101, Torre A, Edificio..."
              />
            </InputField>
          </div>

          {/* Delivery Instructions */}
          <div className="md:col-span-2">
            <InputField
              label="Instrucciones de entrega (Opcional)"
              error={errors.instructions}
            >
              <textarea
                value={shippingInfo.instructions || ''}
                onChange={(e) => handleInputChange('instructions', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                placeholder="Especifica puntos de referencia, horarios de entrega preferidos, etc."
              />
            </InputField>
          </div>
        </div>
      </div>

      {/* Address format help */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <InformationCircleIcon className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-medium text-blue-900 mb-1">
              Formato de dirección colombiana
            </h4>
            <p className="text-sm text-blue-700 mb-2">
              Ejemplo: Calle 72 # 10-34, Apto 501
            </p>
            <ul className="text-xs text-blue-600 space-y-1">
              <li>• Dirección: Tipo de vía (Calle, Carrera, Avenida, etc.)</li>
              <li>• Número: Nomenclatura específica con # y -</li>
              <li>• Complemento: Apartamento, casa, oficina, etc.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}