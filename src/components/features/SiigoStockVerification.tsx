import React, { useEffect, useState } from 'react'
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  ArrowPathIcon,
  InformationCircleIcon,
  ServerIcon
} from '@heroicons/react/24/outline'
import { useSiigoCheckout } from '../../hooks/useSiigoCheckout'

interface StockError {
  productCode: string
  productName: string
  requested: number
  available: number
  error: string
}

interface SiigoStockVerificationProps {
  onStockVerified?: (verified: boolean) => void
  className?: string
}

export const SiigoStockVerification: React.FC<SiigoStockVerificationProps> = ({
  onStockVerified,
  className = ''
}) => {
  const {
    verifyingStock,
    stockVerified,
    lastStockCheck,
    verifyStock,
    getStockStatus,
    isStockVerificationFresh
  } = useSiigoCheckout()

  const [stockErrors, setStockErrors] = useState<StockError[]>([])
  const [showDetails, setShowDetails] = useState(false)

  const handleVerifyStock = async () => {
    const result = await verifyStock()
    
    if (!result.success) {
      setStockErrors(result.errors)
      setShowDetails(true)
    } else {
      setStockErrors([])
      setShowDetails(false)
    }

    onStockVerified?.(result.success)
  }

  const stockStatus = getStockStatus()
  const isFresh = isStockVerificationFresh()

  // Auto-verify on mount if not verified or stale
  useEffect(() => {
    if (!stockVerified || !isFresh) {
      // fire and forget; UI will reflect in-progress state
      handleVerifyStock()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Stock Verification Status */}
      <div className={`border rounded-lg p-4 ${
        stockStatus.status === 'verified' && isFresh
          ? 'border-green-200 bg-green-50'
          : stockStatus.status === 'checking'
          ? 'border-blue-200 bg-blue-50'
          : 'border-yellow-200 bg-yellow-50'
      }`}>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            {stockStatus.status === 'checking' ? (
              <ArrowPathIcon className="h-6 w-6 text-blue-600 animate-spin" />
            ) : stockStatus.status === 'verified' && isFresh ? (
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            ) : (
              <ClockIcon className="h-6 w-6 text-yellow-600" />
            )}
            
            <div>
              <h3 className={`font-semibold ${
                stockStatus.status === 'verified' && isFresh
                  ? 'text-green-800'
                  : stockStatus.status === 'checking'
                  ? 'text-blue-800'
                  : 'text-yellow-800'
              }`}>
                🇨🇴 Verificación SIIGO
              </h3>
              <p className={`text-sm ${stockStatus.color}`}>
                {stockStatus.message}
              </p>
              {lastStockCheck && (
                <p className="text-xs text-gray-500 mt-1">
                  Última verificación: {lastStockCheck.toLocaleTimeString('es-CO')}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={handleVerifyStock}
            disabled={verifyingStock}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              verifyingStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : stockStatus.status === 'verified' && isFresh
                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
            }`}
          >
            {verifyingStock ? (
              <>
                <ArrowPathIcon className="h-4 w-4 animate-spin" />
                <span>Verificando...</span>
              </>
            ) : (
              <>
                <ServerIcon className="h-4 w-4" />
                <span>
                  {stockStatus.status === 'verified' && isFresh 
                    ? 'Re-verificar' 
                    : 'Verificar Stock'
                  }
                </span>
              </>
            )}
          </button>
        </div>

        {/* Stock Errors */}
        {stockErrors.length > 0 && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-red-800">
                Productos con problemas de stock:
              </h4>
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="text-xs text-red-600 hover:text-red-800 underline"
              >
                {showDetails ? 'Ocultar detalles' : 'Ver detalles'}
              </button>
            </div>

            {showDetails && (
              <div className="space-y-2">
                {stockErrors.map((error, index) => (
                  <div
                    key={index}
                    className="bg-red-100 border border-red-200 rounded-md p-3"
                  >
                    <div className="flex items-start space-x-3">
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="font-medium text-red-800 text-sm">
                          {error.productName}
                        </p>
                        <p className="text-red-700 text-xs">
                          Código: {error.productCode}
                        </p>
                        <p className="text-red-700 text-xs mt-1">
                          <strong>Problema:</strong> {error.error}
                        </p>
                        {error.available > 0 && (
                          <p className="text-red-700 text-xs">
                            Solicitado: {error.requested} • Disponible: {error.available}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Action suggestions */}
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <div className="flex items-start space-x-3">
                <InformationCircleIcon className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-red-700">
                  <p className="font-medium mb-1">¿Qué puedes hacer?</p>
                  <ul className="text-xs space-y-1">
                    <li>• Reduce la cantidad de productos con stock insuficiente</li>
                    <li>• Elimina productos no disponibles del carrito</li>
                    <li>• Contacta soporte si necesitas ayuda: +57 (1) 234-5678</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Information about SIIGO integration */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Verificación en Tiempo Real</p>
            <p className="text-xs">
              Verificamos la disponibilidad directamente desde nuestro sistema de inventario SIIGO 
              para garantizar que todos los productos estén disponibles antes del pago.
            </p>
          </div>
        </div>
      </div>

      {/* Require fresh verification for payment */}
      {stockVerified && !isFresh && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <ExclamationTriangleIcon className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-orange-700">
              <p className="font-medium mb-1">Verificación Expirada</p>
              <p className="text-xs">
                La verificación de stock tiene más de 5 minutos. 
                Por favor, verifica nuevamente antes de proceder al pago.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
