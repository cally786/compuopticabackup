import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  ShoppingBagIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MapPinIcon,
  ClockIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'
import { useBusinessAnalytics } from '../../hooks/useBusinessAnalytics'

// Import types from service
import type {
  SalesMetrics,
  TopCategory,
  TopBrand,
  GeographicData,
  HourlyData
} from '../../services/BusinessAnalyticsService'

const AnalyticsDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'products'>('overview')
  
  // Use real analytics data
  const {
    loading,
    timeRange,
    salesMetrics,
    topCategories,
    topBrands,
    geographicData,
    hourlyData,
    setTimeRange,
    refreshData
  } = useBusinessAnalytics()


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
            onClick={() => refreshData()}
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
                {salesMetrics ? formatCurrency(salesMetrics.totalRevenue) : '$0'}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <CurrencyDollarIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {salesMetrics && getGrowthIcon(salesMetrics.revenueGrowth)}
            <span className={`text-sm font-medium ml-1 ${salesMetrics ? getGrowthColor(salesMetrics.revenueGrowth) : 'text-gray-500'}`}>
              {salesMetrics ? formatPercentage(salesMetrics.revenueGrowth) : '+0.0%'}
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
                {salesMetrics ? formatCurrency(salesMetrics.avgOrderValue) : '$0'}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <ShoppingBagIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {salesMetrics && getGrowthIcon(salesMetrics.avgOrderGrowth)}
            <span className={`text-sm font-medium ml-1 ${salesMetrics ? getGrowthColor(salesMetrics.avgOrderGrowth) : 'text-gray-500'}`}>
              {salesMetrics ? formatPercentage(salesMetrics.avgOrderGrowth) : '+0.0%'}
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Conversión</p>
              <p className="text-2xl font-bold text-gray-900">{salesMetrics ? salesMetrics.conversionRate.toFixed(1) : '0.0'}%</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <ChartBarIcon className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {salesMetrics && getGrowthIcon(salesMetrics.conversionGrowth)}
            <span className={`text-sm font-medium ml-1 ${salesMetrics ? getGrowthColor(salesMetrics.conversionGrowth) : 'text-gray-500'}`}>
              {salesMetrics ? formatPercentage(salesMetrics.conversionGrowth) : '+0.0%'}
            </span>
            <span className="text-sm text-gray-500 ml-1">puntos vs período anterior</span>
          </div>
        </div>

        {/* Refund Rate */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tasa de Devoluciones</p>
              <p className="text-2xl font-bold text-gray-900">{salesMetrics ? salesMetrics.refundRate.toFixed(1) : '0.0'}%</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <ArrowPathIcon className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            {salesMetrics && getGrowthIcon(salesMetrics.refundGrowth)}
            <span className={`text-sm font-medium ml-1 ${salesMetrics ? getGrowthColor(salesMetrics.refundGrowth) : 'text-gray-500'}`}>
              {salesMetrics ? formatPercentage(salesMetrics.refundGrowth) : '+0.0%'}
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
            { id: 'products', name: 'Productos', icon: ShoppingBagIcon }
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
                {(hourlyData || []).filter((_, i) => i % 4 === 0).map((data) => (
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
                {(geographicData || []).map((location) => (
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
                {(topCategories || []).map((category, index) => (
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
                {(topBrands || []).map((brand, index) => (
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

    </div>
  )
}

export default AnalyticsDashboard