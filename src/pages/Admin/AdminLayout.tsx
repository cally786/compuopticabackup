import React, { useState, useMemo, useCallback } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  HomeIcon,
  ShoppingBagIcon,
  ClipboardDocumentListIcon,
  UsersIcon,
  ChartBarIcon,
  CogIcon,
  Bars3Icon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  BellIcon,
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  EnvelopeIcon,
  ServerIcon,
  Square2StackIcon
} from '@heroicons/react/24/outline'
import { useUserStore } from '../../stores/userStore'
import { toast } from 'react-hot-toast'

// Admin navigation structure
const adminNavigation = [
  {
    name: 'Dashboard',
    href: '/admin',
    icon: HomeIcon,
    description: 'Vista general y métricas'
  },
  {
    name: 'Productos',
    href: '/admin/products',
    icon: ShoppingBagIcon,
    description: 'Ver, crear y editar productos',
    children: [
      { name: 'Ver todos', href: '/admin/products' },
      { name: 'Agregar nuevo', href: '/admin/products/create' },
      { name: 'Desde SIIGO', href: '/admin/products/siigo' },
      { name: 'Categorías', href: '/admin/products/categories' },
      { name: 'Marcas', href: '/admin/products/brands' },
    ]
  },
  {
    name: 'Pedidos',
    href: '/admin/orders',
    icon: ClipboardDocumentListIcon,
    description: 'Gestión de órdenes',
    children: [
      { name: 'Todos los pedidos', href: '/admin/orders' },
      { name: 'Pendientes', href: '/admin/orders?status=pending' },
      { name: 'En proceso', href: '/admin/orders?status=processing' },
      { name: 'Completados', href: '/admin/orders?status=completed' },
    ]
  },
  {
    name: 'Inventario',
    href: '/admin/inventory',
    icon: CubeIcon,
    description: 'Control de stock',
    children: [
      { name: 'Estado actual', href: '/admin/inventory' },
      { name: 'Alertas de stock', href: '/admin/inventory/alerts' },
      { name: 'Movimientos', href: '/admin/inventory/movements' },
    ]
  },
  {
    name: 'Clientes',
    href: '/admin/customers',
    icon: UsersIcon,
    description: 'Gestión de usuarios'
  },
  {
    name: 'Emails',
    href: '/admin/emails',
    icon: EnvelopeIcon,
    description: 'Marketing y comunicaciones',
    children: [
      { name: 'Resumen', href: '/admin/emails' },
      { name: 'Campañas', href: '/admin/emails/campaigns' },
      { name: 'Templates', href: '/admin/emails/templates' },
      { name: 'Logs', href: '/admin/emails/logs' },
    ]
  },
  {
    name: 'Analytics',
    href: '/admin/analytics',
    icon: ChartBarIcon,
    description: 'Reportes y estadísticas',
    children: [
      { name: 'Ventas', href: '/admin/analytics/sales' },
      { name: 'Productos', href: '/admin/analytics/products' },
      { name: 'Clientes', href: '/admin/analytics/customers' },
      { name: 'Tráfico', href: '/admin/analytics/traffic' },
    ]
  },
  {
    name: 'SIIGO ERP',
    href: '/admin/siigo',
    icon: ServerIcon,
    description: 'Integración y sincronización',
    children: [
      { name: 'Monitoreo', href: '/admin/siigo' },
      { name: 'Inventario', href: '/admin/siigo/inventory' },
      { name: 'Ventas', href: '/admin/siigo/sales' },
    ]
  },
  {
    name: 'Configuración',
    href: '/admin/settings',
    icon: CogIcon,
    description: 'Configuración del sistema'
  }
]

// Quick stats for header
interface QuickStats {
  pendingOrders: number
  lowStockProducts: number
  todayRevenue: number
  unreadNotifications: number
}


