import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useEffect } from 'react'
import { Layout } from './components/layout/Layout'
import { useUserStore } from './stores/userStore'
import { useStockReservationCleanup } from './hooks/useStockReservationCleanup'
import { LandingPage } from './pages/Landing/LandingPage'
import CatalogPage from './pages/CatalogPage'
import ProductDetailPage from './pages/ProductDetailPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import OrderConfirmation from './pages/OrderConfirmation'
import AuthConfirm from './pages/AuthConfirm'
import AdminLayout from './pages/Admin/AdminLayout'
import AdminDashboard from './pages/Admin/AdminDashboard'
import AdminLogin from './pages/Admin/AdminLogin'
import ProductManagement from './pages/Admin/ProductManagement'
import ProductEdit from './pages/Admin/ProductEdit'
import OrderManagement from './pages/Admin/OrderManagement'
import AnalyticsDashboard from './pages/Admin/AnalyticsDashboard'
import InventoryManagement from './pages/Admin/InventoryManagement'
import EmailManagement from './pages/Admin/EmailManagement'
// SIIGO imports removed - functionality replaced by Edge Functions
import CustomerTraceability from './pages/Admin/CustomerTraceability'
import ImageManagementPage from './pages/Admin/ImageManagementPage'
import SuggestionsManagementPage from './pages/Admin/SuggestionsManagementPage'
import AdminDiagnostic from './pages/Admin/AdminDiagnostic'
import CategoryManagement from './pages/Admin/CategoryManagement'
import BrandManagement from './pages/Admin/BrandManagement'
import AdminOrderDetail from './pages/Admin/AdminOrderDetail'
import CustomerAccount from './pages/Account/CustomerAccount'
import PromotionalLanding from './pages/PromotionalLanding'
import ProductLandingPage from './pages/LP/ProductLandingPage'
import OrderTracking from './pages/OrderTracking'
import OrderDetailPage from './pages/OrderDetailPage'
import ContactPage from './pages/ContactPage'
import { CustomerLogin, CustomerRegister, ForgotPassword } from './components/auth'
import ResetPasswordSimple from './components/auth/ResetPasswordSimple'
import { initializePerformanceOptimization } from './utils/performanceOptimization'

// Global flags to prevent multiple initializations
let isPerformanceInitialized = false
let isUserStoreInitialized = false

function App() {
  // Get userStore initialize function
  const { initialize, isInitialized } = useUserStore()
  
  // Initialize stock reservation cleanup
  useStockReservationCleanup()

  // Initialize userStore globally - CRITICAL for auth to work
  useEffect(() => {
    if (!isUserStoreInitialized && !isInitialized) {
      console.log('🔐 Initializing user authentication...')
      initialize()
      isUserStoreInitialized = true
    }
  }, [initialize, isInitialized])

  // Initialize performance optimization only once globally
  useEffect(() => {
    if (!isPerformanceInitialized) {
      console.log('🚀 Initializing CompuÓptica performance optimization...')
      
      try {
        initializePerformanceOptimization()
        isPerformanceInitialized = true
      } catch (error) {
        console.error('Performance optimization initialization failed:', error)
      }
    }
  }, [])

  return (
    <Router>
      <Layout>
        <Routes>
          {/* Main Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/producto/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
          <Route path="/order/:orderNumber" element={<OrderDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          
          {/* Promotional Landing Pages */}
          <Route path="/promo/:brand/:campaign" element={<PromotionalLanding />} />
          <Route path="/lp/:slug" element={<ProductLandingPage />} />
          
          {/* Authentication Routes */}
          <Route path="/auth/login" element={<CustomerLogin />} />
          <Route path="/auth/register" element={<CustomerRegister />} />
          <Route path="/auth/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/confirm" element={<AuthConfirm />} />
          <Route path="/reset-password" element={<ResetPasswordSimple />} />
          
          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<ProductManagement />} />
            <Route path="products/:id/edit" element={<ProductEdit />} />
            {/* SIIGO product management removed - Edge Functions handle sync */}
            <Route path="products/categories" element={<CategoryManagement />} />
            <Route path="products/brands" element={<BrandManagement />} />
            <Route path="orders" element={<OrderManagement />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="inventory" element={<InventoryManagement />} />
            <Route path="inventory/alerts" element={<InventoryManagement />} />
            <Route path="inventory/movements" element={<InventoryManagement />} />
            <Route path="customers" element={<CustomerTraceability />} />
            <Route path="customers/traceability" element={<CustomerTraceability />} />
            <Route path="emails" element={<EmailManagement />} />
            <Route path="emails/campaigns" element={<EmailManagement />} />
            <Route path="emails/templates" element={<EmailManagement />} />
            <Route path="emails/logs" element={<EmailManagement />} />
            <Route path="analytics" element={<AnalyticsDashboard />} />
            <Route path="analytics/sales" element={<AnalyticsDashboard />} />
            <Route path="analytics/products" element={<AnalyticsDashboard />} />
            <Route path="analytics/customers" element={<AnalyticsDashboard />} />
            <Route path="analytics/traffic" element={<AnalyticsDashboard />} />
            <Route path="images" element={<ImageManagementPage />} />
            <Route path="suggestions" element={<SuggestionsManagementPage />} />
            <Route path="diagnostic" element={<AdminDiagnostic />} />
            {/* SIIGO monitoring removed - Edge Functions provide all needed functionality */}
            <Route path="settings" element={<div className="min-h-screen flex items-center justify-center"><p>Configuración del Sistema - Próximamente</p></div>} />
          </Route>
          
          {/* Customer Account Routes */}
          <Route path="/account/*" element={<CustomerAccount />} />
          <Route path="/track-order" element={<OrderTracking />} />
          <Route path="/track-order/:orderNumber" element={<OrderTracking />} />
          <Route path="/terms" element={<div className="min-h-screen flex items-center justify-center"><p>Términos y condiciones - Próximamente</p></div>} />
          <Route path="/privacy" element={<div className="min-h-screen flex items-center justify-center"><p>Política de privacidad - Próximamente</p></div>} />
          
          {/* 404 Page */}
          <Route path="*" element={
            <div className="min-h-screen flex items-center justify-center">
              <div className="text-center">
                <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
                <p className="text-gray-600 mb-4">Página no encontrada</p>
                <a href="/" className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                  Volver al inicio
                </a>
              </div>
            </div>
          } />
        </Routes>
      </Layout>
      
      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            style: {
              background: '#10b981',
            },
          },
          error: {
            duration: 5000,
            style: {
              background: '#ef4444',
            },
          },
        }}
      />
    </Router>
  )
}

export default App
