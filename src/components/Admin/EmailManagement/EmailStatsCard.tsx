// EmailStatsCard Component
// Displays email statistics in an optimized, reusable card format

import React, { memo } from 'react'
import {
  PaperAirplaneIcon,
  CheckCircleIcon,
  EyeIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline'
import type { EmailStatsCardProps, TimeRange } from '../../../types/email'
import { formatNumber, formatPercentage, getTimeRangeText } from '../../../utils/emailUtils'

const EmailStatsCard: React.FC<EmailStatsCardProps> = memo(({
  stats,
  timeRange,
  onTimeRangeChange,
  emailPerformanceByType
}) => {
  const deliveryRate = stats.sent > 0 ? (stats.delivered / stats.sent) * 100 : 0

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Estadísticas de Email</h2>
        <div className="flex space-x-2">
          {(['7d', '30d', '90d'] as const).map((range) => (
            <button
              key={range}
              onClick={() => onTimeRangeChange(range)}
              className={`px-3 py-2 text-sm rounded-md transition-colors ${
                timeRange === range
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {getTimeRangeText(range)}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Sent */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Emails Enviados</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(stats.sent)}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <PaperAirplaneIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        {/* Delivery Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Entrega</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatPercentage(deliveryRate)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {formatNumber(stats.delivered)} entregados
          </p>
        </div>

        {/* Open Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Apertura</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatPercentage(stats.openRate)}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <EyeIcon className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {formatNumber(stats.opened)} abiertos
          </p>
        </div>

        {/* Click Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Clics</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatPercentage(stats.clickRate)}
              </p>
            </div>
            <div className="p-3 bg-indigo-100 rounded-full">
              <ChartBarIcon className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {formatNumber(stats.clicked)} clics
          </p>
        </div>
      </div>

      {/* Performance Summary */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Rendimiento de Emails</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Confirmaciones de Pedido</span>
            <div className="text-right">
              <span className="text-sm font-semibold text-gray-900">
                {emailPerformanceByType?.orderConfirmations.total > 0 
                  ? `${emailPerformanceByType.orderConfirmations.deliveryRate.toFixed(1)}%`
                  : 'N/A'
                }
              </span>
              <p className="text-xs text-gray-500">Tasa de entrega</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Notificaciones de Envío</span>
            <div className="text-right">
              <span className="text-sm font-semibold text-gray-900">
                {emailPerformanceByType?.shippingNotifications.total > 0 
                  ? `${emailPerformanceByType.shippingNotifications.deliveryRate.toFixed(1)}%`
                  : 'N/A'
                }
              </span>
              <p className="text-xs text-gray-500">Tasa de entrega</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Marketing</span>
            <div className="text-right">
              <span className="text-sm font-semibold text-gray-900">
                {emailPerformanceByType?.marketing.total > 0 
                  ? `${emailPerformanceByType.marketing.openRate.toFixed(1)}%`
                  : 'N/A'
                }
              </span>
              <p className="text-xs text-gray-500">Tasa de apertura</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Newsletters</span>
            <div className="text-right">
              <span className="text-sm font-semibold text-gray-900">
                {emailPerformanceByType?.newsletters.total > 0 
                  ? `${emailPerformanceByType.newsletters.clickRate.toFixed(1)}%`
                  : 'N/A'
                }
              </span>
              <p className="text-xs text-gray-500">Tasa de clics</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

EmailStatsCard.displayName = 'EmailStatsCard'

export default EmailStatsCard