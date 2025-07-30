// ================================================================
// SUGGESTIONS PANEL - Panel de administración para sugerencias de familias
// ================================================================

import React, { useState, useEffect } from 'react'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { supabase } from '../../services/supabase'

// ===== INTERFACES =====
interface FamilySuggestion {
  id: string
  suggestion_type: 'new_family' | 'add_to_family' | 'merge_families'
  confidence_level: 'low' | 'medium' | 'high'
  similarity_score: number
  status: 'pending' | 'approved' | 'rejected'
  created_by_type: 'system' | 'admin'
  source_product_id?: string
  target_product_id?: string
  target_family_id?: string
  suggested_family_name?: string
  metadata?: any
  created_at: string
  
  // Joined data
  source_product?: {
    name: string
    sku: string
    brand_name?: string
  }
  target_product?: {
    name: string
    sku: string
    brand_name?: string
  }
  target_family?: {
    name: string
    display_name?: string
  }
}

interface SuggestionsPanelProps {
  onRefresh?: () => void
}

// ===== CONFIDENCE BADGE COMPONENT =====
function ConfidenceBadge({ level }: { level: 'low' | 'medium' | 'high' }) {
  const variants = {
    low: { color: 'bg-yellow-100 text-yellow-800', label: 'Baja' },
    medium: { color: 'bg-blue-100 text-blue-800', label: 'Media' },
    high: { color: 'bg-green-100 text-green-800', label: 'Alta' }
  }
  
  const variant = variants[level]
  
  return (
    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${variant.color}`}>
      {variant.label}
    </span>
  )
}

// ===== SUGGESTION TYPE BADGE =====
function SuggestionTypeBadge({ type }: { type: 'new_family' | 'add_to_family' | 'merge_families' }) {
  const variants = {
    new_family: { color: 'bg-purple-100 text-purple-800', label: 'Nueva Familia' },
    add_to_family: { color: 'bg-blue-100 text-blue-800', label: 'Agregar a Familia' },
    merge_families: { color: 'bg-orange-100 text-orange-800', label: 'Fusionar Familias' }
  }
  
  const variant = variants[type]
  
  return (
    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${variant.color}`}>
      {variant.label}
    </span>
  )
}

// ===== SUGGESTION CARD COMPONENT =====
function SuggestionCard({ 
  suggestion, 
  onApprove, 
  onReject, 
  processing 
}: { 
  suggestion: FamilySuggestion
  onApprove: (id: string) => void
  onReject: (id: string) => void
  processing: boolean
}) {
  
  const getDescription = () => {
    switch (suggestion.suggestion_type) {
      case 'new_family':
        return `Crear nueva familia "${suggestion.suggested_family_name}" con ${suggestion.source_product?.name || 'producto'}`
      case 'add_to_family':
        return `Agregar "${suggestion.source_product?.name}" a la familia "${suggestion.target_family?.display_name || suggestion.target_family?.name}"`
      case 'merge_families':
        return `Fusionar familias relacionadas con similaridad del ${Math.round((suggestion.similarity_score || 0) * 100)}%`
      default:
        return 'Sugerencia de agrupación de productos'
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <SuggestionTypeBadge type={suggestion.suggestion_type} />
            <ConfidenceBadge level={suggestion.confidence_level} />
            <span className="text-xs text-gray-500">
              {Math.round((suggestion.similarity_score || 0) * 100)}% similar
            </span>
          </div>
          
          <div className="text-sm text-gray-600">
            {suggestion.created_by_type === 'system' ? '🤖 Sugerencia automática' : '👤 Sugerencia manual'}
            <span className="ml-2 text-gray-400">
              {new Date(suggestion.created_at).toLocaleDateString('es-CO')}
            </span>
          </div>
        </div>

        <div className="flex space-x-2">
          <Button
            onClick={() => onApprove(suggestion.id)}
            disabled={processing}
            size="sm"
            className="bg-green-600 hover:bg-green-700"
          >
            ✓ Aprobar
          </Button>
          <Button
            onClick={() => onReject(suggestion.id)}
            disabled={processing}
            variant="outline"
            size="sm"
            className="text-red-600 border-red-300 hover:bg-red-50"
          >
            ✕ Rechazar
          </Button>
        </div>
      </div>

      {/* Description */}
      <div className="text-sm text-gray-900">
        {getDescription()}
      </div>

      {/* Product Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        {suggestion.source_product && (
          <div className="bg-gray-50 rounded p-3">
            <div className="font-medium text-gray-900">Producto origen:</div>
            <div className="text-gray-600">
              {suggestion.source_product.name}
              <div className="text-xs text-gray-500">
                SKU: {suggestion.source_product.sku}
                {suggestion.source_product.brand_name && (
                  <span className="ml-2">• {suggestion.source_product.brand_name}</span>
                )}
              </div>
            </div>
          </div>
        )}

        {suggestion.target_product && (
          <div className="bg-gray-50 rounded p-3">
            <div className="font-medium text-gray-900">Producto destino:</div>
            <div className="text-gray-600">
              {suggestion.target_product.name}
              <div className="text-xs text-gray-500">
                SKU: {suggestion.target_product.sku}
                {suggestion.target_product.brand_name && (
                  <span className="ml-2">• {suggestion.target_product.brand_name}</span>
                )}
              </div>
            </div>
          </div>
        )}

        {suggestion.target_family && (
          <div className="bg-gray-50 rounded p-3">
            <div className="font-medium text-gray-900">Familia destino:</div>
            <div className="text-gray-600">
              {suggestion.target_family.display_name || suggestion.target_family.name}
            </div>
          </div>
        )}
      </div>

      {/* Metadata */}
      {suggestion.metadata && (
        <div className="text-xs text-gray-500 bg-gray-50 rounded p-2">
          <details>
            <summary className="cursor-pointer">Ver detalles técnicos</summary>
            <pre className="mt-2 whitespace-pre-wrap">
              {JSON.stringify(suggestion.metadata, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  )
}

// ===== MAIN COMPONENT =====
export function SuggestionsPanel({ onRefresh }: SuggestionsPanelProps) {
  const [suggestions, setSuggestions] = useState<FamilySuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pending' | 'high_confidence'>('pending')

  // ===== FETCH SUGGESTIONS =====
  const fetchSuggestions = async () => {
    try {
      setLoading(true)
      setError(null)

      let query = supabase
        .from('family_suggestions')
        .select(`
          *,
          source_product:products!source_product_id(name, sku),
          target_product:products!target_product_id(name, sku),
          target_family:product_families!target_family_id(name, display_name)
        `)
        .order('created_at', { ascending: false })

      if (filter === 'pending') {
        query = query.eq('status', 'pending')
      } else if (filter === 'high_confidence') {
        query = query.eq('confidence_level', 'high').eq('status', 'pending')
      }

      const { data, error: fetchError } = await query.limit(50)

      if (fetchError) throw fetchError

      setSuggestions(data || [])
    } catch (err) {
      console.error('Error fetching suggestions:', err)
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  // ===== APPROVE SUGGESTION =====
  const approveSuggestion = async (suggestionId: string) => {
    try {
      setProcessing(true)

      const { error } = await supabase
        .from('family_suggestions')
        .update({ 
          status: 'approved',
          approved_by: 'admin', // In real app, get from auth context
          approved_at: new Date().toISOString()
        })
        .eq('id', suggestionId)

      if (error) throw error

      // Refresh suggestions
      await fetchSuggestions()
      onRefresh?.()
    } catch (err) {
      console.error('Error approving suggestion:', err)
      alert('Error al aprobar la sugerencia')
    } finally {
      setProcessing(false)
    }
  }

  // ===== REJECT SUGGESTION =====
  const rejectSuggestion = async (suggestionId: string) => {
    try {
      setProcessing(true)

      const { error } = await supabase
        .from('family_suggestions')
        .update({ 
          status: 'rejected',
          rejected_by: 'admin', // In real app, get from auth context
          rejected_at: new Date().toISOString()
        })
        .eq('id', suggestionId)

      if (error) throw error

      // Refresh suggestions
      await fetchSuggestions()
      onRefresh?.()
    } catch (err) {
      console.error('Error rejecting suggestion:', err)
      alert('Error al rechazar la sugerencia')
    } finally {
      setProcessing(false)
    }
  }

  // ===== GENERATE NEW SUGGESTIONS =====
  const generateSuggestions = async () => {
    try {
      setProcessing(true)
      
      // Call stored procedure to generate suggestions
      const { error } = await supabase.rpc('detect_by_name_similarity', {
        max_suggestions: 20,
        min_similarity: 0.7
      })

      if (error) throw error

      await fetchSuggestions()
      alert('Se generaron nuevas sugerencias exitosamente')
    } catch (err) {
      console.error('Error generating suggestions:', err)
      alert('Error al generar sugerencias')
    } finally {
      setProcessing(false)
    }
  }

  // ===== INITIAL LOAD =====
  useEffect(() => {
    fetchSuggestions()
  }, [filter])

  // ===== LOADING STATE =====
  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Sugerencias de Familias</h2>
          <p className="text-gray-600">Gestiona las sugerencias automáticas y manuales de agrupación de productos</p>
        </div>

        <div className="flex space-x-3">
          <Button
            onClick={generateSuggestions}
            disabled={processing}
            variant="outline"
          >
            🔄 Generar Sugerencias
          </Button>
          <Button
            onClick={fetchSuggestions}
            disabled={processing}
          >
            Actualizar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex space-x-2">
        <Button
          onClick={() => setFilter('all')}
          variant={filter === 'all' ? 'primary' : 'outline'}
          size="sm"
        >
          Todas
        </Button>
        <Button
          onClick={() => setFilter('pending')}
          variant={filter === 'pending' ? 'primary' : 'outline'}
          size="sm"
        >
          Pendientes
        </Button>
        <Button
          onClick={() => setFilter('high_confidence')}
          variant={filter === 'high_confidence' ? 'primary' : 'outline'}
          size="sm"
        >
          Alta Confianza
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-red-800 font-medium">Error al cargar sugerencias</div>
          <div className="text-red-600 text-sm">{error}</div>
        </div>
      )}

      {/* Suggestions List */}
      <div className="space-y-4">
        {suggestions.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-6xl mb-4">🤖</div>
            <div className="text-lg font-medium mb-2">No hay sugerencias disponibles</div>
            <div className="text-sm">
              {filter === 'pending' 
                ? 'No hay sugerencias pendientes por revisar'
                : 'Genera nuevas sugerencias para comenzar'
              }
            </div>
          </div>
        ) : (
          suggestions.map(suggestion => (
            <SuggestionCard
              key={suggestion.id}
              suggestion={suggestion}
              onApprove={approveSuggestion}
              onReject={rejectSuggestion}
              processing={processing}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default SuggestionsPanel