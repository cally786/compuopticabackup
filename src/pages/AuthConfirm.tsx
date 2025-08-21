import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { toast } from 'react-hot-toast'
import type { EmailOtpType } from '@supabase/supabase-js'

const AuthConfirm: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [isProcessing, setIsProcessing] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Add a timeout to prevent hanging forever
    const timeout = setTimeout(() => {
      console.error('❌ Auth confirmation timeout')
      setError('Timeout - el proceso tomó demasiado tiempo')
      setIsProcessing(false)
      toast.error('El proceso de verificación tomó demasiado tiempo')
      navigate('/auth/forgot-password?error=timeout')
    }, 10000) // 10 second timeout

    const confirmAuth = async () => {
      try {
        // Get all possible parameters
        const token_hash = searchParams.get('token_hash')
        const token = searchParams.get('token')
        const type = searchParams.get('type') as EmailOtpType | null
        const next = searchParams.get('next') || '/reset-password'
        
        // Also check for implicit flow parameters in hash
        const hashParams = new URLSearchParams(window.location.hash.substring(1))
        const access_token = hashParams.get('access_token')
        const refresh_token = hashParams.get('refresh_token')
        const hash_type = hashParams.get('type')

        console.log('🔄 Auth confirm - all params:', {
          query: { token_hash: !!token_hash, token: !!token, type, next },
          hash: { access_token: !!access_token, refresh_token: !!refresh_token, hash_type },
          fullUrl: window.location.href,
          search: location.search,
          hash: location.hash
        })

        // Try PKCE flow first (token_hash parameter)
        if (token_hash && type) {
          console.log('🔓 Trying PKCE flow with token_hash...')
          
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash,
            type,
          })

          if (error) {
            console.error('❌ PKCE flow failed:', error)
            setError('PKCE verification failed: ' + error.message)
          } else {
            console.log('✅ PKCE flow successful:', data)
            toast.success('Enlace verificado exitosamente (PKCE)')
            navigate(next)
            return
          }
        }
        
        // Try with regular token parameter
        if (token && type) {
          console.log('🔓 Trying with regular token parameter...')
          
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type,
          })

          if (error) {
            console.error('❌ Regular token verification failed:', error)
            setError('Token verification failed: ' + error.message)
          } else {
            console.log('✅ Regular token verification successful:', data)
            toast.success('Enlace verificado exitosamente')
            navigate(next)
            return
          }
        }

        // Try implicit flow (access_token in hash)
        if (access_token && refresh_token && hash_type === 'recovery') {
          console.log('🔓 Trying implicit flow with hash tokens...')
          
          const { data, error } = await supabase.auth.setSession({
            access_token,
            refresh_token
          })

          if (error) {
            console.error('❌ Implicit flow failed:', error)
            setError('Session setup failed: ' + error.message)
          } else {
            console.log('✅ Implicit flow successful:', data)
            toast.success('Sesión establecida exitosamente (Implicit)')
            navigate(next)
            return
          }
        }

        // If we reach here, no valid parameters were found
        console.error('❌ No valid authentication parameters found')
        console.log('❌ Debug info:', {
          hasTokenHash: !!token_hash,
          hasToken: !!token,
          hasAccessToken: !!access_token,
          hasRefreshToken: !!refresh_token,
          type,
          hashType: hash_type,
          searchParamsString: location.search,
          hashString: location.hash
        })
        setError('No se encontraron parámetros de autenticación válidos en la URL')
        toast.error('Enlace de confirmación inválido')
        
        setTimeout(() => {
          navigate('/auth/forgot-password?error=no_valid_params')
        }, 5000)
      } catch (error: any) {
        console.error('❌ Exception during auth confirmation:', error)
        setError(error.message || 'Error inesperado')
        toast.error('Error al procesar la confirmación')
        
        setTimeout(() => {
          navigate('/auth/forgot-password?error=exception')
        }, 3000)
      } finally {
        clearTimeout(timeout)
        setIsProcessing(false)
      }
    }

    confirmAuth()
    
    // Cleanup timeout on unmount
    return () => clearTimeout(timeout)
  }, [searchParams, navigate])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          {isProcessing ? (
            <>
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Verificando enlace...
              </h1>
              <p className="text-gray-600">
                Por favor espera mientras procesamos tu enlace de confirmación.
              </p>
            </>
          ) : error ? (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Error de verificación
              </h1>
              <p className="text-gray-600 mb-4">
                {error}
              </p>
              <p className="text-sm text-gray-500">
                Serás redirigido automáticamente...
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                ¡Verificación exitosa!
              </h1>
              <p className="text-gray-600">
                Tu enlace ha sido verificado correctamente.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AuthConfirm