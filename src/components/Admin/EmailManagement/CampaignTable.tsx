// CampaignTable Component
// Optimized table for displaying and managing email campaigns

import React, { memo, useMemo } from 'react'
import {
  PlusIcon,
  EyeIcon,
  PencilIcon,
  PaperAirplaneIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import type { CampaignTableProps } from '../../../types/email'
import {
  formatDate,
  formatNumber,
  formatPercentage,
  getCampaignStatusIcon,
  getCampaignStatusText,
  getCampaignStatusColor,
  calculatePercentage
} from '../../../utils/emailUtils'

const CampaignTable: React.FC<CampaignTableProps> = memo(({
  campaigns,
  onPauseCampaign,
  onResumeCampaign,
  onCreateCampaign
}) => {
  // Memoize campaign calculations for performance
  const campaignData = useMemo(() => 
    campaigns.map(campaign => ({
      ...campaign,
      sentRate: calculatePercentage(campaign.sentCount, campaign.recipientCount),
      openRate: calculatePercentage(campaign.openCount, campaign.sentCount),
      clickRate: calculatePercentage(campaign.clickCount, campaign.openCount)
    })), [campaigns]
  )

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Campañas de Email</h3>
          <button
            onClick={onCreateCampaign}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors flex items-center gap-2"
          >
            <PlusIcon className="h-4 w-4" />
            Nueva Campaña
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Campaña
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Enviados
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Abiertos
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Clics
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Fecha
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {campaignData.map((campaign) => {
              const StatusIcon = getCampaignStatusIcon(campaign.status)
              
              return (
                <tr key={campaign.id} className="hover:bg-gray-50">
                  {/* Campaign Info */}
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{campaign.name}</p>
                      <p className="text-sm text-gray-500 truncate max-w-xs">{campaign.subject}</p>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800 mt-1">
                        {campaign.type}
                      </span>
                    </div>
                  </td>
                  
                  {/* Status */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <StatusIcon className="h-4 w-4 text-gray-500" />
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCampaignStatusColor(campaign.status)}`}>
                        {getCampaignStatusText(campaign.status)}
                      </span>
                    </div>
                  </td>
                  
                  {/* Sent Stats */}
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      <p className="font-semibold text-gray-900">
                        {formatNumber(campaign.sentCount)}/{formatNumber(campaign.recipientCount)}
                      </p>
                      <p className="text-gray-500">{campaign.sentRate}</p>
                    </div>
                  </td>
                  
                  {/* Open Stats */}
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      <p className="font-semibold text-gray-900">{formatNumber(campaign.openCount)}</p>
                      <p className="text-gray-500">{campaign.openRate}</p>
                    </div>
                  </td>
                  
                  {/* Click Stats */}
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      <p className="font-semibold text-gray-900">{formatNumber(campaign.clickCount)}</p>
                      <p className="text-gray-500">{campaign.clickRate}</p>
                    </div>
                  </td>
                  
                  {/* Date */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {campaign.sentAt ? formatDate(campaign.sentAt) : 
                     campaign.scheduledAt ? `Programada: ${formatDate(campaign.scheduledAt)}` :
                     formatDate(campaign.createdAt)}
                  </td>
                  
                  {/* Actions */}
                  <td className="px-6 py-4 text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        className="text-blue-600 hover:text-blue-700 p-1 rounded transition-colors"
                        title="Ver detalles"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      
                      {campaign.status === 'sending' && (
                        <button
                          onClick={() => onPauseCampaign(campaign.id)}
                          className="text-orange-600 hover:text-orange-700 p-1 rounded transition-colors"
                          title="Pausar campaña"
                        >
                          <ExclamationTriangleIcon className="h-4 w-4" />
                        </button>
                      )}
                      
                      {campaign.status === 'paused' && (
                        <button
                          onClick={() => onResumeCampaign(campaign.id)}
                          className="text-green-600 hover:text-green-700 p-1 rounded transition-colors"
                          title="Reanudar campaña"
                        >
                          <PaperAirplaneIcon className="h-4 w-4" />
                        </button>
                      )}
                      
                      {campaign.status === 'draft' && (
                        <button
                          className="text-green-600 hover:text-green-700 p-1 rounded transition-colors"
                          title="Editar campaña"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      
      {campaigns.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500">
            <PaperAirplaneIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">No hay campañas</p>
            <p className="text-sm">Crea tu primera campaña de email para comenzar</p>
            <button
              onClick={onCreateCampaign}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
            >
              Crear Primera Campaña
            </button>
          </div>
        </div>
      )}
    </div>
  )
})

CampaignTable.displayName = 'CampaignTable'

export default CampaignTable