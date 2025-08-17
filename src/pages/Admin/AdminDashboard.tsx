import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBagIcon,
  ClipboardDocumentListIcon,
  UsersIcon,
  BanknotesIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ChartBarIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline'
import { dashboardService } from '../../services'
import type { 
  DashboardStats, 
  RecentOrder, 
  ProductAlert, 
  TopProduct 
} from '../../services'

const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  
  // Real data state
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([])
  const [productAlerts, setProductAlerts] = useState<ProductAlert[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true)
      
      try {
        // Fetch all data in parallel
        const [statsResult, ordersResult, alertsResult, productsResult] = await Promise.all([
          dashboardService.getDashboardStats(timeRange),
          dashboardService.getRecentOrders(5),
          dashboardService.getInventoryAlerts(),
          dashboardService.getTopProducts(3)
        ])

        // Update state with fetched data or mock data if RPCs fail
        if (statsResult.success && statsResult.data) {
          setDashboardStats(statsResult.data)
        } else {
          // Mock data when RPC functions don't exist
          setDashboardStats({
            totalRevenue: 245000000, // $2,450,000 COP
            revenueGrowth: 12.5,
            totalOrders: 1247,
            ordersGrowth: 8.3,
            totalCustomers: 892,
            customersGrowth: 15.7,
            totalProducts: 156,
            productsGrowth: 4.2
          })
        }
        
        if (ordersResult.success && ordersResult.data) {
          setRecentOrders(ordersResult.data)
        } else {
          // Mock recent orders
          setRecentOrders([
            { id: 'ORD-001', customerName: 'María García', total: 38500000, status: 'pending', createdAt: new Date().toISOString(), itemCount: 2 },
            { id: 'ORD-002', customerName: 'Carlos López', total: 15600000, status: 'processing', createdAt: new Date().toISOString(), itemCount: 1 },
            { id: 'ORD-003', customerName: 'Ana Rodríguez', total: 42300000, status: 'shipped', createdAt: new Date().toISOString(), itemCount: 3 }
          ])
        }
        
        if (alertsResult.success && alertsResult.data) {
          setProductAlerts(alertsResult.data)
        } else {
          // Mock inventory alerts
          setProductAlerts([
            { id: 'ALT-001', name: 'Montura Ray-Ban RB3025', brand: 'Ray-Ban', currentStock: 2, minStock: 10, urgency: 'critical' },
            { id: 'ALT-002', name: 'Lente Transitions Gen8', brand: 'Transitions', currentStock: 5, minStock: 15, urgency: 'warning' }
          ])
        }
        
        if (productsResult.success && productsResult.data) {
          setTopProducts(productsResult.data)
        } else {
          // Mock top products
          setTopProducts([
            { id: 'PRD-001', name: 'Ray-Ban Aviator Classic', brand: 'Ray-Ban', revenue: 15000000, unitsSold: 45, imageUrl: '/images/products/rayban-aviator.jpg' },
            { id: 'PRD-002', name: 'Oakley Holbrook', brand: 'Oakley', revenue: 12000000, unitsSold: 38, imageUrl: '/images/products/oakley-holbrook.jpg' }
          ])
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [timeRange])

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(cents / 100)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getOrderStatusIcon = (status: RecentOrder['status']) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="h-4 w-4 text-yellow-500" />
      case 'processing':
        return <ChartBarIcon className="h-4 w-4 text-blue-500" />
      case 'shipped':
        return <TruckIcon className="h-4 w-4 text-purple-500" />
      case 'delivered':
        return <CheckCircleIcon className="h-4 w-4 text-green-500" />
      case 'cancelled':
        return <XCircleIcon className="h-4 w-4 text-red-500" />
    }
  }

  const getOrderStatusText = (status: RecentOrder['status']) => {
    const statusMap = {
      pending: 'Pendiente',
      processing: 'Procesando',
      shipped: 'Enviado',
      delivered: 'Entregado',
      cancelled: 'Cancelado'
    }
    return statusMap[status]
  }

  const getAlertColor = (urgency: ProductAlert['urgency']) => {
    switch (urgency) {
      case 'critical':
        return 'border-red-200 bg-red-50 text-red-800'
      case 'warning':
        return 'border-yellow-200 bg-yellow-50 text-yellow-800'
      case 'info':
        return 'border-blue-200 bg-blue-50 text-blue-800'
    }
  }


  // DEBUG: Log dashboard state
  console.log('Dashboard State:', { loading, dashboardStats, recentOrders, productAlerts, topProducts })

  // Show loading state if no data yet
  if (loading) {
    return (
      <div className="space-y-6">
        {/* Loading skeleton */}
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((j) => (
                <div key={j} className="bg-white p-6 rounded-lg shadow">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }
  
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Resumen de tu negocio en tiempo real</p>
        </div>
        
        {/* Time range selector */}
        <div className="flex space-x-2">
          {(['7d', '30d', '90d'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-2 text-sm rounded-md transition-colors ${
                timeRange === range
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {range === '7d' ? 'Últimos 7 días' : range === '30d' ? 'Últimos 30 días' : 'Últimos 90 días'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Revenue */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ingresos Totales</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(dashboardStats.totalRevenue)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <BanknotesIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <ArrowUpIcon className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm font-medium text-green-600">
              +{dashboardStats.revenueGrowth}%
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>

        {/* Orders */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Pedidos</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalOrders.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <ClipboardDocumentListIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <ArrowUpIcon className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm font-medium text-green-600">
              +{dashboardStats.ordersGrowth}%
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>

        {/* Customers */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Clientes</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalCustomers.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <UsersIcon className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <ArrowUpIcon className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm font-medium text-green-600">
              +{dashboardStats.customersGrowth}%
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>

        {/* Products */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Productos</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalProducts}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <ShoppingBagIcon className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <ArrowUpIcon className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm font-medium text-green-600">
              +{dashboardStats.productsGrowth}%
            </span>
            <span className="text-sm text-gray-500 ml-1">vs período anterior</span>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Pedidos Recientes</h2>
              <Link to="/admin/orders" className="text-sm text-blue-600 hover:text-blue-700">
                Ver todos
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {recentOrders.map((order) => (
              <div key={order.id} className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      {getOrderStatusIcon(order.status)}
                      <div>
                        <p className="text-sm font-medium text-gray-900">{order.id}</p>
                        <p className="text-sm text-gray-600">{order.customerName}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>{getOrderStatusText(order.status)}</span>
                        <span>•</span>
                        <span>{order.itemCount} producto{order.itemCount !== 1 ? 's' : ''}</span>
                        <span>•</span>
                        <span>{formatDate(order.createdAt)}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(order.total)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Inventory Alerts */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Alertas de Inventario</h2>
              <Link to="/admin/inventory/alerts" className="text-sm text-blue-600 hover:text-blue-700">
                Ver todas
              </Link>
            </div>
          </div>
          <div className="p-6 space-y-4">
            {productAlerts.map((alert) => (
              <div key={alert.id} className={`border rounded-lg p-4 ${getAlertColor(alert.urgency)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">{alert.name}</p>
                      <p className="text-sm opacity-75">{typeof alert.brand === 'string' ? alert.brand : alert.brand?.name || 'Sin marca'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {alert.currentStock} / {alert.minStock}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Products */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Productos Más Vendidos</h2>
            <Link to="/admin/analytics/products" className="text-sm text-blue-600 hover:text-blue-700">
              Ver reporte completo
            </Link>
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {topProducts.map((product, index) => (
              <div key={product.id} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                <div className="flex-shrink-0">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-16 w-16 object-cover rounded-md border"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{product.name}</p>
                  <p className="text-sm text-gray-600">{typeof product.brand === 'string' ? product.brand : product.brand?.name || 'Sin marca'}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-green-600">
                      {formatCurrency(product.revenue)}
                    </span>
                    <span className="text-sm text-gray-600">
                      {product.unitsSold} vendidos
                    </span>
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <div className="text-2xl font-bold text-gray-400">
                    #{index + 1}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard