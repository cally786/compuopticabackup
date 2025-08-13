import React, { useState, useCallback, memo } from 'react'
import {
  ChartBarIcon,
  DocumentTextIcon,
  PaperAirplaneIcon,
  ClockIcon,
  CogIcon,
  PlusIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

// Modular Components
import EmailStatsCard from '../../components/Admin/EmailManagement/EmailStatsCard'
import CampaignTable from '../../components/Admin/EmailManagement/CampaignTable'
import TemplateGrid from '../../components/Admin/EmailManagement/TemplateGrid'
import EmailLogsTable from '../../components/Admin/EmailManagement/EmailLogsTable'
import EmailSettings from '../../components/Admin/EmailManagement/EmailSettings'

// Hooks and Types
import { useEmailManagement, useEmailSearch, useEmailSettings } from '../../hooks/useEmailManagement'
import type { EmailManagementTab } from '../../types/email'

// Overview Component for Recent Campaigns and Performance
const EmailOverview = memo(() => {
  const { campaigns, emailStats, emailPerformanceByType } = useEmailManagement()
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Campaigns */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Campañas Recientes</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {campaigns.slice(0, 3).map((campaign) => (
              <div key={campaign.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <PaperAirplaneIcon className="h-5 w-5 text-blue-500" />
                  <div>
                    <h4 className="font-medium text-gray-900">{campaign.name}</h4>
                    <p className="text-sm text-gray-600 truncate max-w-xs">{campaign.subject}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {campaign.status === 'sent' ? 'Enviada' : campaign.status}
                  </span>
                  <p className="text-sm text-gray-600 mt-1">
                    {campaign.sentCount.toLocaleString()}/{campaign.recipientCount.toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Email Performance */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Rendimiento de Emails</h3>
        </div>
        <div className="p-6">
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
    </div>
  )
})

EmailOverview.displayName = 'EmailOverview'

const EmailManagement: React.FC = memo(() => {
  const [activeTab, setActiveTab] = useState<EmailManagementTab>('overview')
  const [showNewCampaign, setShowNewCampaign] = useState(false)
  
  // Custom hooks for data management
  const {
    loading,
    selectedTimeRange,
    emailStats,
    campaigns,
    templates,
    emailLogs,
    emailPerformanceByType,
    setSelectedTimeRange,
    handlePauseCampaign,
    handleResumeCampaign,
    handleSendTestEmail
  } = useEmailManagement()
  
  const { searchTerm, setSearchTerm, clearSearch } = useEmailSearch()
  const { saveSettings } = useEmailSettings()
  
  // Callback handlers with memoization
  const handleCreateCampaign = useCallback(() => {
    setShowNewCampaign(true)
    toast.info('Función de crear campaña en desarrollo')
  }, [])
  
  const handleCreateTemplate = useCallback(() => {
    toast.info('Función de crear template en desarrollo')
  }, [])
  
  const handleRefreshLogs = useCallback(() => {
    toast.success('Logs actualizados')
  }, [])

  // Memoized tab configuration for performance
  const tabConfig = [
    { id: 'overview', name: 'Resumen', icon: ChartBarIcon },
    { id: 'campaigns', name: 'Campañas', icon: PaperAirplaneIcon, count: campaigns.length },
    { id: 'templates', name: 'Templates', icon: DocumentTextIcon, count: templates.length },
    { id: 'logs', name: 'Logs', icon: ClockIcon, count: emailLogs.length },
    { id: 'settings', name: 'Configuración', icon: CogIcon }
  ] as const

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Emails</h1>
          <p className="text-gray-600">
            Sistema completo de comunicación con clientes
          </p>
        </div>
        
        {/* Actions */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleCreateCampaign}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <PlusIcon className="h-5 w-5" />
            Nueva Campaña
          </button>
        </div>
      </div>

      {/* Email Statistics */}
      {emailStats && (
        <EmailStatsCard 
          stats={emailStats}
          timeRange={selectedTimeRange}
          onTimeRangeChange={setSelectedTimeRange}
          emailPerformanceByType={emailPerformanceByType}
        />
      )}

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabConfig.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as EmailManagementTab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.name}</span>
              {tab.count !== undefined && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  activeTab === tab.id ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <EmailOverview />}

      {activeTab === 'campaigns' && (
        <CampaignTable
          campaigns={campaigns}
          onPauseCampaign={handlePauseCampaign}
          onResumeCampaign={handleResumeCampaign}
          onCreateCampaign={handleCreateCampaign}
        />
      )}

      {activeTab === 'templates' && (
        <TemplateGrid
          templates={templates}
          onSendTestEmail={handleSendTestEmail}
          onCreateTemplate={handleCreateTemplate}
        />
      )}

      {activeTab === 'logs' && (
        <EmailLogsTable
          logs={emailLogs}
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          onRefresh={handleRefreshLogs}
        />
      )}

      {activeTab === 'settings' && (
        <EmailSettings onSave={saveSettings} />
      )}
    </div>
  )
})

EmailManagement.displayName = 'EmailManagement'

export default EmailManagement