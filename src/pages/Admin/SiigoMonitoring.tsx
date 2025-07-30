import React, { useState, useEffect } from 'react'
import {
  CloudArrowUpIcon,
  CloudArrowDownIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  ClockIcon,
  ChartBarIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  PlayIcon
} from '@heroicons/react/24/outline'
import { supabase } from '../../services/supabase'


interface SyncStatus {
  job_name: string;
  last_run: string | null;
  status: 'success' | 'error' | 'running';
  records_processed: number;
  error_message: string | null;
  next_scheduled: string | null;
}

interface SyncLog {
  id: string;
  job_name: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  records_processed: number;
  records_updated: number;
  error_message: string | null;
  created_at: string;
}

interface SyncMetrics {
  job_name: string;
  total_runs: number;
  successful_runs: number;
  failed_runs: number;
  success_rate: number;
  avg_duration_ms: number;
  total_records_processed: number;
}

const SiigoMonitoring: React.FC = () => {
  const [syncStatus, setSyncStatus] = useState<SyncStatus[]>([])
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([])
  const [syncMetrics, setSyncMetrics] = useState<SyncMetrics[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [triggeringJob, setTriggeringJob] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'config'>('overview')

  const fetchSyncStatus = async () => {
    try {
      const { data, error } = await supabase.rpc('get_latest_sync_status')
      if (error) throw error
      setSyncStatus(data || [])
    } catch (err) {
      console.error('Error fetching sync status:', err)
      setError('Error al cargar el estado de sincronización')
    }
  }

  const fetchSyncLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('sync_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20)
      
      if (error) throw error
      setSyncLogs(data || [])
    } catch (err) {
      console.error('Error fetching sync logs:', err)
    }
  }

  const fetchSyncMetrics = async () => {
    try {
      const { data: logs, error } = await supabase
        .from('sync_logs')
        .select('*')
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      
      if (error) throw error
      
      // Calculate metrics manually
      const metrics = logs?.reduce((acc: any, log) => {
        const job = log.job_name
        if (!acc[job]) {
          acc[job] = {
            job_name: job,
            total_runs: 0,
            successful_runs: 0,
            failed_runs: 0,
            success_rate: 0,
            avg_duration_ms: 0,
            total_records_processed: 0,
            total_duration: 0
          }
        }
        
        acc[job].total_runs++
        if (log.status === 'success') acc[job].successful_runs++
        if (log.status === 'error') acc[job].failed_runs++
        acc[job].total_records_processed += log.records_processed || 0
        acc[job].total_duration += log.duration_ms || 0
        
        return acc
      }, {})
      
      const metricsArray = Object.values(metrics || {}).map((m: any) => ({
        ...m,
        success_rate: m.total_runs > 0 ? (m.successful_runs / m.total_runs * 100) : 0,
        avg_duration_ms: m.total_runs > 0 ? (m.total_duration / m.total_runs) : 0
      }))
      
      setSyncMetrics(metricsArray)
    } catch (err) {
      console.error('Error fetching sync metrics:', err)
    }
  }

  const triggerManualSync = async (jobType: 'inventory' | 'sales') => {
    setTriggeringJob(jobType)
    try {
      const { data, error } = await supabase.rpc('trigger_sync_job', { 
        job_type: jobType 
      })
      
      if (error) throw error
      
      // Refresh status after a short delay
      setTimeout(() => {
        fetchSyncStatus()
        fetchSyncLogs()
      }, 2000)
      
    } catch (err) {
      console.error('Error triggering manual sync:', err)
      setError(`Error al ejecutar sincronización ${jobType}`)
    } finally {
      setTriggeringJob(null)
    }
  }

  const formatDuration = (ms: number | null) => {
    if (!ms) return 'N/A'
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(1)}s`
  }

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString('es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-100'
      case 'error': return 'text-red-600 bg-red-100'
      case 'running': return 'text-blue-600 bg-blue-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return CheckCircleIcon
      case 'error': return XCircleIcon
      case 'running': return ClockIcon
      default: return ExclamationTriangleIcon
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([
        fetchSyncStatus(),
        fetchSyncLogs(),
        fetchSyncMetrics()
      ])
      setLoading(false)
    }

    loadData()

    // Auto-refresh every 30 seconds
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-gray-200 h-32 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Monitoreo SIIGO
        </h1>
        <div className="text-sm text-gray-500">
          Última actualización: {new Date().toLocaleTimeString('es-CO')}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-400 mr-2 flex-shrink-0 mt-0.5" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Resumen', icon: ChartBarIcon },
            { id: 'history', name: 'Historial', icon: DocumentTextIcon },
            { id: 'config', name: 'Configuración', icon: Cog6ToothIcon }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {syncStatus.map((status) => {
              const StatusIcon = getStatusIcon(status.status)
              return (
                <div key={status.job_name} className="bg-white rounded-lg shadow border">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">
                          {status.job_name.replace('siigo-sync-', '').toUpperCase()}
                        </h3>
                        <div className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(status.status)}`}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.status.toUpperCase()}
                        </div>
                      </div>
                      <ChartBarIcon className="h-8 w-8 text-gray-400" />
                    </div>
                    
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Última ejecución:</span>
                        <span className="text-gray-900">
                          {status.last_run ? formatDateTime(status.last_run) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Registros procesados:</span>
                        <span className="text-gray-900">{status.records_processed}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Próxima ejecución:</span>
                        <span className="text-gray-900">
                          {status.next_scheduled ? formatDateTime(status.next_scheduled) : 'N/A'}
                        </span>
                      </div>
                    </div>

                    {status.error_message && (
                      <div className="mt-4 p-3 bg-red-50 rounded-md">
                        <p className="text-sm text-red-700">{status.error_message}</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Manual Triggers */}
          <div className="bg-white rounded-lg shadow border">
            <div className="p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Sincronización Manual
              </h2>
              <div className="flex space-x-4">
                <button
                  onClick={() => triggerManualSync('inventory')}
                  disabled={triggeringJob === 'inventory'}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PlayIcon className="w-4 h-4 mr-2" />
                  {triggeringJob === 'inventory' ? 'Ejecutando...' : 'Sincronizar Inventario'}
                </button>
                <button
                  onClick={() => triggerManualSync('sales')}
                  disabled={triggeringJob === 'sales'}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PlayIcon className="w-4 h-4 mr-2" />
                  {triggeringJob === 'sales' ? 'Ejecutando...' : 'Sincronizar Ventas'}
                </button>
              </div>
            </div>
          </div>

          {/* Metrics */}
          {syncMetrics.length > 0 && (
            <div className="bg-white rounded-lg shadow border">
              <div className="p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Métricas (Últimas 24 horas)
                </h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Job
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Ejecuciones
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Éxito %
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Duración Prom.
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Registros
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {syncMetrics.map((metric) => (
                        <tr key={metric.job_name}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {metric.job_name.replace('siigo-sync-', '')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.total_runs} ({metric.successful_runs}✓ / {metric.failed_runs}✗)
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <span className={`font-medium ${metric.success_rate >= 90 ? 'text-green-600' : metric.success_rate >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>
                              {metric.success_rate.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDuration(metric.avg_duration_ms)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.total_records_processed.toLocaleString('es-CO')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-lg shadow border">
          <div className="p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Logs Recientes
            </h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Job
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Inicio
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Duración
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Registros
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Error
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {syncLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {log.job_name.replace('siigo-sync-', '')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(log.status)}`}>
                          {log.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDateTime(log.started_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDuration(log.duration_ms)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.records_processed}/{log.records_updated}
                      </td>
                      <td className="px-6 py-4 text-sm text-red-600 max-w-xs truncate">
                        {log.error_message || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Configuration Tab */}
      {activeTab === 'config' && (
        <div className="bg-white rounded-lg shadow border p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            Configuración de Cron Jobs
          </h2>
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center">
                <ExclamationTriangleIcon className="h-5 w-5 text-blue-600 mr-3" />
                <p className="text-blue-800">
                  Los cron jobs se ejecutan automáticamente en Supabase. Para modificar intervalos, actualice la migración de cron jobs.
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Sincronización de Inventario</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Intervalo: Cada hora (0 * * * *)</li>
                  <li>• Edge Function: sync-inventory</li>
                  <li>• Actualiza cache de productos desde SIIGO</li>
                  <li>• Logs en tabla: sync_logs</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Sincronización de Ventas</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Intervalo: Cada 30 minutos (*/30 * * * *)</li>
                  <li>• Edge Function: sync-sales</li>
                  <li>• Procesa órdenes pendientes hacia SIIGO</li>
                  <li>• Crea facturas automáticamente</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SiigoMonitoring