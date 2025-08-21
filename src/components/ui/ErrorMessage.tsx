// ================================================================
// ERROR MESSAGE - Componente de mensaje de error reutilizable
// ================================================================

import React from 'react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import Button from './Button'

interface ErrorMessageProps {
  title?: string
  message: string
  showRetry?: boolean
  onRetry?: () => void
  className?: string
}

export function ErrorMessage({ 
  title = 'Error', 
  message, 
  showRetry = false, 
  onRetry, 
  className = '' 
}: ErrorMessageProps) {
  return (
    <div className={`bg-red-50 border border-red-200 rounded-lg p-6 ${className}`}>
      <div className="flex items-start">
        <ExclamationTriangleIcon className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
        <div className="ml-3 flex-1">
          <h3 className="text-lg font-medium text-red-900 mb-2">{title}</h3>
          <p className="text-red-700 mb-4">{message}</p>
          {showRetry && onRetry && (
            <Button onClick={onRetry} variant="outline" size="sm">
              Reintentar
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ErrorMessage