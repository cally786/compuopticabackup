import React, { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  BuildingStorefrontIcon,
  PhotoIcon,
  CheckCircleIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline'
import { brandService } from '../../services'
import { toast } from 'react-hot-toast'
import type { Tables } from '../../services'

type Brand = Tables<'brands'>

const BrandManagement: React.FC = () => {
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    logo_url: '',
    website_url: '',
    country_origin: '',
    is_active: true,
    is_featured: false,
    display_order: 0
  })

  useEffect(() => {
    loadBrands()
  }, [])

  const loadBrands = async () => {
    setLoading(true)
    try {
      const result = await brandService.getAllBrands()
      if (result.success && result.data) {
        setBrands(result.data)
      }
    } catch (error) {
      toast.error('Error al cargar marcas')
    } finally {
      setLoading(false)
    }
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (editingBrand) {
        const result = await brandService.updateBrand(editingBrand.id, {
          ...formData,
          updated_at: new Date().toISOString()
        })
        if (result.success) {
          toast.success('Marca actualizada')
          loadBrands()
          closeModal()
        }
      } else {
        const result = await brandService.createBrand({
          ...formData,
          slug: formData.slug || generateSlug(formData.name)
        })
        if (result.success) {
          toast.success('Marca creada')
          loadBrands()
          closeModal()
        }
      }
    } catch (error) {
      toast.error('Error al guardar marca')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Seguro que deseas eliminar esta marca?')) return
    
    try {
      const result = await brandService.deleteBrand(id)
      if (result.success) {
        toast.success('Marca eliminada')
        loadBrands()
      }
    } catch (error) {
      toast.error('Error al eliminar marca')
    }
  }

  const toggleFeatured = async (brand: Brand) => {
    try {
      const result = await brandService.updateBrand(brand.id, {
        is_featured: !brand.is_featured
      })
      if (result.success) {
        toast.success(brand.is_featured ? 'Marca removida de destacadas' : 'Marca destacada')
        loadBrands()
      }
    } catch (error) {
      toast.error('Error al actualizar marca')
    }
  }

  const openEditModal = (brand: Brand) => {
    setEditingBrand(brand)
    setFormData({
      name: brand.name,
      slug: brand.slug,
      description: brand.description || '',
      logo_url: brand.logo_url || '',
      website_url: brand.website_url || '',
      country_origin: brand.country_origin || '',
      is_active: brand.is_active ?? true,
      is_featured: brand.is_featured ?? false,
      display_order: brand.display_order || 0
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingBrand(null)
    setFormData({
      name: '',
      slug: '',
      description: '',
      logo_url: '',
      website_url: '',
      country_origin: '',
      is_active: true,
      is_featured: false,
      display_order: 0
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Gestión de Marcas</h1>
        <p className="mt-2 text-gray-600">
          Administra las marcas de productos
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center">
            <BuildingStorefrontIcon className="h-8 w-8 text-blue-500" />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Total Marcas</p>
              <p className="text-xl font-semibold">{brands.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center">
            <CheckCircleIcon className="h-8 w-8 text-green-500" />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Activas</p>
              <p className="text-xl font-semibold">
                {brands.filter(b => b.is_active).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center">
            <PhotoIcon className="h-8 w-8 text-purple-500" />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Destacadas</p>
              <p className="text-xl font-semibold">
                {brands.filter(b => b.is_featured).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center">
            <GlobeAltIcon className="h-8 w-8 text-orange-500" />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Países</p>
              <p className="text-xl font-semibold">
                {new Set(brands.map(b => b.country_origin).filter(Boolean)).size}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mb-6 flex justify-end">
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Nueva Marca
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {brands
          .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
          .map(brand => (
            <div key={brand.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
              {/* Logo */}
              <div className="h-32 bg-gray-100 rounded-t-lg flex items-center justify-center">
                {brand.logo_url ? (
                  <img 
                    src={brand.logo_url} 
                    alt={brand.name}
                    className="max-h-24 max-w-full object-contain"
                  />
                ) : (
                  <BuildingStorefrontIcon className="h-16 w-16 text-gray-400" />
                )}
              </div>
              
              {/* Content */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">{brand.name}</h3>
                    <p className="text-xs text-gray-500">{brand.slug}</p>
                  </div>
                  <div className="flex space-x-1">
                    {brand.is_featured && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                        ⭐
                      </span>
                    )}
                    {brand.is_active ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        Activa
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        Inactiva
                      </span>
                    )}
                  </div>
                </div>
                
                {brand.description && (
                  <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                    {brand.description}
                  </p>
                )}
                
                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  {brand.country_origin && (
                    <span>🌍 {brand.country_origin}</span>
                  )}
                  {brand.website_url && (
                    <a 
                      href={brand.website_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Sitio web
                    </a>
                  )}
                </div>
                
                {/* Actions */}
                <div className="flex justify-between pt-3 border-t">
                  <button
                    onClick={() => toggleFeatured(brand)}
                    className={`text-sm ${
                      brand.is_featured 
                        ? 'text-purple-600 hover:text-purple-700' 
                        : 'text-gray-600 hover:text-gray-700'
                    }`}
                  >
                    {brand.is_featured ? '★ Destacada' : '☆ Destacar'}
                  </button>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => openEditModal(brand)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(brand.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
      </div>

      {brands.length === 0 && (
        <div className="bg-white rounded-lg shadow-sm p-12">
          <div className="text-center">
            <BuildingStorefrontIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No hay marcas
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Comienza creando una nueva marca
            </p>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={closeModal}></div>
            
            <div className="relative bg-white rounded-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingBrand ? 'Editar Marca' : 'Nueva Marca'}
              </h3>
              
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Nombre *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          name: e.target.value,
                          slug: editingBrand ? formData.slug : generateSlug(e.target.value)
                        })
                      }}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      placeholder="se-genera-automaticamente"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Descripción
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      URL del Logo
                    </label>
                    <input
                      type="url"
                      value={formData.logo_url}
                      onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      placeholder="https://ejemplo.com/logo.png"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Sitio Web
                    </label>
                    <input
                      type="url"
                      value={formData.website_url}
                      onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      placeholder="https://marca.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      País de Origen
                    </label>
                    <input
                      type="text"
                      value={formData.country_origin}
                      onChange={(e) => setFormData({ ...formData, country_origin: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Colombia"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Orden de visualización
                    </label>
                    <input
                      type="number"
                      value={formData.display_order}
                      onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="is_active"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                        Marca activa
                      </label>
                    </div>
                    
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="is_featured"
                        checked={formData.is_featured}
                        onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="is_featured" className="ml-2 block text-sm text-gray-900">
                        Marca destacada
                      </label>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    {editingBrand ? 'Actualizar' : 'Crear'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BrandManagement