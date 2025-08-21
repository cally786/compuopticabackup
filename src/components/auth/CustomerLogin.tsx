import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { 
  EyeIcon, 
  EyeSlashIcon,
  EnvelopeIcon,
  LockClosedIcon,
  ExclamationTriangleIcon,
  UserIcon
} from '@heroicons/react/24/outline'
import { useUserStore } from '../../stores/userStore'
import { toast } from 'react-hot-toast'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface CustomerLoginProps {
  onClose?: () => void
  redirectTo?: string
  onModeChange?: (mode: 'register' | 'forgot-password') => void
}

const CustomerLogin: React.FC<CustomerLoginProps> = ({ 
  onClose, 
  redirectTo,
  onModeChange
}) => {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, error, clearError, isAuthenticated, pendingConfirmationEmail, resendConfirmationEmail } = useUserStore()
  
  // Form state
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      const destination = redirectTo || location.state?.from?.pathname || '/account'
      navigate(destination, { replace: true })
      onClose?.()
    }
  }, [isAuthenticated(), navigate, redirectTo, location.state, onClose])

  // Clear errors when component mounts
  useEffect(() => {
    clearError()
  }, [clearError])

  // Handle resend confirmation email
  const handleResendConfirmation = async () => {
    if (!pendingConfirmationEmail) return

    try {
      const success = await resendConfirmationEmail(pendingConfirmationEmail)
      if (success) {
        toast.success('Email de confirmación reenviado. Revisa tu bandeja de entrada.')
      } else {
        toast.error('Error al reenviar email. Intenta nuevamente.')
      }
    } catch (error) {
      console.error('Resend confirmation error:', error)
      toast.error('Error al reenviar email.')
    }
  }

  // Form validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.email) {
      newErrors.email = 'Email es requerido'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email no es válido'
    }

    if (!formData.password) {
      newErrors.password = 'Contraseña es requerida'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Contraseña debe tener al menos 6 caracteres'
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
      const success = await signIn(formData.email, formData.password)
      
      if (success) {
        toast.success('¡Bienvenido de nuevo!')
        
        // Navigate to intended destination
        const destination = redirectTo || location.state?.from?.pathname || '/account'
        navigate(destination, { replace: true })
        onClose?.()
      } else {
        // No mostrar toast ni setear error general para EMAIL_NOT_CONFIRMED
        // Ese caso se maneja específicamente en el JSX
        if (error !== 'EMAIL_NOT_CONFIRMED') {
          const errorMessage = error || 'Email o contraseña incorrectos'
          toast.error(errorMessage)
          setErrors({
            general: errorMessage
          })
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Error al iniciar sesión')
      setErrors({
        general: 'Error del servidor. Intenta nuevamente.'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Clear errors when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
    
    // Clear general error
    if (errors.general) {
      setErrors(prev => ({
        ...prev,
        general: ''
      }))
    }
  }

  return (
    <div className="max-w-md mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <UserIcon className="h-8 w-8 text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Iniciar Sesión
        </h1>
        <p className="text-gray-600">
          Accede a tu cuenta de CompuÓptica
        </p>
      </div>

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General error */}
        {(errors.general || (error && error !== 'EMAIL_NOT_CONFIRMED')) && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-800">
                {errors.general || error}
              </p>
            </div>
          </div>
        )}

        {/* Email not confirmed error */}
        {error === 'EMAIL_NOT_CONFIRMED' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-3">
              <EnvelopeIcon className="h-5 w-5 text-yellow-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-yellow-800">
                  Email no confirmado
                </p>
                <p className="text-sm text-yellow-700">
                  Debes confirmar tu email antes de iniciar sesión.
                </p>
              </div>
            </div>
            {pendingConfirmationEmail && (
              <div className="mt-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleResendConfirmation}
                  disabled={isLoading}
                  className="w-full bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200"
                >
                  <EnvelopeIcon className="h-4 w-4 mr-2" />
                  Reenviar email de confirmación
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Email */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email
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
              value={formData.email}
              onChange={handleInputChange}
              className={`pl-10 ${errors.email ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
              placeholder="tu@email.com"
              required
            />
          </div>
          {errors.email && (
            <p className="mt-2 text-sm text-red-600">{errors.email}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
            Contraseña
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <LockClosedIcon className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={formData.password}
              onChange={handleInputChange}
              className={`pl-10 pr-12 ${errors.password ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
              placeholder="••••••••"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
            >
              {showPassword ? (
                <EyeSlashIcon className="h-5 w-5" />
              ) : (
                <EyeIcon className="h-5 w-5" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-2 text-sm text-red-600">{errors.password}</p>
          )}
        </div>

        {/* Remember me & Forgot password */}
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
              Recordarme
            </label>
          </div>
          {onModeChange ? (
            <button
              type="button"
              onClick={() => onModeChange('forgot-password')}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              ¿Olvidaste tu contraseña?
            </button>
          ) : (
            <Link
              to="/auth/forgot-password"
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          )}
        </div>

        {/* Login Button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full"
          variant="primary"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Iniciando sesión...
            </>
          ) : (
            'Iniciar Sesión'
          )}
        </Button>

        {/* Register link */}
        <div className="text-center">
          <p className="text-sm text-gray-600">
            ¿No tienes cuenta?{' '}
            {onModeChange ? (
              <button
                type="button"
                onClick={() => onModeChange('register')}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Regístrate aquí
              </button>
            ) : (
              <Link
                to="/auth/register"
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Regístrate aquí
              </Link>
            )}
          </p>
        </div>
      </form>

      {/* Demo credentials */}
      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-sm font-medium text-blue-900 mb-2">
          Credenciales de prueba:
        </h4>
        <div className="text-xs text-blue-800 space-y-1">
          <p><strong>Email:</strong> cliente@compuoptica.co</p>
          <p><strong>Contraseña:</strong> cliente123</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormData({
              email: 'cliente@compuoptica.co',
              password: 'cliente123'
            })
            setErrors({})
          }}
          className="mt-2 text-xs text-blue-700 hover:text-blue-800 font-medium"
        >
          Usar credenciales de prueba
        </button>
      </div>
    </div>
  )
}

export default CustomerLogin