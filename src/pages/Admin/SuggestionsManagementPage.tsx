// ================================================================
// SUGGESTIONS MANAGEMENT PAGE - Página de gestión de sugerencias
// ================================================================

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SuggestionsPanel from '../../components/Admin/SuggestionsPanel'

export function SuggestionsManagementPage() {
  const navigate = useNavigate()
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/admin/families')}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            ← Volver a Familias
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={() => navigate('/admin/families/associate')}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm"
            >
              🔗 Asociación Manual
            </button>
            
            <button
              onClick={() => navigate('/admin/families/analytics')}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
            >
              📊 Ver Analytics
            </button>
          </div>
        </div>
      </div>

      <SuggestionsPanel
        onRefresh={handleRefresh}
      />
    </div>
  )
}

export default SuggestionsManagementPage