const AdminLayout: React.FC = React.memo(() => {
  
  console.log('🚨 ADMIN LAYOUT EXECUTING!')
  
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<string[]>([])
  
  // Get userStore state with detailed logging
  const userStoreState = useUserStore()
  const { user, session, role, signOut, isAuthenticated, isInitialized, error, initialize, isLoading } = userStoreState
  
  // Memoized quick stats to prevent re-creation
  const quickStats: QuickStats = useMemo(() => ({
    pendingOrders: 12,
    lowStockProducts: 8,
    todayRevenue: 2450000, // $2,450,000 COP
    unreadNotifications: 5
  }), [])

  // Authentication check - calculated after loading to prevent premature redirects
  const shouldRedirect = useMemo(() => {
    // Only redirect if we're not loading and initialization is complete
    if (isLoading || !isInitialized) return false
    return !isAuthenticated() || role !== 'admin'
  }, [isAuthenticated, role, isLoading, isInitialized])




  // UserStore Initialization
  React.useEffect(() => {
    if (!isInitialized && !isLoading) {
      initialize()
    }
  }, [isInitialized, isLoading, initialize])

  // Authentication Redirect Logic
  React.useEffect(() => {
    if (!isLoading && isInitialized && shouldRedirect) {
      navigate('/admin/login')
    }
  }, [shouldRedirect, isLoading, isInitialized, navigate, location.pathname])

  // Memoized functions to prevent re-renders
  const toggleSubmenu = useCallback((menuName: string) => {
    setExpandedMenus(prev => 
      prev.includes(menuName) 
        ? prev.filter(name => name !== menuName)
        : [...prev, menuName]
    )
  }, [])

  const handleLogout = useCallback(async () => {
    try {
      await signOut()
      toast.success('Sesión cerrada correctamente')
    } catch (error) {
      toast.error('Error al cerrar sesión')
    }
  }, [signOut])

  const isCurrentPage = useCallback((href: string) => {
    if (href === '/admin') {
      return location.pathname === '/admin'
    }
    return location.pathname.startsWith(href)
  }, [location.pathname])

  const formatCurrency = useCallback((cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(cents / 100)
  }, [])

  
  return (
    <div className="min-h-screen bg-gray-50 flex" style={{ willChange: 'auto', contain: 'layout' }}>
      {/* FIXED: Redirects now handled in useEffect with useNavigate, removed conditional <Navigate> */}
      
      {/* Show error state */}
      {error && (
        <div className="fixed inset-0 z-[100] bg-gray-50 flex items-center justify-center">
          <div className="text-center max-w-md">
            <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Error de Autenticación</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.href = '/admin/login'}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Ir a Login
            </button>
          </div>
        </div>
      )}
      
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 lg:flex-shrink-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Sidebar header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">CO</span>
            </div>
            <span className="text-xl font-bold text-gray-900">Admin Panel</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-md text-gray-500 hover:text-gray-900"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Admin info */}
        <div className="p-4 border-b border-gray-200 bg-blue-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {user?.email?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">{user?.email}</p>
              <p className="text-xs text-blue-600">Administrador</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-6 px-3">
          <div className="space-y-1">
            {console.log('🔍 ADMIN NAVIGATION:', adminNavigation.map(item => item.name))}
            {adminNavigation.map((item) => (
              <div key={item.name}>
                <Link
                  to={item.href}
                  onClick={() => {
                    if (item.children) {
                      toggleSubmenu(item.name)
                    }
                    setSidebarOpen(false)
                  }}
                  className={`
                    group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                    ${isCurrentPage(item.href)
                      ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-600'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }
                  `}
                >
                  <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                  <span className="flex-1">{item.name}</span>
                  {item.children && (
                    <div className={`ml-auto transition-transform ${
                      expandedMenus.includes(item.name) ? 'rotate-90' : ''
                    }`}>
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </Link>

                {/* Submenu */}
                {item.children && expandedMenus.includes(item.name) && (
                  <div className="ml-6 mt-1 space-y-1">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        to={child.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`
                          block px-3 py-2 text-sm rounded-md transition-colors
                          ${isCurrentPage(child.href)
                            ? 'bg-blue-50 text-blue-700 font-medium'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                          }
                        `}
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </nav>

        {/* Sidebar footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-3 py-2 text-sm text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
          >
            <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5" />
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              {/* Left side */}
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 rounded-md text-gray-500 hover:text-gray-900"
                >
                  <Bars3Icon className="h-6 w-6" />
                </button>

                {/* Search */}
                <div className="hidden sm:block">
                  <div className="relative">
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar productos, pedidos..."
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-80"
                    />
                  </div>
                </div>
              </div>

              {/* Right side - Quick stats and notifications */}
              <div className="flex items-center space-x-4">
                {/* Quick stats */}
                <div className="hidden md:flex items-center space-x-6 text-sm">
                  <div className="flex items-center space-x-2">
                    <ClipboardDocumentListIcon className="h-4 w-4 text-orange-500" />
                    <span className="text-gray-600">Pedidos:</span>
                    <span className="font-semibold text-orange-600">{quickStats.pendingOrders}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <ExclamationTriangleIcon className="h-4 w-4 text-red-500" />
                    <span className="text-gray-600">Stock bajo:</span>
                    <span className="font-semibold text-red-600">{quickStats.lowStockProducts}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <ShoppingCartIcon className="h-4 w-4 text-green-500" />
                    <span className="text-gray-600">Hoy:</span>
                    <span className="font-semibold text-green-600">
                      {formatCurrency(quickStats.todayRevenue)}
                    </span>
                  </div>
                </div>

                {/* Notifications */}
                <button className="relative p-2 text-gray-500 hover:text-gray-900 rounded-md">
                  <BellIcon className="h-6 w-6" />
                  {quickStats.unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {quickStats.unreadNotifications}
                    </span>
                  )}
                </button>

                {/* User menu */}
                <div className="flex items-center space-x-3">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                    <p className="text-xs text-gray-500">Administrador</p>
                  </div>
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">
                      {user?.email?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-6 pt-4 pb-6">
          <Outlet />
        </main>
      </div>

      {/* Loading overlay - shown on top instead of early return to prevent mount/unmount */}
      {(isLoading || !isInitialized) && (
        <div className="fixed inset-0 z-[100] bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Accediendo al panel...</p>
          </div>
        </div>
      )}
    </div>
  )
})

AdminLayout.displayName = 'AdminLayout'

export default AdminLayout