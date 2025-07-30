// ================================================================
// IMAGE MANAGEMENT PANEL - Gestión de imágenes por color/diseño
// ================================================================

import React, { useState, useEffect } from 'react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { Badge } from '../ui/Badge'
import { supabase } from '../../services/supabase'

// ===== INTERFACES =====
interface ProductImage {
  id: string
  product_id: string
  url: string
  alt_text?: string
  display_order: number
  is_primary: boolean
  color_group?: string
  is_active: boolean
  created_at: string
  
  // Joined data
  product?: {
    name: string
    display_name?: string
    sku: string
    family_id?: string
  }
  family?: {
    id: string
    name: string
    display_name?: string
  }
}

interface ImageGroup {
  color_group: string
  images: ProductImage[]
  product_count: number
  family_count: number
}

interface ImageManagementPanelProps {
  familyId?: string
  onImageUpdated?: () => void
}

// ===== IMAGE CARD COMPONENT =====
function ImageCard({ 
  image, 
  onEdit, 
  onDelete, 
  onTogglePrimary,
  onUpdateColorGroup,
  loading 
}: { 
  image: ProductImage
  onEdit: (image: ProductImage) => void
  onDelete: (id: string) => void
  onTogglePrimary: (id: string, isPrimary: boolean) => void
  onUpdateColorGroup: (id: string, colorGroup: string) => void
  loading: boolean
}) {
  const [editingColorGroup, setEditingColorGroup] = useState(false)
  const [newColorGroup, setNewColorGroup] = useState(image.color_group || '')

  const handleColorGroupSave = () => {
    onUpdateColorGroup(image.id, newColorGroup)
    setEditingColorGroup(false)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      {/* Image */}
      <div className="aspect-square bg-gray-50 relative">
        <img
          src={image.url}
          alt={image.alt_text || 'Imagen del producto'}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        
        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col space-y-1">
          {image.is_primary && (
            <Badge variant="primary" size="sm">Principal</Badge>
          )}
          {!image.is_active && (
            <Badge variant="secondary" size="sm">Inactiva</Badge>
          )}
        </div>

        {/* Quick Actions */}
        <div className="absolute top-2 right-2 flex flex-col space-y-1 opacity-0 hover:opacity-100 transition-opacity">
          <Button
            onClick={() => onEdit(image)}
            variant="outline"
            size="sm"
            className="w-8 h-8 p-0 bg-white/90 hover:bg-white"
            title="Editar imagen"
          >
            ✏️
          </Button>
          <Button
            onClick={() => onTogglePrimary(image.id, !image.is_primary)}
            variant="outline"
            size="sm"
            className="w-8 h-8 p-0 bg-white/90 hover:bg-white"
            title={image.is_primary ? 'Quitar como principal' : 'Marcar como principal'}
            disabled={loading}
          >
            {image.is_primary ? '★' : '☆'}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Product Info */}
        <div>
          <div className="font-medium text-sm text-gray-900">
            {image.product?.display_name || image.product?.name || 'Producto'}
          </div>
          <div className="text-xs text-gray-500">
            SKU: {image.product?.sku}
          </div>
          {image.family && (
            <div className="text-xs text-blue-600">
              Familia: {image.family.display_name || image.family.name}
            </div>
          )}
        </div>

        {/* Color Group */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Grupo de color
          </label>
          {editingColorGroup ? (
            <div className="flex space-x-1">
              <Input
                value={newColorGroup}
                onChange={(e) => setNewColorGroup(e.target.value)}
                placeholder="ej: negro, azul..."
                className="text-xs"
              />
              <Button
                onClick={handleColorGroupSave}
                size="sm"
                disabled={loading}
              >
                ✓
              </Button>
              <Button
                onClick={() => {
                  setEditingColorGroup(false)
                  setNewColorGroup(image.color_group || '')
                }}
                variant="outline"
                size="sm"
              >
                ✕
              </Button>
            </div>
          ) : (
            <div 
              className="text-sm px-2 py-1 bg-gray-100 rounded cursor-pointer hover:bg-gray-200 transition-colors"
              onClick={() => setEditingColorGroup(true)}
            >
              {image.color_group || 'Sin grupo'}
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="text-xs text-gray-500 space-y-1">
          <div>Orden: {image.display_order}</div>
          <div>Creada: {new Date(image.created_at).toLocaleDateString('es-CO')}</div>
        </div>

        {/* Actions */}
        <div className="flex space-x-2 pt-2 border-t">
          <Button
            onClick={() => onEdit(image)}
            variant="outline"
            size="sm"
            className="flex-1"
            disabled={loading}
          >
            Editar
          </Button>
          <Button
            onClick={() => {
              if (confirm('¿Estás seguro de eliminar esta imagen?')) {
                onDelete(image.id)
              }
            }}
            variant="outline"
            size="sm"
            className="text-red-600 border-red-300 hover:bg-red-50"
            disabled={loading}
          >
            Eliminar
          </Button>
        </div>
      </div>
    </div>
  )
}

// ===== COLOR GROUP COMPONENT =====
function ColorGroupSection({ 
  group, 
  onImageEdit, 
  onImageDelete, 
  onTogglePrimary,
  onUpdateColorGroup,
  onBulkAssign,
  loading 
}: { 
  group: ImageGroup
  onImageEdit: (image: ProductImage) => void
  onImageDelete: (id: string) => void
  onTogglePrimary: (id: string, isPrimary: boolean) => void
  onUpdateColorGroup: (id: string, colorGroup: string) => void
  onBulkAssign: (images: ProductImage[], colorGroup: string) => void
  loading: boolean
}) {
  const [expanded, setExpanded] = useState(true)
  const [selectedImages, setSelectedImages] = useState<string[]>([])

  const handleImageSelect = (imageId: string) => {
    setSelectedImages(prev => 
      prev.includes(imageId) 
        ? prev.filter(id => id !== imageId)
        : [...prev, imageId]
    )
  }

  const handleBulkAssign = () => {
    const selectedImageObjects = group.images.filter(img => selectedImages.includes(img.id))
    const newColorGroup = prompt('Nuevo grupo de color:', group.color_group)
    if (newColorGroup && selectedImageObjects.length > 0) {
      onBulkAssign(selectedImageObjects, newColorGroup)
      setSelectedImages([])
    }
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div 
        className="bg-gray-50 px-4 py-3 cursor-pointer hover:bg-gray-100 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-lg">
              {expanded ? '▼' : '▶'}
            </span>
            <div>
              <h3 className="font-medium text-gray-900">
                {group.color_group || 'Sin grupo de color'}
              </h3>
              <div className="text-sm text-gray-500">
                {group.images.length} imágenes • {group.product_count} productos • {group.family_count} familias
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {selectedImages.length > 0 && (
              <Button
                onClick={(e) => {
                  e.stopPropagation()
                  handleBulkAssign()
                }}
                size="sm"
                disabled={loading}
              >
                Reasignar ({selectedImages.length})
              </Button>
            )}
            <Badge variant="outline">
              {group.images.length} imágenes
            </Badge>
          </div>
        </div>
      </div>

      {/* Content */}
      {expanded && (
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {group.images.map(image => (
              <div key={image.id} className="relative">
                {/* Selection Checkbox */}
                <div className="absolute top-2 left-2 z-10">
                  <input
                    type="checkbox"
                    checked={selectedImages.includes(image.id)}
                    onChange={() => handleImageSelect(image.id)}
                    className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>
                
                <ImageCard
                  image={image}
                  onEdit={onImageEdit}
                  onDelete={onImageDelete}
                  onTogglePrimary={onTogglePrimary}
                  onUpdateColorGroup={onUpdateColorGroup}
                  loading={loading}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ===== MAIN COMPONENT =====
export function ImageManagementPanel({ familyId, onImageUpdated }: ImageManagementPanelProps) {
  const [images, setImages] = useState<ProductImage[]>([])
  const [imageGroups, setImageGroups] = useState<ImageGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterFamily, setFilterFamily] = useState<string>(familyId || 'all')
  const [editingImage, setEditingImage] = useState<ProductImage | null>(null)

  // ===== FETCH IMAGES =====
  const fetchImages = async () => {
    try {
      setLoading(true)
      setError(null)

      let query = supabase
        .from('product_images')
        .select(`
          id, product_id, url, alt_text, display_order, is_primary, 
          color_group, is_active, created_at,
          product:products!inner(
            name, display_name, sku,
            family_variants!inner(
              family:product_families!inner(id, name, display_name)
            )
          )
        `)
        .eq('is_active', true)
        .order('color_group', { ascending: true })
        .order('display_order', { ascending: true })

      // Filter by family if specified
      if (filterFamily !== 'all') {
        query = query.eq('product.family_variants.family.id', filterFamily)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      // Transform data
      const transformedImages: ProductImage[] = data?.map(img => ({
        id: img.id,
        product_id: img.product_id,
        url: img.url,
        alt_text: img.alt_text,
        display_order: img.display_order,
        is_primary: img.is_primary,
        color_group: img.color_group,
        is_active: img.is_active,
        created_at: img.created_at,
        product: {
          name: (img.product as any).name,
          display_name: (img.product as any).display_name,
          sku: (img.product as any).sku
        },
        family: (img.product as any).family_variants?.[0]?.family ? {
          id: (img.product as any).family_variants[0].family.id,
          name: (img.product as any).family_variants[0].family.name,
          display_name: (img.product as any).family_variants[0].family.display_name
        } : undefined
      })) || []

      // Filter by search query
      const filteredImages = searchQuery 
        ? transformedImages.filter(img => 
            img.product?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            img.product?.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            img.color_group?.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : transformedImages

      setImages(filteredImages)

      // Group images by color
      const groups = new Map<string, ProductImage[]>()
      filteredImages.forEach(image => {
        const colorGroup = image.color_group || 'sin_grupo'
        if (!groups.has(colorGroup)) {
          groups.set(colorGroup, [])
        }
        groups.get(colorGroup)!.push(image)
      })

      const imageGroups: ImageGroup[] = Array.from(groups.entries()).map(([colorGroup, images]) => {
        const uniqueProducts = new Set(images.map(img => img.product_id))
        const uniqueFamilies = new Set(images.map(img => img.family?.id).filter(Boolean))
        
        return {
          color_group: colorGroup === 'sin_grupo' ? '' : colorGroup,
          images,
          product_count: uniqueProducts.size,
          family_count: uniqueFamilies.size
        }
      })

      setImageGroups(imageGroups)

    } catch (error) {
      console.error('Error fetching images:', error)
      setError(error instanceof Error ? error.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  // ===== UPDATE COLOR GROUP =====
  const updateColorGroup = async (imageId: string, colorGroup: string) => {
    try {
      setActionLoading(true)

      const { error } = await supabase
        .from('product_images')
        .update({ color_group: colorGroup || null })
        .eq('id', imageId)

      if (error) throw error

      await fetchImages()
      onImageUpdated?.()
    } catch (error) {
      console.error('Error updating color group:', error)
      alert('Error al actualizar el grupo de color')
    } finally {
      setActionLoading(false)
    }
  }

  // ===== BULK ASSIGN =====
  const bulkAssignColorGroup = async (images: ProductImage[], colorGroup: string) => {
    try {
      setActionLoading(true)

      const updates = images.map(img => ({
        id: img.id,
        color_group: colorGroup || null
      }))

      const { error } = await supabase
        .from('product_images')
        .upsert(updates)

      if (error) throw error

      await fetchImages()
      onImageUpdated?.()
      alert(`${images.length} imágenes reasignadas al grupo "${colorGroup}"`)
    } catch (error) {
      console.error('Error bulk assigning color group:', error)
      alert('Error al reasignar imágenes')
    } finally {
      setActionLoading(false)
    }
  }

  // ===== TOGGLE PRIMARY =====
  const togglePrimary = async (imageId: string, isPrimary: boolean) => {
    try {
      setActionLoading(true)

      const { error } = await supabase
        .from('product_images')
        .update({ is_primary: isPrimary })
        .eq('id', imageId)

      if (error) throw error

      await fetchImages()
      onImageUpdated?.()
    } catch (error) {
      console.error('Error toggling primary:', error)
      alert('Error al cambiar imagen principal')
    } finally {
      setActionLoading(false)
    }
  }

  // ===== DELETE IMAGE =====
  const deleteImage = async (imageId: string) => {
    try {
      setActionLoading(true)

      const { error } = await supabase
        .from('product_images')
        .update({ is_active: false })
        .eq('id', imageId)

      if (error) throw error

      await fetchImages()
      onImageUpdated?.()
    } catch (error) {
      console.error('Error deleting image:', error)
      alert('Error al eliminar imagen')
    } finally {
      setActionLoading(false)
    }
  }

  // ===== INITIAL LOAD =====
  useEffect(() => {
    fetchImages()
  }, [filterFamily])

  useEffect(() => {
    const debounce = setTimeout(fetchImages, 300)
    return () => clearTimeout(debounce)
  }, [searchQuery])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestión de Imágenes</h2>
          <p className="text-gray-600">
            Organiza imágenes por grupos de color para compartir entre variantes
          </p>
        </div>

        <div className="flex space-x-3">
          <Button
            onClick={fetchImages}
            disabled={loading}
            variant="outline"
          >
            🔄 Actualizar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Buscar imágenes
            </label>
            <Input
              type="text"
              placeholder="Por producto, SKU o color..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filtrar por familia
            </label>
            <Select
              value={filterFamily}
              onChange={(e) => setFilterFamily(e.target.value)}
            >
              <option value="all">Todas las familias</option>
              {/* TODO: Load family options dynamically */}
            </Select>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-600">{images.length}</div>
          <div className="text-sm text-gray-600">Total imágenes</div>
        </div>
        <div className="bg-white border rounded-lg p-4">
          <div className="text-2xl font-bold text-green-600">{imageGroups.length}</div>
          <div className="text-sm text-gray-600">Grupos de color</div>
        </div>
        <div className="bg-white border rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-600">
            {imageGroups.reduce((sum, g) => sum + g.product_count, 0)}
          </div>
          <div className="text-sm text-gray-600">Productos con imágenes</div>
        </div>
        <div className="bg-white border rounded-lg p-4">
          <div className="text-2xl font-bold text-orange-600">
            {imageGroups.reduce((sum, g) => sum + g.family_count, 0)}
          </div>
          <div className="text-sm text-gray-600">Familias con imágenes</div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-red-800 font-medium">Error al cargar imágenes</div>
          <div className="text-red-600 text-sm">{error}</div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Image Groups */}
      {!loading && (
        <div className="space-y-4">
          {imageGroups.map((group, index) => (
            <ColorGroupSection
              key={`${group.color_group || 'no-group'}-${index}`}
              group={group}
              onImageEdit={setEditingImage}
              onImageDelete={deleteImage}
              onTogglePrimary={togglePrimary}
              onUpdateColorGroup={updateColorGroup}
              onBulkAssign={bulkAssignColorGroup}
              loading={actionLoading}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && imageGroups.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <div className="text-6xl mb-4">🖼️</div>
          <div className="text-lg font-medium mb-2">No se encontraron imágenes</div>
          <div className="text-sm">
            {searchQuery || filterFamily !== 'all'
              ? 'Intenta ajustar los filtros de búsqueda'
              : 'Las imágenes aparecerán aquí cuando se suban a los productos'
            }
          </div>
        </div>
      )}
    </div>
  )
}

export default ImageManagementPanel