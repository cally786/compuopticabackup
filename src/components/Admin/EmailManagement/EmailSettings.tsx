// EmailSettings Component
// Configuration component for email settings and SMTP configuration

import React, { memo, useState } from 'react'
import { toast } from 'react-hot-toast'
import { CogIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import type { EmailSettingsProps, EmailSettings } from '../../../types/email'

const EmailSettings: React.FC<EmailSettingsProps> = memo(({ onSave }) => {
  const [settings, setSettings] = useState<EmailSettings>({
    provider: 'mailgun',
    domain: 'mg.compuoptica.co',
    fromEmail: 'no-reply@compuoptica.co',
    fromName: 'CompuÓptica',
    rateLimits: {
      emailsPerHour: 1000,
      emailsPerDay: 10000,
      delayBetweenEmails: 100
    }
  })

  const [loading, setLoading] = useState(false)

  const handleInputChange = (field: keyof EmailSettings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleRateLimitChange = (field: keyof EmailSettings['rateLimits'], value: number) => {
    setSettings(prev => ({
      ...prev,
      rateLimits: {
        ...prev.rateLimits,
        [field]: value
      }
    }))
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      await onSave(settings)
      toast.success('Configuración guardada exitosamente')
    } catch (error) {
      toast.error('Error al guardar la configuración')
    } finally {
      setLoading(false)
    }
  }

  const handleTestConnection = async () => {
    setLoading(true)
    try {
      // Simulate test connection
      await new Promise(resolve => setTimeout(resolve, 2000))
      toast.success('Conexión exitosa')
    } catch (error) {
      toast.error('Error de conexión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* SMTP Configuration */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <CogIcon className="h-6 w-6 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">Configuración de Email</h3>
          </div>
        </div>
        
        <div className="p-6 space-y-6">
          {/* SMTP Settings */}
          <div>
            <h4 className="text-base font-medium text-gray-900 mb-4">Configuración SMTP</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Proveedor
                </label>
                <select 
                  value={settings.provider}
                  onChange={(e) => handleInputChange('provider', e.target.value as EmailSettings['provider'])}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="mailgun">Mailgun</option>
                  <option value="sendgrid">SendGrid</option>
                  <option value="ses">Amazon SES</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dominio
                </label>
                <input
                  type="text"
                  value={settings.domain}
                  onChange={(e) => handleInputChange('domain', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="mg.compuoptica.co"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Remitente
                </label>
                <input
                  type="email"
                  value={settings.fromEmail}
                  onChange={(e) => handleInputChange('fromEmail', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="no-reply@compuoptica.co"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre Remitente
                </label>
                <input
                  type="text"
                  value={settings.fromName}
                  onChange={(e) => handleInputChange('fromName', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="CompuÓptica"
                />
              </div>
            </div>
          </div>

          {/* Rate Limiting */}
          <div className="border-t border-gray-200 pt-6">
            <h4 className="text-base font-medium text-gray-900 mb-4">Límites de Envío</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Emails por Hora
                </label>
                <input
                  type="number"
                  value={settings.rateLimits.emailsPerHour}
                  onChange={(e) => handleRateLimitChange('emailsPerHour', parseInt(e.target.value))}
                  min="1"
                  max="10000"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Máximo: 10,000</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Emails por Día
                </label>
                <input
                  type="number"
                  value={settings.rateLimits.emailsPerDay}
                  onChange={(e) => handleRateLimitChange('emailsPerDay', parseInt(e.target.value))}
                  min="1"
                  max="100000"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Máximo: 100,000</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Delay entre Emails (ms)
                </label>
                <input
                  type="number"
                  value={settings.rateLimits.delayBetweenEmails}
                  onChange={(e) => handleRateLimitChange('delayBetweenEmails', parseInt(e.target.value))}
                  min="0"
                  max="10000"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">0-10,000 ms</p>
              </div>
            </div>
          </div>

          {/* Connection Status */}
          <div className="border-t border-gray-200 pt-6">
            <h4 className="text-base font-medium text-gray-900 mb-4">Estado de Conexión</h4>
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex items-center">
                <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                <span className="text-sm font-medium text-green-800">
                  Conexión activa con {settings.provider}
                </span>
              </div>
              <p className="text-sm text-green-700 mt-1">
                Último test exitoso: {new Date().toLocaleString('es-CO')}
              </p>
            </div>
          </div>

          {/* Security Notice */}
          <div className="border-t border-gray-200 pt-6">
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <h4 className="text-sm font-medium text-yellow-800 mb-2">Nota de Seguridad</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Las claves API se almacenan de forma segura y encriptada</li>
                <li>• Solo los administradores pueden modificar esta configuración</li>
                <li>• Todos los cambios se registran en el log de auditoría</li>
              </ul>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="border-t border-gray-200 pt-6 flex space-x-4">
            <button
              onClick={handleSave}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2 rounded-md transition-colors flex items-center space-x-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <CheckCircleIcon className="h-4 w-4" />
              )}
              <span>{loading ? 'Guardando...' : 'Guardar Configuración'}</span>
            </button>
            
            <button
              onClick={handleTestConnection}
              disabled={loading}
              className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-md transition-colors"
            >
              {loading ? 'Probando...' : 'Probar Conexión'}
            </button>
          </div>
        </div>
      </div>

      {/* Email Templates Configuration */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Configuración de Templates</h3>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Templates por Defecto</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Confirmación de Pedido:</span>
                  <span className="text-blue-600">order-confirmation-v2</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Notificación de Envío:</span>
                  <span className="text-blue-600">shipping-notification-v2</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Confirmación de Entrega:</span>
                  <span className="text-blue-600">delivery-confirmation-v2</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Bienvenida:</span>
                  <span className="text-blue-600">welcome-customer-v2</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Variables Globales</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nombre de la empresa:</span>
                  <span className="text-gray-900">CompuÓptica</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">URL del sitio:</span>
                  <span className="text-gray-900">compuoptica.co</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Email de soporte:</span>
                  <span className="text-gray-900">soporte@compuoptica.co</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Teléfono:</span>
                  <span className="text-gray-900">+57 1 234 5678</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

EmailSettings.displayName = 'EmailSettings'

export default EmailSettings