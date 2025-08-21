import React, { useState, useEffect, Suspense, lazy } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UserIcon,
  ClipboardDocumentListIcon,
  HeartIcon,
  MapPinIcon,
  CogIcon,
  ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline'
import { useUserStore } from '../../stores/userStore'
import { toast } from 'react-hot-toast'
import type { AccountTab, AccountTabConfig } from './types'
import { formatDate } from './utils'
import { useCustomerData } from './hooks'
// Lazy load components for better performance
const ProfileSection = lazy(() => import('./components/ProfileSection').then(module => ({ default: module.ProfileSection })))
const OrdersSection = lazy(() => import('./components/OrdersSection').then(module => ({ default: module.OrdersSection })))
const WishlistSection = lazy(() => import('./components/WishlistSection').then(module => ({ default: module.WishlistSection })))
const AddressSection = lazy(() => import('./components/AddressSection').then(module => ({ default: module.AddressSection })))
const SettingsSection = lazy(() => import('./components/SettingsSection').then(module => ({ default: module.SettingsSection })))


const CustomerAccount: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated, signOut: logout } = useUserStore()
  const [activeTab, setActiveTab] = useState<AccountTab>('profile')
  
  const {
    loading,
    profile,
    orders,
    wishlist,
    addresses,
    setProfile,
    setWishlist
  } = useCustomerData(user)

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated || !user) {
      navigate('/auth/login', { replace: true })
      return
    }
  }, [isAuthenticated, user, navigate])



  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
    toast.success('Sesión cerrada correctamente')
  }

  // Tab configuration
  const tabConfig: AccountTabConfig[] = [
    { id: 'profile', name: 'Mi Perfil', icon: UserIcon },
    { id: 'orders', name: 'Mis Pedidos', icon: ClipboardDocumentListIcon, count: orders.length },
    { id: 'wishlist', name: 'Favoritos', icon: HeartIcon, count: wishlist.length },
    { id: 'addresses', name: 'Direcciones', icon: MapPinIcon, count: addresses.length },
    { id: 'settings', name: 'Configuración', icon: CogIcon }
  ]

  if (!isAuthenticated || !user) {
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center">
                <UserIcon className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Hola, {profile?.firstName || 'Usuario'}
                </h1>
                <p className="text-gray-600">
                  Cliente {profile ? formatDate(profile.joinedAt) : ''}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm">
              <nav className="p-2">
                {tabConfig.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-md text-left transition-colors ${
                      activeTab === item.id
                        ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.name}</span>
                    </div>
                    {item.count !== undefined && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        activeTab === item.id ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {item.count}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Suspense fallback={
              <div className="bg-white rounded-lg shadow-sm p-8">
                <div className="animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              </div>
            }>
              {activeTab === 'profile' && (
                <ProfileSection profile={profile} setProfile={setProfile} />
              )}
              {activeTab === 'orders' && (
                <OrdersSection orders={orders} />
              )}
              {activeTab === 'wishlist' && (
                <WishlistSection wishlist={wishlist} setWishlist={setWishlist} />
              )}
              {activeTab === 'addresses' && (
                <AddressSection addresses={addresses} />
              )}
              {activeTab === 'settings' && (
                <SettingsSection profile={profile} setProfile={setProfile} />
              )}
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CustomerAccount