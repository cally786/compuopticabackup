import React, { memo } from 'react'
import { CreditCardIcon } from '@heroicons/react/24/outline'
import type { CustomerProfile } from '../types'
import { CSS_CLASSES } from '../utils'

interface SettingsSectionProps {
  profile: CustomerProfile | null
  setProfile: (profile: CustomerProfile | null) => void
}

export const SettingsSection: React.FC<SettingsSectionProps> = memo(({ profile, setProfile }) => {
  const handlePreferenceChange = (preference: keyof CustomerProfile['preferences'], value: boolean) => {
    if (profile) {
      setProfile({
        ...profile,
        preferences: { ...profile.preferences, [preference]: value }
      })
    }
  }

  return (
    <div className={CSS_CLASSES.card}>
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Configuración</h2>
        <p className="text-gray-600">Preferencias de notificaciones y privacidad</p>
      </div>
      <div className="p-6 space-y-6">
        <EmailPreferences 
          profile={profile} 
          onPreferenceChange={handlePreferenceChange} 
        />
        <SecuritySection />
        <DangerZone />
      </div>
    </div>
  )
})

interface EmailPreferencesProps {
  profile: CustomerProfile | null
  onPreferenceChange: (preference: keyof CustomerProfile['preferences'], value: boolean) => void
}

const EmailPreferences: React.FC<EmailPreferencesProps> = ({ profile, onPreferenceChange }) => {
  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Preferencias de Email</h3>
      <div className="space-y-4">
        <PreferenceToggle
          title="Newsletter"
          description="Recibe noticias y novedades sobre productos"
          checked={profile?.preferences.newsletter || false}
          onChange={(checked) => onPreferenceChange('newsletter', checked)}
        />
        <PreferenceToggle
          title="Promociones"
          description="Recibe ofertas especiales y descuentos"
          checked={profile?.preferences.promotions || false}
          onChange={(checked) => onPreferenceChange('promotions', checked)}
        />
        <PreferenceToggle
          title="Notificaciones de Pedidos"
          description="Actualizaciones sobre el estado de tus pedidos"
          checked={profile?.preferences.notifications || false}
          onChange={(checked) => onPreferenceChange('notifications', checked)}
        />
      </div>
    </div>
  )
}

interface PreferenceToggleProps {
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}

const PreferenceToggle: React.FC<PreferenceToggleProps> = ({ title, description, checked, onChange }) => {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h4 className="font-medium text-gray-900">{title}</h4>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
      />
    </div>
  )
}

const SecuritySection: React.FC = () => {
  return (
    <div className="border-t border-gray-200 pt-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Seguridad</h3>
      <div className="space-y-4">
        <SecurityOption
          title="Cambiar Contraseña"
          description="Actualiza tu contraseña de acceso"
        />
        <SecurityOption
          title="Descargar Mis Datos"
          description="Obtén una copia de tu información personal"
        />
      </div>
    </div>
  )
}

interface SecurityOptionProps {
  title: string
  description: string
}

const SecurityOption: React.FC<SecurityOptionProps> = ({ title, description }) => {
  return (
    <button className="w-full text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-medium text-gray-900">{title}</h4>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
        <CreditCardIcon className="h-5 w-5 text-gray-400" />
      </div>
    </button>
  )
}

const DangerZone: React.FC = () => {
  return (
    <div className="border-t border-gray-200 pt-6">
      <h3 className="text-lg font-medium text-red-900 mb-4">Zona de Peligro</h3>
      <button className={CSS_CLASSES.button.danger}>
        Eliminar Cuenta
      </button>
      <p className="text-sm text-gray-600 mt-2">
        Esta acción no se puede deshacer. Se eliminarán todos tus datos permanentemente.
      </p>
    </div>
  )
}