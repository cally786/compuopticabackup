import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  EnvelopeIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline'
import { useUserStore } from '../../stores/userStore'
import { toast } from 'react-hot-toast'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface ForgotPasswordProps {
  onClose?: () => void
  onModeChange?: (mode: 'login' | 'register') => void
}

const ForgotPassword: React.FC<ForgotPasswordProps> = ({ onClose, onModeChange }) => {
  const { resetPassword } = useUserStore()
  
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isEmailSent, setIsEmailSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // Form validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!email) {
      newErrors.email = 'Email es requerido'
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Email no es válido'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    
    try {
      const success = await resetPassword(email)
      
      if (success) {
        setIsEmailSent(true)
        toast.success('Instrucciones enviadas a tu email')
      } else {
        toast.error('Error al enviar el email. Verifica que el email esté registrado.')
        setErrors({
          general: 'Error al enviar el email. Verifica que el email esté registrado.'
        })
      }
    } catch (error) {
      console.error('Reset password error:', error)
      toast.error('Error al procesar la solicitud')
      setErrors({
        general: 'Error del servidor. Intenta nuevamente.'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle input change
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
    
    // Clear errors when user starts typing
    if (errors.email || errors.general) {
      setErrors({})
    }
  }

  if (isEmailSent) {
    return (
      <div className="max-w-md mx-auto text-center">
        {/* Success Icon */}
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircleIcon className="h-8 w-8 text-green-600" />
        </div>

        {/* Success Message */}
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          ¡Email enviado!
        </h1>
        
        <div className="text-gray-600 space-y-4 mb-8">
          <p>
            Hemos enviado las instrucciones para restablecer tu contraseña a:
          </p>
          <p className="font-medium text-gray-900 bg-gray-50 px-4 py-2 rounded-lg">
            {email}
          </p>
          <div className="text-sm space-y-2">
            <p>
              Si no recibes el email en los próximos minutos, revisa tu carpeta de spam.
            </p>
            <p>
              El enlace de restablecimiento expirará en 24 horas.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-4">
          <Button
            onClick={() => {
              setIsEmailSent(false)
              setEmail('')
              setErrors({})
            }}
            variant="secondary"
            className="w-full"
          >
            Enviar a otro email
          </Button>

          {onModeChange ? (
            <Button 
              onClick={() => onModeChange('login')}
              variant="primary" 
              className="w-full"
            >
              Volver al inicio de sesión
            </Button>
          ) : (
            <Link to="/auth/login">
              <Button variant="primary" className="w-full">
                Volver al inicio de sesión
              </Button>
            </Link>
          )}
        </div>

        {/* Support */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-600 mb-2">
            ¿Problemas para acceder?
          </p>
          <button
            onClick={() => toast.info('Contacta a soporte: soporte@compuoptica.co')}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Contactar soporte técnico
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <EnvelopeIcon className="h-8 w-8 text-orange-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          ¿Olvidaste tu contraseña?
        </h1>
        <p className="text-gray-600">
          No te preocupes, te ayudamos a recuperarla
        </p>
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="text-sm font-medium text-blue-900 mb-2">
          Cómo funciona:
        </h3>
        <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
          <li>Ingresa tu email registrado</li>
          <li>Recibirás un enlace de restablecimiento</li>
          <li>Haz clic en el enlace y crea una nueva contraseña</li>
          <li>¡Listo! Ya puedes acceder a tu cuenta</li>
        </ol>
      </div>

      {/* Reset Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General error */}
        {errors.general && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-800">{errors.general}</p>
            </div>
          </div>
        )}

        {/* Email */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email de tu cuenta
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <EnvelopeIcon className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={handleEmailChange}
              className={`pl-10 ${errors.email ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
              placeholder="tu@email.com"
              required
              autoFocus
            />
          </div>
          {errors.email && (
            <p className="mt-2 text-sm text-red-600">{errors.email}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            Te enviaremos las instrucciones a este email
          </p>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full"
          variant="primary"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Enviando...
            </>
          ) : (
            'Enviar instrucciones'
          )}
        </Button>

        {/* Back to login */}
        <div className="text-center">
          {onModeChange ? (
            <button
              type="button"
              onClick={() => onModeChange('login')}
              className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-1" />
              Volver al inicio de sesión
            </button>
          ) : (
            <Link
              to="/auth/login"
              className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-1" />
              Volver al inicio de sesión
            </Link>
          )}
        </div>
      </form>

      {/* Additional help */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">
            ¿No tienes cuenta todavía?
          </p>
          {onModeChange ? (
            <button
              type="button"
              onClick={() => onModeChange('register')}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Crear cuenta nueva
            </button>
          ) : (
            <Link
              to="/auth/register"
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Crear cuenta nueva
            </Link>
          )}
        </div>
      </div>

      {/* Security note */}
      <div className="mt-6 text-center">
        <p className="text-xs text-gray-500">
          🔒 Por tu seguridad, el enlace expirará en 24 horas
        </p>
      </div>
    </div>
  )
}

export default ForgotPassword