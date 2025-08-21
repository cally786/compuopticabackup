import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { supabase } from '../../services/supabase'

const ResetPasswordSimple: React.FC = () => {
  const navigate = useNavigate()
  
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSuccess, setIsSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)

  // Handle both implicit flow (hash params) and existing sessions
  useEffect(() => {
    const handleAuthFlow = async () => {
      console.log('🔍 Handling auth flow for password reset...')
      
      // Check for implicit flow parameters in URL hash
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const access_token = hashParams.get('access_token')
      const refresh_token = hashParams.get('refresh_token')
      const hash_type = hashParams.get('type')
      
      console.log('🔄 URL hash params:', { 
        access_token: !!access_token, 
        refresh_token: !!refresh_token, 
        type: hash_type,
        fullHash: window.location.hash 
      })
      
      // If we have tokens in hash (implicit flow), set session
      if (access_token && refresh_token && hash_type === 'recovery') {
        console.log('🔓 Setting session from hash params (implicit flow)...')
        
        try {
          const { data, error } = await supabase.auth.setSession({
            access_token,
            refresh_token
          })
          
          if (error) {
            console.error('❌ Session setup failed:', error)
            toast.error('Error al procesar el enlace: ' + error.message)
            navigate('/auth/forgot-password')
            return
          }
          
          console.log('✅ Session established from hash params:', data)
          setSessionReady(true)
          toast.success('Enlace verificado. Puedes cambiar tu contraseña.')
          
          // Clean URL hash
          window.history.replaceState({}, document.title, window.location.pathname)
          return
        } catch (error: any) {
          console.error('❌ Exception setting session:', error)
          toast.error('Error al establecer sesión')
          navigate('/auth/forgot-password')
          return
        }
      }
      
      // Check for existing session
      const { data: { session }, error } = await supabase.auth.getSession()
      
      if (error) {
        console.error('❌ Session check error:', error)
        toast.error('Error de sesión. Solicita un nuevo enlace.')
        navigate('/auth/forgot-password')
        return
      }
      
      if (session && session.user) {
        console.log('✅ Valid existing session found')
        setSessionReady(true)
        toast.success('Listo para cambiar tu contraseña')
      } else {
        console.log('❌ No valid session or hash params found')
        toast.error('Sesión inválida. Debes usar el enlace del email.')
        navigate('/auth/forgot-password')
      }
    }

    handleAuthFlow()
  }, [navigate])

  // Form validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.password) {
      newErrors.password = 'Nueva contraseña es requerida'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Contraseña debe tener al menos 8 caracteres'
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Contraseña debe contener al menos una mayúscula, una minúscula y un número'
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirmar contraseña es requerido'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle form submission - using official Supabase pattern
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm() || !sessionReady) {
      return
    }

    setIsLoading(true)

    try {
      console.log('🔐 Updating password...')
      const { data, error } = await supabase.auth.updateUser({
        password: formData.password
      })
      
      if (error) {
        console.error('❌ Password update failed:', error)
        toast.error('Error al actualizar la contraseña: ' + error.message)
        setErrors({
          general: error.message || 'Error al actualizar la contraseña'
        })
      } else {
        console.log('✅ Password updated successfully:', data)
        setIsSuccess(true)
        toast.success('¡Contraseña actualizada exitosamente!')
      }
    } catch (error: any) {
      console.error('❌ Exception during password update:', error)
      toast.error('Error al actualizar la contraseña')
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

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircleIcon className="h-8 w-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              ¡Contraseña actualizada!
            </h1>
            <div className="text-gray-600 space-y-4 mb-8">
              <p>Tu contraseña ha sido actualizada exitosamente.</p>
              <p>Ya puedes iniciar sesión con tu nueva contraseña.</p>
            </div>
            <Button
              onClick={() => navigate('/auth/login')}
              variant="primary"
              className="w-full"
            >
              Iniciar Sesión
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <LockClosedIcon className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Nueva Contraseña
          </h1>
          <p className="text-gray-600">
            Ingresa tu nueva contraseña segura
          </p>
        </div>

        {!sessionReady && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800">
              Procesando enlace de restablecimiento...
            </p>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-blue-900 mb-2">
            Requisitos de seguridad:
          </h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>Mínimo 8 caracteres</li>
            <li>Al menos una mayúscula</li>
            <li>Al menos una minúscula</li>
            <li>Al menos un número</li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <ExclamationTriangleIcon className="h-5 w-5 text-red-600 flex-shrink-0" />
                <p className="text-sm text-red-800">{errors.general}</p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Nueva contraseña
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={formData.password}
                onChange={handleInputChange}
                className={`pl-10 pr-12 ${errors.password ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
                placeholder="••••••••"
                required
                disabled={!sessionReady}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-2 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Confirmar nueva contraseña
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={`pl-10 pr-12 ${errors.confirmPassword ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
                placeholder="••••••••"
                required
                disabled={!sessionReady}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
              >
                {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-2 text-sm text-red-600">{errors.confirmPassword}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isLoading || !sessionReady}
            className="w-full"
            variant="primary"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Actualizando...
              </>
            ) : (
              'Actualizar Contraseña'
            )}
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => navigate('/auth/login')}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              Volver al inicio de sesión
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ResetPasswordSimple