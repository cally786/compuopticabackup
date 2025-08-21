import React, { useState, useEffect } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import CustomerLogin from './CustomerLogin'
import CustomerRegister from './CustomerRegister'
import ForgotPassword from './ForgotPassword'

export type AuthModalMode = 'login' | 'register' | 'forgot-password'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  initialMode?: AuthModalMode
  redirectTo?: string
}

const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  initialMode = 'login',
  redirectTo 
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode)

  // Reset mode when modal opens
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode)
    }
  }, [isOpen, initialMode])

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const handleModeChange = (newMode: AuthModalMode) => {
    setMode(newMode)
  }

  // Enhanced close function that also resets mode
  const handleClose = () => {
    setMode('login')
    onClose()
  }

  if (!isOpen) return null

  const getModalTitle = () => {
    switch (mode) {
      case 'login':
        return 'Iniciar Sesión'
      case 'register':
        return 'Crear Cuenta'
      case 'forgot-password':
        return 'Recuperar Contraseña'
      default:
        return 'Autenticación'
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="flex items-center justify-center min-h-full p-4">
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                {getModalTitle()}
              </h2>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                aria-label="Cerrar modal"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Login Mode */}
            {mode === 'login' && (
              <div>
                <CustomerLogin 
                  onClose={handleClose}
                  redirectTo={redirectTo}
                  onModeChange={handleModeChange}
                />
                
                {/* Mode switches */}
                <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                  <div className="text-center">
                    <button
                      onClick={() => handleModeChange('register')}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      ¿No tienes cuenta? Regístrate aquí
                    </button>
                  </div>
                  <div className="text-center">
                    <button
                      onClick={() => handleModeChange('forgot-password')}
                      className="text-sm text-gray-600 hover:text-gray-800"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Register Mode */}
            {mode === 'register' && (
              <div>
                <CustomerRegister 
                  onClose={handleClose}
                  redirectTo={redirectTo}
                  onModeChange={handleModeChange}
                />
                
                {/* Mode switches */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="text-center">
                    <button
                      onClick={() => handleModeChange('login')}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      ¿Ya tienes cuenta? Inicia sesión aquí
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Forgot Password Mode */}
            {mode === 'forgot-password' && (
              <div>
                <ForgotPassword 
                  onClose={handleClose} 
                  onModeChange={handleModeChange}
                />
                
                {/* Mode switches */}
                <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                  <div className="text-center">
                    <button
                      onClick={() => handleModeChange('login')}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Volver al inicio de sesión
                    </button>
                  </div>
                  <div className="text-center">
                    <button
                      onClick={() => handleModeChange('register')}
                      className="text-sm text-gray-600 hover:text-gray-800"
                    >
                      ¿No tienes cuenta? Crear una nueva
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 rounded-b-xl">
            <div className="text-center">
              <p className="text-xs text-gray-600">
                Al continuar, aceptas nuestros{' '}
                <a href="/terms" className="text-blue-600 hover:text-blue-700">
                  términos de servicio
                </a>{' '}
                y{' '}
                <a href="/privacy" className="text-blue-600 hover:text-blue-700">
                  política de privacidad
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthModal