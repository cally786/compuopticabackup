// ULTRATHINK Customer Traceability Dashboard
// Panel de administración para rastrear el historial completo de compras de clientes

import React, { useState, useEffect } from 'react'
import { 
  MagnifyingGlassIcon, 
  UserIcon, 
  ShoppingBagIcon,
  CurrencyDollarIcon,
  CalendarDaysIcon,
  ClockIcon,
  PhoneIcon,
  EnvelopeIcon,
  ChartBarIcon,
  TrophyIcon
} from '@heroicons/react/24/outline'
import customerTraceabilityService from '../../services/CustomerTraceabilityService'
import type { 
  CustomerPurchaseHistory, 
  CustomerSummary,
  SalesAnalyticsItem,
  CustomerSearchResult
} from '../../types/CustomerTraceability'

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(amount)
}

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const CustomerTraceability: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<CustomerSearchResult[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null)
  const [customerHistory, setCustomerHistory] = useState<CustomerPurchaseHistory[]>([])
  const [customerSummary, setCustomerSummary] = useState<CustomerSummary | null>(null)
  const [productHistory, setProductHistory] = useState<SalesAnalyticsItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Buscar clientes
  const handleSearch = async () => {
    if (!searchTerm.trim()) return
    
    setLoading(true)
    setError(null)
    
    try {
      const results = await customerTraceabilityService.searchCustomers(searchTerm)
      setSearchResults(results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al buscar clientes')
    } finally {
      setLoading(false)
    }
  }

  // Seleccionar cliente y cargar su información completa
  const selectCustomer = async (customerIdentification: string) => {
    setSelectedCustomer(customerIdentification)
    setLoading(true)
    setError(null)

    try {
      const [history, summary, products] = await Promise.all([
        customerTraceabilityService.getCustomerHistory(customerIdentification),
        customerTraceabilityService.getCustomerSummary(customerIdentification),
        customerTraceabilityService.getCustomerProductHistory(customerIdentification)
      ])

      setCustomerHistory(history)
      setCustomerSummary(summary)
      setProductHistory(products)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar información del cliente')
    } finally {
      setLoading(false)
    }
  }

  // Búsqueda en tiempo real con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.length >= 3) {
        handleSearch()
      } else {
        setSearchResults([])
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [searchTerm])

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            🕵️ Trazabilidad de Clientes
          </h1>
          <p className="text-gray-600">
            Rastrea el historial completo de compras de tus clientes con información detallada desde SIIGO
          </p>
        </div>

        {/* Buscador */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por cédula o nombre del cliente..."
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={loading || !searchTerm.trim()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <MagnifyingGlassIcon className="w-5 h-5" />
              )}
              <span>Buscar</span>
            </button>
          </div>

          {/* Resultados de búsqueda */}
          {searchResults.length > 0 && (
            <div className="mt-4 border-t pt-4">
              <h3 className="font-semibold text-gray-900 mb-3">Clientes encontrados:</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {searchResults.map((customer) => (
                  <div
                    key={customer.customer_identification}
                    onClick={() => selectCustomer(customer.customer_identification)}
                    className="p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-blue-50 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">
                          {customer.customer_name || 'Cliente General'}
                        </p>
                        <p className="text-sm text-gray-600">Cédula: {customer.customer_identification}</p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="text-gray-900 font-medium">
                          {formatCurrency(customer.total_spent)}
                        </p>
                        <p className="text-gray-600">
                          {customer.total_purchases} compras
                        </p>
                        <p className="text-gray-500">
                          Última: {formatDate(customer.last_purchase)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Información del cliente seleccionado */}
        {selectedCustomer && customerSummary && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            
            {/* Resumen del cliente */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <UserIcon className="w-6 h-6 text-blue-600" />
                  <h2 className="text-xl font-semibold text-gray-900">Perfil del Cliente</h2>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Nombre</p>
                    <p className="text-lg text-gray-900">{customerSummary.customer_name || 'Cliente General'}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500">Cédula</p>
                    <p className="text-lg text-gray-900">{customerSummary.customer_identification}</p>
                  </div>

                  {customerSummary.customer_email && (
                    <div className="flex items-center space-x-2">
                      <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">{customerSummary.customer_email}</span>
                    </div>
                  )}

                  {customerSummary.customer_phone && (
                    <div className="flex items-center space-x-2">
                      <PhoneIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">{customerSummary.customer_phone}</span>
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500">Segmento</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        customerSummary.customer_segment === 'Cliente VIP' 
                          ? 'bg-purple-100 text-purple-800'
                          : customerSummary.customer_segment === 'Cliente Recurrente'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {customerSummary.customer_segment === 'Cliente VIP' && <TrophyIcon className="w-3 h-3 inline mr-1" />}
                        {customerSummary.customer_segment}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Estadísticas */}
            <div className="lg:col-span-2 grid grid-cols-2 gap-4">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center space-x-3">
                  <ShoppingBagIcon className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Compras</p>
                    <p className="text-2xl font-bold text-gray-900">{customerSummary.total_purchases}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center space-x-3">
                  <CurrencyDollarIcon className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Gastado</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(customerSummary.total_spent)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center space-x-3">
                  <ChartBarIcon className="w-8 h-8 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Ticket Promedio</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(customerSummary.average_ticket)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center space-x-3">
                  <CalendarDaysIcon className="w-8 h-8 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Días como Cliente</p>
                    <p className="text-2xl font-bold text-gray-900">{customerSummary.days_as_customer}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Historial de compras */}
        {customerHistory.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center space-x-3 mb-6">
              <ClockIcon className="w-6 h-6 text-gray-600" />
              <h2 className="text-xl font-semibold text-gray-900">Historial de Compras</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Fecha</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Factura</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Productos</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Cantidad</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Pago</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {customerHistory.map((purchase, index) => (
                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {formatDate(purchase.purchase_date)}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {purchase.invoice_number}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 max-w-xs">
                        <div className="truncate" title={purchase.products_list}>
                          {purchase.products_list.length > 50 
                            ? `${purchase.products_list.substring(0, 50)}...` 
                            : purchase.products_list}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {purchase.items_purchased} items
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {purchase.payment_method}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right font-medium">
                        {formatCurrency(purchase.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {customerHistory.length > 10 && (
              <div className="mt-4 text-center">
                <p className="text-sm text-gray-500">
                  Mostrando {Math.min(10, customerHistory.length)} de {customerHistory.length} compras
                </p>
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-gray-600">Cargando información del cliente...</span>
          </div>
        )}
      </div>
    </div>
  )
}

export default CustomerTraceability