import React, { memo } from 'react'
import { PencilIcon } from '@heroicons/react/24/outline'
import type { CustomerProfile } from '../types'
import { formatDate, CSS_CLASSES } from '../utils'
import { useProfileForm } from '../hooks'

interface ProfileSectionProps {
  profile: CustomerProfile | null
  setProfile: (profile: CustomerProfile | null) => void
}

export const ProfileSection: React.FC<ProfileSectionProps> = memo(({ profile, setProfile }) => {
  const {
    editingProfile,
    setEditingProfile,
    profileForm,
    setProfileForm,
    handleProfileUpdate
  } = useProfileForm(profile)

  if (!profile) return null

  return (
    <div className={CSS_CLASSES.card}>
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Mi Perfil</h2>
          <button
            onClick={() => setEditingProfile(!editingProfile)}
            className={CSS_CLASSES.button.outline}
          >
            <PencilIcon className="h-4 w-4" />
            <span>{editingProfile ? 'Cancelar' : 'Editar'}</span>
          </button>
        </div>
      </div>
      <div className="p-6">
        {editingProfile ? (
          <form onSubmit={(e) => handleProfileUpdate(e, setProfile)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre
                </label>
                <input
                  type="text"
                  value={profileForm.firstName || ''}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, firstName: e.target.value }))}
                  className={CSS_CLASSES.input}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Apellido
                </label>
                <input
                  type="text"
                  value={profileForm.lastName || ''}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, lastName: e.target.value }))}
                  className={CSS_CLASSES.input}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={profileForm.email || ''}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                  className={CSS_CLASSES.input}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={profileForm.phone || ''}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                  className={CSS_CLASSES.input}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fecha de Nacimiento
                </label>
                <input
                  type="date"
                  value={profileForm.dateOfBirth || ''}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                  className={CSS_CLASSES.input}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Género
                </label>
                <select
                  value={profileForm.gender || ''}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, gender: e.target.value as any }))}
                  className={CSS_CLASSES.input}
                >
                  <option value="">Seleccionar</option>
                  <option value="male">Masculino</option>
                  <option value="female">Femenino</option>
                  <option value="other">Otro</option>
                  <option value="prefer_not_to_say">Prefiero no decir</option>
                </select>
              </div>
            </div>
            <div className="flex space-x-4">
              <button
                type="submit"
                className={CSS_CLASSES.button.primary}
              >
                Guardar Cambios
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className={CSS_CLASSES.button.secondary}
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-1">Nombre Completo</h3>
              <p className="text-lg text-gray-900">{profile.firstName} {profile.lastName}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-1">Email</h3>
              <p className="text-lg text-gray-900">{profile.email}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-1">Teléfono</h3>
              <p className="text-lg text-gray-900">{profile.phone}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-1">Fecha de Nacimiento</h3>
              <p className="text-lg text-gray-900">
                {profile.dateOfBirth ? formatDate(profile.dateOfBirth) : 'No especificada'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
})