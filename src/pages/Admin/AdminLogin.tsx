import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  EyeIcon, 
  EyeSlashIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline'
import { useUserStore } from '../../stores/userStore'
import { toast } from 'react-hot-toast'

const AdminLogin: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated, signIn, isLoading, role } = useUserStore()
  
  // Form state
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [attemptCount, setAttemptCount] = useState(0)

  // Admin credentials info
  const adminCredentials = {
    email: 'admin@compuoptica.co',
    password: 'admin123'
  }

  
  // Handle authentication state changes and role-based redirection
  useEffect(() => {
    const isAuth = isAuthenticated()
    
    if (isAuth && user) {
      const { role: currentRole } = useUserStore.getState()
      
      if (currentRole === 'admin') {
        // Use setTimeout to prevent navigation throttling
        setTimeout(() => {
          // Check if we're still on the login page before navigating
          if (window.location.pathname === '/admin/login') {
            navigate('/admin', { replace: true })
          }
        }, 100)
      } else if (currentRole && currentRole !== 'anonymous' && currentRole !== 'admin') {
        // User authenticated but not admin
        toast.error('No tienes permisos de administrador')
        setErrors({
          general: 'Acceso no autorizado - Se requieren permisos de administrador'
        })
        // Sign out the non-admin user
        useUserStore.getState().signOut()
      }
    }
  }, [isAuthenticated(), user?.id, navigate]) // FIX: Use isAuthenticated() result, not function
  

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

    try {
      setAttemptCount(prev => prev + 1)
      
      // Use real Supabase authentication
      const success = await signIn(formData.email, formData.password)
      
      if (success) {
        toast.success('¡Bienvenido al panel administrativo!')
        // Navigation will be handled by the useEffect hook when store updates
      } else {
        // Login failed
        toast.error('Credenciales inválidas')
        setErrors({
          general: 'Email o contraseña incorrectos'
        })
      }
    } catch (error) {
      toast.error('Error al iniciar sesión')
      setErrors({
        general: 'Error del servidor. Intenta nuevamente.'
      })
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
  }

  // Auto-fill admin credentials
  const fillAdminCredentials = () => {
    setFormData({
      email: adminCredentials.email,
      password: adminCredentials.password
    })
    setErrors({})
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheckIcon className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Panel Administrativo</h1>
          <p className="text-gray-600">CompuÓptica - Acceso para administradores</p>
        </div>

        {/* Admin credentials info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-5 w-5 text-blue-600 mt-0.5" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-blue-900 mb-2">
                Credenciales de Administrador
              </h3>
              <div className="text-sm text-blue-800 space-y-1">
                <p><strong>Email:</strong> {adminCredentials.email}</p>
                <p><strong>Contraseña:</strong> {adminCredentials.password}</p>
              </div>
              <button
                onClick={fillAdminCredentials}
                className="mt-3 text-sm text-blue-700 hover:text-blue-800 font-medium flex items-center gap-1"
              >
                Rellenar credenciales
                <ArrowRightIcon className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-xl shadow-lg p-8">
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
                Email administrativo
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`
                  w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-colors
                  ${errors.email 
                    ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                  }
                `}
                placeholder="admin@compuoptica.co"
              />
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
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`
                    w-full px-4 py-3 pr-12 border rounded-lg focus:outline-none focus:ring-2 transition-colors
                    ${errors.password 
                      ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
                      : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                    }
                  `}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-500 hover:text-gray-700"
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

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Iniciando sesión...
                </>
              ) : (
                <>
                  <ShieldCheckIcon className="h-5 w-5 mr-2" />
                  Acceder al Panel
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-2">
                ¿Problemas para acceder?
              </p>
              <button
                onClick={() => toast.info('Contacta al administrador del sistema')}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Contactar soporte técnico
              </button>
            </div>
            
            {/* Attempt counter for security */}
            {attemptCount > 0 && (
              <div className="mt-4 text-center">
                <p className="text-xs text-gray-500">
                  Intentos de acceso: {attemptCount}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Security notice */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            🔒 Conexión segura SSL • Solo personal autorizado
          </p>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin