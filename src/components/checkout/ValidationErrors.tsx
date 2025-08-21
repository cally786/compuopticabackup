import React from 'react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'

interface ValidationErrorsProps {
  errors: Record<string, string>
}

export const ValidationErrors: React.FC<ValidationErrorsProps> = ({ errors }) => {
  if (Object.keys(errors).length === 0) return null

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <ExclamationTriangleIcon className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
        <div>
          <h4 className="text-sm font-medium text-red-900 mb-2">
            Por favor corrige los siguientes errores:
          </h4>
          <ul className="text-sm text-red-700 space-y-1">
            {Object.entries(errors).map(([key, error]) => (
              <li key={key}>• {error}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}