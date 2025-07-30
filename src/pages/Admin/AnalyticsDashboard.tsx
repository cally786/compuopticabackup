import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  ShoppingBagIcon,
  UsersIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarIcon,
  MapPinIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  GlobeAmericasIcon,
  ClockIcon,
  EyeIcon,
  HeartIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'

// Analytics interfaces
interface SalesMetrics {
  totalRevenue: number
  revenueGrowth: number
  avgOrderValue: number
  avgOrderGrowth: number
  conversionRate: number
  conversionGrowth: number
  refundRate: number
  refundGrowth: number
}

interface TopCategory {
  name: string
  revenue: number
  orders: number
  growth: number
}

interface TopBrand {
  name: string
  revenue: number
  units: number
  avgPrice: number
  growth: number
}

interface GeographicData {
  city: string
  department: string
  orders: number
  revenue: number
  percentage: number
}

interface DeviceData {
  device: 'mobile' | 'desktop' | 'tablet'
  sessions: number
  orders: number
  conversionRate: number
  revenue: number
}

interface TrafficSource {
  source: string
  sessions: number
  orders: number
  conversionRate: number
  revenue: number
}

interface HourlyData {
  hour: number
  orders: number
  revenue: number
}

const AnalyticsDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d')
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'customers' | 'traffic'>('overview')

  // Mock analytics data - in real app would fetch from API/MCP
  const salesMetrics: SalesMetrics = {
    totalRevenue: 128456700, // $1,284,567 COP
    revenueGrowth: 18.5,
    avgOrderValue: 52300000, // $523,000 COP
    avgOrderGrowth: 12.3,
    conversionRate: 3.8,
    conversionGrowth: 0.5,
    refundRate: 2.1,
    refundGrowth: -0.3
  }

  const topCategories: TopCategory[] = [
    { name: 'Aviador', revenue: 45230000, orders: 156, growth: 22.1 },
    { name: 'Wayfarer', revenue: 38950000, orders: 142, growth: 18.7 },
    { name: 'Cat Eye', revenue: 22340000, orders: 89, growth: 15.3 },
    { name: 'Deportivos', revenue: 19870000, orders: 78, growth: 8.9 },
    { name: 'Clásicas', revenue: 15600000, orders: 67, growth: 12.4 }
  ]

  const topBrands: TopBrand[] = [
    { name: 'Ray-Ban', revenue: 67890000, units: 234, avgPrice: 29000000, growth: 19.8 },
    { name: 'Tom Ford', revenue: 45620000, units: 89, avgPrice: 51200000, growth: 25.3 },
    { name: 'Oakley', revenue: 32450000, units: 156, avgPrice: 20800000, growth: 14.2 },
    { name: 'Gucci', revenue: 28900000, units: 67, avgPrice: 43100000, growth: 8.7 },
    { name: 'Hugo Boss', revenue: 21340000, units: 98, avgPrice: 21800000, growth: 11.5 }
  ]

  const geographicData: GeographicData[] = [
    { city: 'Bogotá', department: 'Cundinamarca', orders: 456, revenue: 58920000, percentage: 42.3 },
    { city: 'Medellín', department: 'Antioquia', orders: 298, revenue: 39870000, percentage: 27.6 },
    { city: 'Cali', department: 'Valle del Cauca', orders: 187, revenue: 24560000, percentage: 17.3 },
    { city: 'Barranquilla', department: 'Atlántico', orders: 123, revenue: 15890000, percentage: 11.4 },
    { city: 'Cartagena', department: 'Bolívar', orders: 67, revenue: 8970000, percentage: 6.2 }
  ]

  const deviceData: DeviceData[] = [
    { device: 'mobile', sessions: 8945, orders: 387, conversionRate: 4.3, revenue: 89450000 },
    { device: 'desktop', sessions: 5632, orders: 298, conversionRate: 5.3, revenue: 78920000 },
    { device: 'tablet', sessions: 1234, orders: 45, conversionRate: 3.6, revenue: 12340000 }
  ]

  const trafficSources: TrafficSource[] = [
    { source: 'Google Ads', sessions: 4567, orders: 234, conversionRate: 5.1, revenue: 45670000 },
    { source: 'Facebook/Instagram', sessions: 3890, orders: 198, conversionRate: 5.1, revenue: 38900000 },
    { source: 'Organic Search', sessions: 3456, orders: 156, conversionRate: 4.5, revenue: 34560000 },
    { source: 'Direct', sessions: 2345, orders: 123, conversionRate: 5.2, revenue: 23450000 },
    { source: 'Email Marketing', sessions: 1234, orders: 89, conversionRate: 7.2, revenue: 18900000 }
  ]

  const hourlyData: HourlyData[] = [
    { hour: 0, orders: 12, revenue: 2340000 },
    { hour: 1, orders: 8, revenue: 1560000 },
    { hour: 2, orders: 5, revenue: 980000 },
    { hour: 3, orders: 3, revenue: 590000 },
    { hour: 4, orders: 4, revenue: 780000 },
    { hour: 5, orders: 6, revenue: 1170000 },
    { hour: 6, orders: 15, revenue: 2930000 },
    { hour: 7, orders: 25, revenue: 4890000 },
    { hour: 8, orders: 38, revenue: 7430000 },
    { hour: 9, orders: 45, revenue: 8790000 },
    { hour: 10, orders: 52, revenue: 10180000 },
    { hour: 11, orders: 48, revenue: 9380000 },
    { hour: 12, orders: 44, revenue: 8600000 },
    { hour: 13, orders: 41, revenue: 8010000 },
    { hour: 14, orders: 46, revenue: 8990000 },
    { hour: 15, orders: 43, revenue: 8410000 },
    { hour: 16, orders: 39, revenue: 7620000 },
    { hour: 17, orders: 35, revenue: 6840000 },
    { hour: 18, orders: 32, revenue: 6250000 },
    { hour: 19, orders: 28, revenue: 5470000 },
    { hour: 20, orders: 25, revenue: 4890000 },
    { hour: 21, orders: 22, revenue: 4300000 },
    { hour: 22, orders: 18, revenue: 3520000 },
    { hour: 23, orders: 15, revenue: 2930000 }
  ]

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(timer)
  }, [timeRange])

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(cents / 100)
  }

  const formatPercentage = (value: number) => {
    return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
  }

  const getGrowthIcon = (growth: number) => {
    return growth >= 0 ? (
      <ArrowTrendingUpIcon className="h-4 w-4 text-green-500" />
    ) : (
      <ArrowTrendingDownIcon className="h-4 w-4 text-red-500" />
    )
  }

  const getGrowthColor = (growth: number) => {
    return growth >= 0 ? 'text-green-600' : 'text-red-600'
  }

  const getDeviceIcon = (device: DeviceData['device']) => {
    switch (device) {
      case 'mobile':
        return <DevicePhoneMobileIcon className="h-5 w-5 text-blue-600" />
      case 'desktop':
        return <ComputerDesktopIcon className="h-5 w-5 text-green-600" />
      case 'tablet':
        return <DevicePhoneMobileIcon className="h-5 w-5 text-purple-600" />
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow">
                <div className="h-64 bg-gray-200 rounded"></div>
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
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600">Análisis detallado del rendimiento de tu negocio</p>
        </div>
        
        {/* Time range and refresh */}
        <div className="flex items-center space-x-3">
          <div className="flex space-x-2">
            {(['7d', '30d', '90d', '1y'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-2 text-sm rounded-md transition-colors ${
                  timeRange === range
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {range === '7d' ? '7 días' : 
                 range === '30d' ? '30 días' : 
                 range === '90d' ? '90 días' : '1 año'}
              </button>
            ))}
          </div>
          <button
            onClick={() => setLoading(true)}
            className="p-2 text-gray-500 hover:text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            title="Actualizar datos"
          >
            <ArrowPathIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Revenue */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ingresos Totales</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(salesMetrics.totalRevenue)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <CurrencyDollarIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {getGrowthIcon(salesMetrics.revenueGrowth)}
            <span className={`text-sm font-medium ml-1 ${getGrowthColor(salesMetrics.revenueGrowth)}`}>
              {formatPercentage(salesMetrics.revenueGrowth)}
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>

        {/* Average Order Value */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Valor Promedio del Pedido</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(salesMetrics.avgOrderValue)}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <ShoppingBagIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {getGrowthIcon(salesMetrics.avgOrderGrowth)}
            <span className={`text-sm font-medium ml-1 ${getGrowthColor(salesMetrics.avgOrderGrowth)}`}>
              {formatPercentage(salesMetrics.avgOrderGrowth)}
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Conversión</p>
              <p className="text-2xl font-bold text-gray-900">{salesMetrics.conversionRate}%</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <ChartBarIcon className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {getGrowthIcon(salesMetrics.conversionGrowth)}
            <span className={`text-sm font-medium ml-1 ${getGrowthColor(salesMetrics.conversionGrowth)}`}>
              {formatPercentage(salesMetrics.conversionGrowth)}
            </span>
            <span className="text-sm text-gray-500 ml-1">puntos vs período anterior</span>
          </div>
        </div>

        {/* Refund Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Devoluciones</p>
              <p className="text-2xl font-bold text-gray-900">{salesMetrics.refundRate}%</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <ArrowPathIcon className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {getGrowthIcon(salesMetrics.refundGrowth)}
            <span className={`text-sm font-medium ml-1 ${getGrowthColor(salesMetrics.refundGrowth)}`}>
              {formatPercentage(salesMetrics.refundGrowth)}
            </span>
            <span className="text-sm text-gray-500 ml-1">puntos vs período anterior</span>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Resumen General', icon: ChartBarIcon },
            { id: 'products', name: 'Productos', icon: ShoppingBagIcon },
            { id: 'customers', name: 'Clientes', icon: UsersIcon },
            { id: 'traffic', name: 'Tráfico', icon: GlobeAmericasIcon }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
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

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Hourly Performance */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Rendimiento por Horas</h3>
              <p className="text-sm text-gray-600">Pedidos y ingresos por hora del día</p>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {hourlyData.filter((_, i) => i % 4 === 0).map((data) => (
                  <div key={data.hour} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <ClockIcon className="h-4 w-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-900">
                        {String(data.hour).padStart(2, '0')}:00
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{data.orders} pedidos</p>
                      <p className="text-sm text-gray-600">{formatCurrency(data.revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Geographic Performance */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Rendimiento por Ciudad</h3>
              <p className="text-sm text-gray-600">Distribución de pedidos por ubicación</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {geographicData.map((location) => (
                  <div key={location.city} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <MapPinIcon className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{location.city}</p>
                        <p className="text-xs text-gray-500">{location.department}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{location.orders} pedidos</p>
                      <p className="text-sm text-gray-600">{formatCurrency(location.revenue)}</p>
                      <p className="text-xs text-gray-500">{location.percentage}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Categories */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Categorías Top</h3>
              <p className="text-sm text-gray-600">Mejores categorías por ingresos</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {topCategories.map((category, index) => (
                  <div key={category.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{category.name}</p>
                        <p className="text-xs text-gray-500">{category.orders} pedidos</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(category.revenue)}
                      </p>
                      <div className="flex items-center">
                        {getGrowthIcon(category.growth)}
                        <span className={`text-xs ml-1 ${getGrowthColor(category.growth)}`}>
                          {formatPercentage(category.growth)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Brands */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Marcas Top</h3>
              <p className="text-sm text-gray-600">Mejores marcas por ingresos</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {topBrands.map((brand, index) => (
                  <div key={brand.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{brand.name}</p>
                        <p className="text-xs text-gray-500">
                          {brand.units} unidades • {formatCurrency(brand.avgPrice)} promedio
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(brand.revenue)}
                      </p>
                      <div className="flex items-center">
                        {getGrowthIcon(brand.growth)}
                        <span className={`text-xs ml-1 ${getGrowthColor(brand.growth)}`}>
                          {formatPercentage(brand.growth)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Device Analytics */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Análisis por Dispositivo</h3>
              <p className="text-sm text-gray-600">Rendimiento por tipo de dispositivo</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {deviceData.map((device) => (
                  <div key={device.device} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getDeviceIcon(device.device)}
                      <div>
                        <p className="text-sm font-medium text-gray-900 capitalize">
                          {device.device === 'mobile' ? 'Móvil' : 
                           device.device === 'desktop' ? 'Escritorio' : 'Tablet'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {device.sessions.toLocaleString()} sesiones
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{device.orders} pedidos</p>
                      <p className="text-sm text-gray-600">{device.conversionRate}% conversión</p>
                      <p className="text-xs text-gray-500">{formatCurrency(device.revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Customer Insights Placeholder */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Insights de Clientes</h3>
              <p className="text-sm text-gray-600">Análisis de comportamiento de clientes</p>
            </div>
            <div className="p-6">
              <div className="text-center py-8">
                <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">Análisis Avanzado</h4>
                <p className="text-gray-600 mb-4">
                  Próximamente: Segmentación de clientes, valor de vida del cliente, y más
                </p>
                <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                  Configurar Analytics Avanzado
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'traffic' && (
        <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
          {/* Traffic Sources */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Fuentes de Tráfico</h3>
              <p className="text-sm text-gray-600">Rendimiento por canal de marketing</p>
            </div>
            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 text-sm font-medium text-gray-600">Fuente</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-600">Sesiones</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-600">Pedidos</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-600">Conversión</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-600">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {trafficSources.map((source) => (
                      <tr key={source.source}>
                        <td className="py-3 text-sm font-medium text-gray-900">{source.source}</td>
                        <td className="py-3 text-sm text-gray-600 text-right">
                          {source.sessions.toLocaleString()}
                        </td>
                        <td className="py-3 text-sm text-gray-600 text-right">{source.orders}</td>
                        <td className="py-3 text-sm text-gray-600 text-right">{source.conversionRate}%</td>
                        <td className="py-3 text-sm font-semibold text-gray-900 text-right">
                          {formatCurrency(source.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AnalyticsDashboard