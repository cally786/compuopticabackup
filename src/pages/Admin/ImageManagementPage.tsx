// ================================================================
// IMAGE MANAGEMENT PAGE - Página de gestión de imágenes por color/diseño
// ================================================================

import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ImageManagementPanel from '../../components/Admin/ImageManagementPanel'

export function ImageManagementPage() {
  const navigate = useNavigate()
  const { familyId } = useParams<{ familyId?: string }>()

  const handleImageUpdated = () => {
    // Could refresh data or show notifications
    console.log('Images updated successfully')
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/admin/families')}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            ← Volver a Familias
          </button>
        </div>
      </div>

      <ImageManagementPanel
        familyId={familyId}
        onImageUpdated={handleImageUpdated}
      />
    </div>
  )
}

export default ImageManagementPage