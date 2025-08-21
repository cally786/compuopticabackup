// EmailLogsTable Component
// Optimized table for displaying email logs with search and filtering

import React, { memo, useMemo } from 'react'
import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  ClockIcon
} from '@heroicons/react/24/outline'
import type { EmailLogsTableProps } from '../../../types/email'
import {
  formatDate,
  getLogStatusIcon,
  getLogStatusText,
  getLogStatusColor,
  getCategoryText,
  getCategoryColor,
  filterEmailLogs
} from '../../../utils/emailUtils'

const EmailLogsTable: React.FC<EmailLogsTableProps> = memo(({
  logs,
  searchTerm,
  onSearchTermChange,
  onRefresh
}) => {
  // Filter logs based on search term
  const filteredLogs = useMemo(() => 
    filterEmailLogs(logs, searchTerm), 
    [logs, searchTerm]
  )

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Logs de Email</h3>
          <div className="flex items-center space-x-4">
            {/* Search Input */}
            <div className="relative">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por email o asunto..."
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
              />
            </div>
            
            {/* Refresh Button */}
            <button 
              onClick={onRefresh}
              className="p-2 text-gray-500 hover:text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              title="Actualizar logs"
            >
              <ArrowPathIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
        
        {/* Search Results Info */}
        {searchTerm && (
          <div className="mt-2 text-sm text-gray-600">
            Mostrando {filteredLogs.length} de {logs.length} logs
            {searchTerm && ` para "${searchTerm}"`}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Destinatario
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Asunto
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Categoría
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Enviado
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredLogs.map((log) => {
              const StatusIcon = getLogStatusIcon(log.status)
              
              return (
                <tr key={log.id} className="hover:bg-gray-50">
                  {/* Recipient */}
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      <p className="font-medium text-gray-900">{log.to}</p>
                      {log.templateId && (
                        <p className="text-gray-500 text-xs">Template: {log.templateId}</p>
                      )}
                      {log.campaignId && (
                        <p className="text-gray-500 text-xs">Campaña: {log.campaignId}</p>
                      )}
                    </div>
                  </td>
                  
                  {/* Subject */}
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-900 truncate max-w-xs" title={log.subject}>
                      {log.subject}
                    </p>
                  </td>
                  
                  {/* Category */}
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(log.category)}`}>
                      {getCategoryText(log.category)}
                    </span>
                  </td>
                  
                  {/* Status */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <StatusIcon className={`h-4 w-4 ${getLogStatusColor(log.status)}`} />
                      <span className="text-sm text-gray-900">{getLogStatusText(log.status)}</span>
                    </div>
                    {log.errorMessage && (
                      <p className="text-xs text-red-600 mt-1" title={log.errorMessage}>
                        Error: {log.errorMessage}
                      </p>
                    )}
                    
                    {/* Delivery Timeline */}
                    <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                      {log.deliveredAt && (
                        <p>✓ Entregado: {formatDate(log.deliveredAt)}</p>
                      )}
                      {log.openedAt && (
                        <p>👁 Abierto: {formatDate(log.openedAt)}</p>
                      )}
                      {log.clickedAt && (
                        <p>🔗 Clic: {formatDate(log.clickedAt)}</p>
                      )}
                    </div>
                  </td>
                  
                  {/* Sent Date */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div>
                      <p>{formatDate(log.sentAt)}</p>
                      {log.deliveredAt && (
                        <p className="text-xs text-green-600">
                          Entregado en {Math.round((new Date(log.deliveredAt).getTime() - new Date(log.sentAt).getTime()) / 1000)}s
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Empty States */}
      {filteredLogs.length === 0 && logs.length > 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500">
            <MagnifyingGlassIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">No se encontraron logs</p>
            <p className="text-sm">Intenta con otros términos de búsqueda</p>
            <button
              onClick={() => onSearchTermChange('')}
              className="mt-4 text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Limpiar búsqueda
            </button>
          </div>
        </div>
      )}

      {logs.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500">
            <ClockIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">No hay logs de email</p>
            <p className="text-sm">Los logs aparecerán aquí cuando se envíen emails</p>
          </div>
        </div>
      )}

      {/* Pagination Info */}
      {filteredLogs.length > 0 && (
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-700">
              Mostrando <span className="font-medium">{filteredLogs.length}</span> logs
            </p>
            <div className="text-sm text-gray-500">
              Última actualización: {new Date().toLocaleTimeString('es-CO')}
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

EmailLogsTable.displayName = 'EmailLogsTable'

export default EmailLogsTable