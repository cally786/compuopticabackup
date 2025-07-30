// TemplateGrid Component
// Optimized grid layout for displaying email templates

import React, { memo, useMemo } from 'react'
import {
  PlusIcon,
  PaperAirplaneIcon,
  PencilIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline'
import type { TemplateGridProps } from '../../../types/email'
import {
  formatDate,
  getTemplateCategoryColor,
  getTemplateCategoryText
} from '../../../utils/emailUtils'

const TemplateGrid: React.FC<TemplateGridProps> = memo(({
  templates,
  onSendTestEmail,
  onCreateTemplate
}) => {
  // Memoize template statistics for performance
  const templateStats = useMemo(() => ({
    total: templates.length,
    active: templates.filter(t => t.isActive).length,
    transactional: templates.filter(t => t.category === 'transactional').length
  }), [templates])
  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Templates de Email</h3>
          <button 
            onClick={onCreateTemplate}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors flex items-center gap-2"
          >
            <PlusIcon className="h-4 w-4" />
            Nuevo Template
          </button>
        </div>
      </div>

      <div className="p-6">
        {templates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <div key={template.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    getTemplateCategoryColor(template.category)
                  }`}>
                    {getTemplateCategoryText(template.category)}
                  </span>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onSendTestEmail(template.id)}
                      className="text-blue-600 hover:text-blue-700 p-1 rounded transition-colors"
                      title="Enviar prueba"
                    >
                      <PaperAirplaneIcon className="h-4 w-4" />
                    </button>
                    <button
                      className="text-gray-600 hover:text-gray-700 p-1 rounded transition-colors"
                      title="Editar template"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                {/* Content */}
                <h4 className="font-semibold text-gray-900 mb-2">{template.name}</h4>
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{template.subject}</p>
                
                {/* Variables */}
                <div className="text-xs text-gray-500 mb-4">
                  <p className="font-medium mb-1">Variables:</p>
                  <div className="flex flex-wrap gap-1">
                    {template.variables && template.variables.length > 0 ? (
                      template.variables.map((variable, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700"
                        >
                          {variable}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400">No hay variables definidas</span>
                    )}
                  </div>
                </div>
                
                {/* Footer */}
                <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    template.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {template.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                  <p className="text-xs text-gray-500">
                    {formatDate(template.updatedAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-12">
            <div className="text-gray-500">
              <DocumentTextIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No hay templates</p>
              <p className="text-sm mb-4">Crea tu primer template de email para comenzar</p>
              <button
                onClick={onCreateTemplate}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors inline-flex items-center gap-2"
              >
                <PlusIcon className="h-4 w-4" />
                Crear Primer Template
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Template Statistics */}
      {templates.length > 0 && (
        <div className="px-6 pb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Resumen de Templates</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{templateStats.total}</p>
                <p className="text-gray-600">Total Templates</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{templateStats.active}</p>
                <p className="text-gray-600">Activos</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-600">{templateStats.transactional}</p>
                <p className="text-gray-600">Transaccionales</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

TemplateGrid.displayName = 'TemplateGrid'

export default TemplateGrid