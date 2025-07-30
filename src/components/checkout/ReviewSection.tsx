import React from 'react'
import { CheckCircleIcon, PencilIcon } from '@heroicons/react/24/outline'

interface ReviewSectionProps {
  title: string
  icon: React.ComponentType<{ className?: string }>
  onEdit: () => void
  children: React.ReactNode
  isComplete: boolean
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  title,
  icon: Icon,
  onEdit,
  children,
  isComplete
}) => (
  <div className={`
    border rounded-lg p-4 transition-all
    ${isComplete 
      ? 'border-green-200 bg-green-50' 
      : 'border-yellow-200 bg-yellow-50'
    }
  `}>
    <div className="flex items-start justify-between mb-3">
      <div className="flex items-center gap-2">
        <Icon className={`w-5 h-5 ${isComplete ? 'text-green-600' : 'text-yellow-600'}`} />
        <h3 className={`font-medium ${isComplete ? 'text-green-900' : 'text-yellow-900'}`}>
          {title}
        </h3>
        {isComplete && (
          <CheckCircleIcon className="w-4 h-4 text-green-600" />
        )}
      </div>
      <button
        onClick={onEdit}
        className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
      >
        <PencilIcon className="w-4 h-4" />
        Editar
      </button>
    </div>
    <div className={`text-sm ${isComplete ? 'text-green-800' : 'text-yellow-800'}`}>
      {children}
    </div>
  </div>
)