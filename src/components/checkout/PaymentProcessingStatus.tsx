import React from 'react'
import { CheckCircleIcon } from '@heroicons/react/24/outline'

interface PaymentProcessingStatusProps {
  isProcessing: boolean
  isCompleted: boolean
  transactionId: string | null
}

export const PaymentProcessingStatus: React.FC<PaymentProcessingStatusProps> = ({
  isProcessing,
  isCompleted,
  transactionId
}) => {
  if (!isProcessing && !isCompleted) return null

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
      <div className="flex items-center justify-center">
        {isCompleted ? (
          <div className="text-center">
            <CheckCircleIcon className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-900">¡Pago Confirmado!</h3>
            <p className="text-green-700 mb-2">Tu pedido ha sido procesado exitosamente</p>
            <p className="text-sm text-green-600">Redirigiendo a la página de confirmación...</p>
            {transactionId && (
              <p className="text-xs text-green-600 mt-3 font-mono bg-green-100 px-2 py-1 rounded">
                ID: {transactionId}
              </p>
            )}
            <div className="mt-4">
              <div className="animate-pulse flex justify-center">
                <div className="w-16 h-1 bg-green-600 rounded-full"></div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-semibold text-blue-900">Confirmando Pago</h3>
            <p className="text-blue-700">Verificando transacción...</p>
            {transactionId && (
              <p className="text-xs text-blue-600 mt-2">ID: {transactionId}</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}