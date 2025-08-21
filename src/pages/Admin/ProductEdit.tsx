import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import {
  ArrowLeftIcon,
  PhotoIcon,
  VideoCameraIcon,
  XMarkIcon,
  PlusIcon,
  CloudArrowUpIcon,
  LinkIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  RectangleGroupIcon,
  PencilIcon,
  PlayIcon
} from '@heroicons/react/24/outline'
import { productService } from '../../services/ProductService'
import { productVariantService } from '../../services/ProductVariantService'
import { imageUploadService } from '../../services/ImageUploadService'
import { videoUploadService } from '../../services/VideoUploadService'
import { categoryService, brandService, supabase } from '../../services'
import type { ProductWithRelations } from '../../services/supabase'
import type { ProductRow, VariantType } from '../../types/database-products'
import { generateVariantDescription } from '../../utils/productDisplay'
import AdminImageGrid from '../../components/Admin/AdminImageGrid'
import { ProductMediaGallery } from '../../components/features/ProductMediaGallery'
import {
  EYEWEAR_COLORS,
  EYEWEAR_SIZES,
  EYEWEAR_MATERIALS,
  EYEWEAR_STYLES,
  getColorByValue
} from '../../constants/eyewearVariants'
import type { MaterialComposition } from '../../types/database-products-materials'
import { createMaterialComposition, getMaterialDisplayText } from '../../types/database-products-materials'
import { validateEyewearConstants, validateEyewearData } from '../../utils/arrayValidation'
import MaterialSelector from '../../components/Admin/MaterialSelector'
import CreateVariantModal from '../../components/Admin/CreateVariantModal'
import ProductSelectorModal from '../../components/Admin/ProductSelectorModal'
import SharedImageSelector from '../../components/Admin/SharedImageSelector'
import { MediaUploader, type MediaFile } from '../../components/ui/ImageUploader'

interface ProductForm {
  technical_name: string
  commercial_name: string
  description: string
  short_description: string
  price_cents: number
  sale_price_cents: number | null
  landing_page_price_cents: number | null
  brand: string
  brand_id: string | null
  category: string
  category_id: string | null
  is_active: boolean
  is_featured: boolean
  is_new: boolean
  track_inventory: boolean
  stock_quantity: number | null
  variant_type: VariantType
  variant_attributes: Record<string, any>
  variant_parent_id: string | null
  offer_type: 'normal' | 'special'
  special_offer_text: string | null
}

const ProductEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [product, setProduct] = useState<ProductWithRelations | null>(null)
  const [formData, setFormData] = useState<ProductForm>({
    technical_name: '',
    commercial_name: '',
    description: '',
    short_description: '',
    price_cents: 0,
    sale_price_cents: null,
    landing_page_price_cents: null,
    brand: '',
    brand_id: null,
    category: '',
    category_id: null,
    is_active: true,
    is_featured: false,
    is_new: false,
    track_inventory: true,
    stock_quantity: 0,
    variant_type: 'standalone',
    variant_attributes: {},
    variant_parent_id: null,
    offer_type: 'normal',
    special_offer_text: null
  })
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [productVideos, setProductVideos] = useState<any[]>([])
  
  // Variant-related states
  const [variants, setVariants] = useState<ProductRow[]>([])
  const [parentProduct, setParentProduct] = useState<ProductRow | null>(null)
  const [showCreateVariantModal, setShowCreateVariantModal] = useState(false)
  const [showProductSelectorModal, setShowProductSelectorModal] = useState(false)
  const [selectorMode, setSelectorMode] = useState<'select-parent' | 'select-for-association'>('select-parent')
  const [modificationRestrictions, setModificationRestrictions] = useState<{
    canModify: boolean
    reason?: string
    restrictions?: string[]
  }>({ canModify: true })
  const [categories, setCategories] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])

  // Load categories and brands
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [categoriesResult, brandsResult] = await Promise.all([
          categoryService.getActiveCategories(),
          brandService.getActiveBrands()
        ])
        
        if (categoriesResult.success && categoriesResult.data) {
          setCategories(categoriesResult.data)
        }
        if (brandsResult.success && brandsResult.data) {
          setBrands(brandsResult.data)
        }
      } catch (error) {
        console.error('Error loading categories/brands:', error)
      }
    }
    loadOptions()
  }, [])

  // Load product data
  useEffect(() => {
    const loadProduct = async () => {
      if (!id) return

      setLoading(true)
      try {
        const result = await productService.getProductById(id)
        
        if (result.error || !result.data) {
          toast.error('Error al cargar el producto')
          navigate('/admin/products')
          return
        }

        const productData = result.data
        setProduct(productData)
        
        // Populate form data with migration logic
        const attributes = productData.variant_attributes || {}
        
        // Migration: Convert legacy material string to MaterialComposition
        let materialComposition = attributes.material_composition
        if (!materialComposition && attributes.material) {
          materialComposition = createMaterialComposition(attributes.material)
        }
        
        setFormData({
          technical_name: productData.technical_name || productData.name,
          commercial_name: productData.commercial_name || productData.name,
          description: productData.description || '',
          short_description: productData.short_description || '',
          price_cents: productData.price_cents,
          sale_price_cents: productData.sale_price_cents,
          landing_page_price_cents: (productData as any).landing_page_price_cents,
          brand: productData.brand?.name || '',
          brand_id: productData.brand_id || null,
          category: productData.category?.name || '',
          category_id: productData.category_id || null,
          is_active: productData.is_active,
          is_featured: productData.is_featured || false,
          is_new: productData.is_new || false,
          track_inventory: productData.track_inventory,
          stock_quantity: productData.stock_quantity,
          variant_type: productData.variant_type || 'standalone',
          variant_attributes: {
            ...attributes,
            material_composition: materialComposition
          },
          variant_parent_id: productData.variant_parent_id || null,
          offer_type: (productData as any).offer_type || 'normal',
          special_offer_text: (productData as any).special_offer_text || null
        })

        // Load variant-related data
        await loadVariantData(productData)
        
        // Load product videos
        await loadProductVideos(productData.id)
        
        // Check modification restrictions
        await checkModificationRestrictions(productData.id)
      } catch (error) {
        toast.error('Error al cargar el producto')
        navigate('/admin/products')
      } finally {
        setLoading(false)
      }
    }

    loadProduct()
  }, [id, navigate])

  // ✅ Monitor variant_attributes changes for debugging (disabled in production)
  // useEffect(() => {
  //   if (process.env.NODE_ENV === 'development') {
  //     console.log(`🎯 formData.variant_attributes changed:`, formData.variant_attributes)
  //   }
  // }, [formData.variant_attributes])

  // ✅ Validate arrays on component mount (run once)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Validating eyewear constants...')
      validateEyewearConstants()
      validateEyewearData()
    }
  }, [])

  // ✅ Memoize material composition to prevent infinite re-renders
  const memoizedMaterialComposition = useMemo(() => 
    formData.variant_attributes.material_composition || null, 
    [formData.variant_attributes.material_composition]
  )

  // ✅ Memoize onChange handler to prevent MaterialSelector re-renders
  const handleMaterialCompositionChange = useCallback((composition: MaterialComposition) => {
    setFormData(prev => ({
      ...prev,
      variant_attributes: {
        ...prev.variant_attributes,
        material_composition: composition,
        material: composition.primary_material // Legacy compatibility
      }
    }))
  }, [])  // No dependencies - always stable

  // Load variant-related data (variants if parent, parent if variant)
  const loadVariantData = async (productData: ProductWithRelations) => {
    try {
      if (productData.variant_type === 'parent') {
        // Load variants for this parent product
        const variantsResult = await productVariantService.getVariantsByParent(productData.id)
        if (!variantsResult.error) {
          setVariants(variantsResult.data || [])
        }
      } else if (productData.variant_type === 'variant' && productData.variant_parent_id) {
        // Load parent product data
        const parentResult = await productService.getProductById(productData.variant_parent_id)
        if (!parentResult.error && parentResult.data) {
          setParentProduct(parentResult.data)
        }
      }
    } catch (error) {
      console.error('Error loading variant data:', error)
    }
  }

  // Load product videos
  const loadProductVideos = async (productId: string) => {
    try {
      const { data: videos, error } = await supabase
        .from('product_videos')
        .select('*')
        .eq('product_id', productId)
        .eq('is_active', true)
        .order('display_order', { ascending: true })

      if (!error && videos) {
        setProductVideos(videos)
      }
    } catch (error) {
      console.error('Error loading product videos:', error)
    }
  }

  // Handle video deletion
  const handleVideoDeleted = async (videoId: string) => {
    const confirmDelete = confirm('¿Estás seguro de que deseas eliminar este video? Esta acción no se puede deshacer.')
    
    if (!confirmDelete) return

    try {
      const result = await videoUploadService.deleteVideo(videoId)
      
      if (result.error) {
        toast.error(`Error al eliminar video: ${result.error.message}`)
        return
      }

      // Remove video from local state
      setProductVideos(prev => prev.filter(video => video.id !== videoId))
      toast.success('Video eliminado correctamente')

    } catch (error) {
      console.error('Error deleting video:', error)
      toast.error('Error al eliminar el video')
    }
  }

  // Check what modifications are allowed for this product
  const checkModificationRestrictions = async (productId: string) => {
    try {
      const result = await productVariantService.canModifyProduct(productId)
      if (!result.error && result.data) {
        setModificationRestrictions(result.data)
      }
    } catch (error) {
      console.error('Error checking modification restrictions:', error)
    }
  }

  // Handle variant creation
  const handleVariantCreated = (newVariant: ProductRow) => {
    setVariants(prev => [...prev, newVariant])
    toast.success('Variante creada exitosamente')
  }

  // Handle product selection for parent/association
  const handleProductSelected = async (selectedProduct: ProductRow, isParent: boolean) => {
    if (!product) return

    console.log('handleProductSelected called:', {
      selectedProduct: selectedProduct.id,
      isParent,
      selectorMode,
      currentProduct: product.id
    })

    try {
      if (selectorMode === 'select-parent') {
        // Associate current product as variant of selected product
        const result = await productVariantService.associateAsVariant({
          variant_product_id: product.id,
          parent_product_id: selectedProduct.id
        })

        if (result.error) {
          toast.error(`Error al asociar como variante: ${result.error}`)
          return
        }

        toast.success('Producto asociado como variante exitosamente')
        navigate('/admin/products')
      } else if (selectorMode === 'select-for-association') {
        // Handle association based on isParent flag
        // isParent false means selected product becomes variant of current product
        const variantId = isParent ? product.id : selectedProduct.id
        const parentId = isParent ? selectedProduct.id : product.id

        console.log('Association params:', {
          variantId,
          parentId,
          currentProductType: product.variant_type
        })

        const result = await productVariantService.associateAsVariant({
          variant_product_id: variantId,
          parent_product_id: parentId
        })

        if (result.error) {
          console.error('Association error:', result.error)
          toast.error(`Error al asociar productos: ${result.error}`)
          return
        }

        console.log('Association successful:', result.data)
        toast.success('Productos asociados exitosamente')
        
        // Close the modal
        setShowProductSelectorModal(false)
        
        // No need to update product type manually - the service handles it automatically
        
        // Force page reload to ensure all data is fresh from database
        toast('Recargando página para mostrar cambios...', {
          icon: '🔄',
          duration: 1500
        })
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      }
    } catch (error) {
      console.error('Error processing association:', error)
      toast.error(`Error al procesar la asociación: ${error?.message || error}`)
    }
  }

  // Handle shared image added
  const handleSharedImageAdded = async (imageId: string) => {
    toast.success('Imagen agregada desde variante relacionada')
    
    // Refresh product data to show the new image
    try {
      const refreshedProduct = await productService.getProductById(id!)
      if (!refreshedProduct.error && refreshedProduct.data) {
        setProduct(refreshedProduct.data)
      }
    } catch (error) {
      console.error('Error refreshing product after image add:', error)
    }
  }

  // Handle shared image removed
  const handleSharedImageRemoved = async (imageId: string) => {
    toast.success('Imagen desasociada correctamente')
    
    // Refresh product data to remove the image from the list
    try {
      const refreshedProduct = await productService.getProductById(id!)
      if (!refreshedProduct.error && refreshedProduct.data) {
        setProduct(refreshedProduct.data)
      }
    } catch (error) {
      console.error('Error refreshing product after image removal:', error)
    }
  }

  // Handle image disassociation from AdminImageGrid
  const handleImageDisassociated = async (imageId: string) => {
    try {
      const result = await productVariantService.removeImageFromProduct(imageId, product!.id)
      
      if (result.error) {
        toast.error(`Error al desasociar imagen: ${result.error}`)
        return
      }
      
      // Refresh product data
      const refreshedProduct = await productService.getProductById(id!)
      if (!refreshedProduct.error && refreshedProduct.data) {
        setProduct(refreshedProduct.data)
      }
    } catch (error) {
      console.error('Error disassociating image:', error)
      toast.error('Error al desasociar la imagen')
    }
  }

  // State for shared image URLs
  const [sharedImageUrls, setSharedImageUrls] = useState<string[]>([])
  const [sharedImageSources, setSharedImageSources] = useState<Record<string, string>>({})

  // Load shared image URLs when product images are available (efficient implementation)
  useEffect(() => {
    const loadSharedUrls = async () => {
      if (!product?.product_images || product.product_images.length === 0) {
        setSharedImageUrls([])
        return
      }
      
      try {
        const currentUrls = product.product_images.map(img => img.url)
        console.log('🔍 Checking for shared images among URLs:', currentUrls)

        // Single query to check all URLs at once (more efficient) and get product names
        const { data: sharedResults, error } = await supabase
          .from('product_images')
          .select(`
            url, 
            product_id,
            products!inner(
              id,
              name,
              commercial_name
            )
          `)
          .in('url', currentUrls)
          .neq('product_id', product.id)
          
        if (error) {
          console.error('Error checking shared images:', error)
          setSharedImageUrls([])
          setSharedImageSources({})
          return
        }

        // Extract URLs that are shared and create sources map
        const sharedUrls = [...new Set(sharedResults?.map(result => result.url) || [])]
        const sourcesMap: Record<string, string> = {}
        
        sharedResults?.forEach((result: any) => {
          if (result.url && result.products) {
            sourcesMap[result.url] = result.products.commercial_name || result.products.name
          }
        })
        
        console.log('🔍 Found shared image URLs:', sharedUrls)
        console.log('🔍 Shared image sources:', sourcesMap)
        setSharedImageUrls(sharedUrls)
        setSharedImageSources(sourcesMap)
      } catch (error) {
        console.error('Error getting shared image URLs:', error)
        setSharedImageUrls([])
        setSharedImageSources({})
      }
    }
    
    // Only run when product.product_images changes, with debounce
    const timeoutId = setTimeout(loadSharedUrls, 100)
    return () => clearTimeout(timeoutId)
  }, [product?.product_images?.length, product?.id]) // Depend on length and ID only

  // Handle variant disassociation
  const handleDisassociateVariant = async (variantId: string) => {
    const message = '¿Estás seguro de que deseas desasociar esta variante?\n\n' +
                    '⚠️ IMPORTANTE: Los campos heredados del padre (nombre comercial, categoría, marca, descripción) ' +
                    'permanecerán con los valores del padre. Si necesitas cambiarlos, deberás editarlos manualmente después de desasociar.'
    
    if (!confirm(message)) {
      return
    }

    try {
      const result = await productVariantService.removeVariantAssociation(variantId)
      
      if (result.error) {
        toast.error(`Error al desasociar variante: ${result.error}`)
        return
      }

      toast.success('Variante desasociada exitosamente')
      
      // Remove variant from local state
      setVariants(prev => prev.filter(v => v.id !== variantId))
      
      // If no more variants, update product type back to standalone
      if (variants.length === 1 && product) {
        await productService.updateProduct(product.id, { variant_type: 'standalone' })
        setFormData(prev => ({ ...prev, variant_type: 'standalone' }))
      }
    } catch (error) {
      toast.error('Error al desasociar la variante')
    }
  }

  const handleInputChange = (field: keyof ProductForm, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  // ✅ Fixed: Handler específico para variant_attributes que evita stale closures
  const handleVariantAttributeChange = (attribute: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      variant_attributes: {
        ...prev.variant_attributes,
        [attribute]: value
      }
    }))
  }

  const handleMediaFilesChange = (files: MediaFile[]) => {
    setMediaFiles(files)
  }

  // Handle image deleted callback from AdminImageGrid
  const handleImageDeleted = (imageId: string) => {
    // 🗑️ HARD DELETE: Remove image completely from state
    setProduct(prev => {
      if (!prev) return prev
      
      return {
        ...prev,
        product_images: prev.product_images?.filter(img => img.id !== imageId) || []
      }
    })
    
    // Update the counter in the UI to reflect the change
    setFormData(prev => ({ ...prev, updated_at: new Date().toISOString() }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!id || !product) return

    setSaving(true)
    try {
      const updateData = {
        technical_name: formData.technical_name,
        commercial_name: formData.commercial_name,
        name: formData.commercial_name, // Para compatibilidad
        description: formData.description,
        short_description: formData.short_description,
        price_cents: formData.price_cents,
        sale_price_cents: formData.sale_price_cents || null,
        landing_page_price_cents: formData.landing_page_price_cents || null,
        brand_id: formData.brand_id,
        category_id: formData.category_id,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        is_new: formData.is_new,
        track_inventory: formData.track_inventory,
        stock_quantity: formData.track_inventory ? formData.stock_quantity : null,
        variant_type: formData.variant_type,
        variant_attributes: formData.variant_attributes,
        variant_parent_id: formData.variant_parent_id,
        offer_type: formData.offer_type,
        special_offer_text: formData.special_offer_text
      }

      const result = await productService.updateProduct(id, updateData)
      
      if (result.error) {
        toast.error('Error al actualizar el producto')
        return
      }

      // 🔄 If this is a parent product and we changed inheritable fields, update variants
      if (product.variant_type === 'parent' && variants.length > 0) {
        const hasInheritableChanges = (
          formData.commercial_name !== product.commercial_name ||
          formData.description !== product.description ||
          formData.short_description !== product.short_description ||
          formData.brand_id !== product.brand_id ||
          formData.category_id !== product.category_id
        )

        if (hasInheritableChanges) {
          console.log('🔄 Parent product updated with inheritable changes, updating variants...')
          
          const variantUpdateData: any = {}
          if (formData.commercial_name !== product.commercial_name) {
            variantUpdateData.commercial_name = formData.commercial_name
            variantUpdateData.name = formData.commercial_name
          }
          if (formData.description !== product.description) {
            variantUpdateData.description = formData.description
          }
          if (formData.short_description !== product.short_description) {
            variantUpdateData.short_description = formData.short_description
          }
          if (formData.brand_id !== product.brand_id) {
            variantUpdateData.brand_id = formData.brand_id
          }
          if (formData.category_id !== product.category_id) {
            variantUpdateData.category_id = formData.category_id
          }

          const variantResult = await productVariantService.updateVariantsFromParent(id, variantUpdateData)
          
          if (variantResult.error) {
            console.warn('⚠️ Error updating variants:', variantResult.error)
            toast.error(`Producto actualizado, pero error al actualizar ${variants.length} variantes: ${variantResult.error}`)
          } else if (variantResult.data && variantResult.data > 0) {
            console.log(`✅ Updated ${variantResult.data} variants with parent changes`)
            toast.success(`Producto actualizado correctamente. ${variantResult.data} variantes actualizadas automáticamente.`)
          } else {
            toast.success('Producto actualizado correctamente')
          }
        } else {
          toast.success('Producto actualizado correctamente')
        }
      }

      // Process media uploads if there are new files
      if (mediaFiles.length > 0) {
        setUploading(true)
        try {
          // Separate images and videos
          const imageFiles = mediaFiles.filter(f => f.mediaType === 'image').map(f => f.file)
          const videoFiles = mediaFiles.filter(f => f.mediaType === 'video')
          
          // Upload images first
          if (imageFiles.length > 0) {
            const uploadResult = await imageUploadService.uploadProductImages(
              id,
              imageFiles,
              {
                colorGroup: formData.variant_attributes.color || undefined,
                familyId: product.variant_parent_id || product.id,
                sharingStrategy: product.variant_type === 'variant' ? 'by_color' : 'none',
                isCatalogImage: product.variant_type !== 'variant'
              }
            )

            if (uploadResult.error) {
              toast.error(`Error al subir imágenes: ${uploadResult.error.message}`)
            }
          }
          
          // Upload videos individually to handle trim data
          if (videoFiles.length > 0) {
            let uploadedVideos = 0
            let hasErrors = false

            for (let i = 0; i < videoFiles.length; i++) {
              const videoFile = videoFiles[i]
              
              try {
                const uploadResult = await videoUploadService.uploadSingleProductVideo(
                  id,
                  videoFile.file,
                  {
                    colorGroup: formData.variant_attributes.color || undefined,
                    familyId: product.variant_parent_id || product.id,
                    sharingStrategy: product.variant_type === 'variant' ? 'shared_color' : 'unique',
                    isCatalogVideo: product.variant_type !== 'variant',
                    displayOrder: i,
                    // Include trim information if available
                    trimStart: videoFile.trimStart,
                    trimEnd: videoFile.trimEnd,
                    originalDuration: videoFile.originalDuration || videoFile.duration,
                    // Include crop information if available
                    cropX: videoFile.cropX,
                    cropY: videoFile.cropY,
                    cropWidth: videoFile.cropWidth,
                    cropHeight: videoFile.cropHeight,
                    originalVideoWidth: videoFile.originalWidth,
                    originalVideoHeight: videoFile.originalHeight
                  }
                )

                if (uploadResult.error) {
                  toast.error(`Error al subir video ${videoFile.name}: ${uploadResult.error.message}`)
                  hasErrors = true
                } else {
                  uploadedVideos++
                }
              } catch (error) {
                toast.error(`Error inesperado al subir video ${videoFile.name}`)
                hasErrors = true
              }
            }

            if (uploadedVideos > 0) {
              toast.success(`${uploadedVideos} videos subidos correctamente`)
            }
            if (hasErrors && uploadedVideos === 0) {
              toast.error('No se pudieron subir los videos')
            }
          }
          
          // Clear uploaded files and refresh product data
          setMediaFiles([])
          
          const refreshedProduct = await productService.getProductById(id)
          if (!refreshedProduct.error && refreshedProduct.data) {
            setProduct(refreshedProduct.data)
          }
          
          // Reload videos after upload
          await loadProductVideos(id)
          
          const totalFiles = imageFiles.length + videoFiles.length
          toast.success(`Producto actualizado con ${totalFiles} archivos`)
          
        } catch (error) {
          toast.error('Error al procesar los archivos')
          console.error('Media upload error:', error)
        } finally {
          setUploading(false)
        }
      } else if (product.variant_type !== 'parent' || variants.length === 0) {
        // Only show general success message if it's not a parent product 
        // (parent products already show their success message above)
        toast.success('Producto actualizado correctamente')
      }

      // 🔄 DON'T navigate away automatically - let user see the updated images
    } catch (error) {
      toast.error('Error al actualizar el producto')
    } finally {
      setSaving(false)
    }
  }

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(cents / 100)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-10 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Producto no encontrado
        </h3>
        <Link
          to="/admin/products"
          className="text-blue-600 hover:text-blue-700"
        >
          Volver a productos
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to="/admin/products"
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Editar Producto</h1>
            <p className="text-gray-600">{product.commercial_name || product.name}</p>
            <p className="text-xs text-gray-500 font-mono">{product.technical_name || product.name}</p>
          </div>
        </div>
        
        {/* Admin Navigation Actions */}
        <div className="flex items-center space-x-3">
          {/* View All Products */}
          <Link
            to="/admin/products"
            className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-md transition-colors"
            title="Ver todos los productos"
          >
            <RectangleGroupIcon className="h-4 w-4 mr-2" />
            Todos los Productos
          </Link>
        </div>
      </div>

      {/* Restrictions Notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start">
          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400 mr-2 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-yellow-800 mb-1">Restricciones de Edición</h3>
            <p className="text-xs text-yellow-700">
              Los productos solo se crean desde SIIGO. Aquí puedes editar: <strong>color, imágenes, stock, descripción, categoría, tallas, material, estilo, precio</strong> y activar/desactivar productos.
              Las variantes solo se asocian desde el producto padre.
            </p>
          </div>
        </div>
      </div>

      {/* Parent Product Inheritance Notice */}
      {product.variant_type === 'parent' && variants.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <LinkIcon className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-blue-900 mb-1">
                Producto Padre con {variants.length} Variante{variants.length === 1 ? '' : 's'}
              </h3>
              <p className="text-xs text-blue-800">
                Los cambios en <strong>nombre comercial, descripción, categoría y marca</strong> se aplicarán automáticamente 
                a todas las variantes cuando guardes el producto.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Información Básica
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Técnico (Interno) *
                  </label>
                  <input
                    type="text"
                    value={formData.technical_name}
                    readOnly
                    disabled
                    className="w-full border border-gray-300 rounded-md px-3 py-2 bg-gray-100 text-gray-500 cursor-not-allowed font-mono text-sm"
                    placeholder="Ej: VOG-VO5211S-BLK-52"
                  />
                  <p className="text-xs text-red-600 mt-1">🔒 Solo se puede modificar desde SIIGO ERP</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Comercial (Clientes) *
                    {formData.variant_type === 'variant' && (
                      <span className="ml-2 text-xs text-purple-600 font-normal">🔒 Heredado del padre</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={formData.commercial_name}
                    onChange={(e) => handleInputChange('commercial_name', e.target.value)}
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      formData.variant_type === 'variant' 
                        ? 'bg-gray-50 border-gray-200 cursor-not-allowed' 
                        : 'border-gray-300'
                    }`}
                    placeholder="Ej: Vogue VO5211S Elegance Black"
                    required
                    disabled={formData.variant_type === 'variant'}
                  />
                  <p className="text-xs text-gray-500 mt-1">Nombre que verán los clientes en la tienda</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Categoría *
                      {formData.variant_type === 'variant' && (
                        <span className="ml-2 text-xs text-purple-600 font-normal">🔒 Heredado del padre</span>
                      )}
                    </label>
                    <select
                      value={formData.category_id || ''}
                      onChange={(e) => {
                        const selectedCategory = categories.find(c => c.id === e.target.value)
                        setFormData({
                          ...formData,
                          category_id: e.target.value || null,
                          category: selectedCategory?.name || ''
                        })
                      }}
                      className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        formData.variant_type === 'variant' 
                          ? 'bg-gray-50 border-gray-200 cursor-not-allowed' 
                          : 'border-gray-300'
                      }`}
                      required
                      disabled={formData.variant_type === 'variant'}
                    >
                      <option value="">Seleccionar categoría...</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Marca *
                      {formData.variant_type === 'variant' && (
                        <span className="ml-2 text-xs text-purple-600 font-normal">🔒 Heredado del padre</span>
                      )}
                    </label>
                    <select
                      value={formData.brand_id || ''}
                      onChange={(e) => {
                        const selectedBrand = brands.find(b => b.id === e.target.value)
                        setFormData({
                          ...formData,
                          brand_id: e.target.value || null,
                          brand: selectedBrand?.name || ''
                        })
                      }}
                      className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        formData.variant_type === 'variant' 
                          ? 'bg-gray-50 border-gray-200 cursor-not-allowed' 
                          : 'border-gray-300'
                      }`}
                      required
                      disabled={formData.variant_type === 'variant'}
                    >
                      <option value="">Seleccionar marca...</option>
                      {brands.map(brand => (
                        <option key={brand.id} value={brand.id}>
                          {brand.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción Corta
                    {formData.variant_type === 'variant' && (
                      <span className="ml-2 text-xs text-purple-600 font-normal">🔒 Heredado del padre</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={formData.short_description}
                    onChange={(e) => handleInputChange('short_description', e.target.value)}
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      formData.variant_type === 'variant' 
                        ? 'bg-gray-50 border-gray-200 cursor-not-allowed' 
                        : 'border-gray-300'
                    }`}
                    placeholder="Resumen breve del producto"
                    disabled={formData.variant_type === 'variant'}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción Completa
                    {formData.variant_type === 'variant' && (
                      <span className="ml-2 text-xs text-purple-600 font-normal">🔒 Heredado del padre</span>
                    )}
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={4}
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      formData.variant_type === 'variant' 
                        ? 'bg-gray-50 border-gray-200 cursor-not-allowed' 
                        : 'border-gray-300'
                    }`}
                    placeholder="Descripción detallada del producto"
                    disabled={formData.variant_type === 'variant'}
                  />
                </div>
              </div>
            </div>

            {/* Product Attributes */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Atributos de Variante
              </h3>
              
              {/* Info sobre herencia según tipo */}
              {formData.variant_type === 'variant' && parentProduct && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-sm text-blue-800">
                    🧬 <strong>Herencia:</strong> Como variante, estos atributos pueden heredarse del producto padre o ser únicos de esta variante.
                  </p>
                </div>
              )}
              {formData.variant_type === 'parent' && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-sm text-green-800">
                    👑 <strong>Producto Padre:</strong> Estos serán los atributos base que pueden heredar las variantes.
                  </p>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                {/* Color */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Color *
                  </label>
                  <select
                    value={formData.variant_attributes.color || ''}
                    onChange={(e) => {
                      if (process.env.NODE_ENV === 'development') {
                        console.log(`🎨 Color select changed:`, e.target.value)
                      }
                      e.preventDefault = undefined // ✅ Ensure event isn't prevented
                      handleVariantAttributeChange('color', e.target.value)
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Seleccionar color...</option>
                    {EYEWEAR_COLORS.map((color, index) => (
                      <option 
                        key={`color-${color.value}-${index}`} 
                        value={color.value}
                        data-testid={`color-option-${color.value}`}
                      >
                        {color.label}
                      </option>
                    ))}
                  </select>
                  {formData.variant_attributes.color && (
                    <div className="flex items-center mt-2 space-x-2">
                      <div className={`w-4 h-4 rounded-full ${getColorByValue(formData.variant_attributes.color)?.cssClass} ring-1 ring-gray-300`} />
                      <span className="text-xs text-gray-600">
                        {getColorByValue(formData.variant_attributes.color)?.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Talla */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Talla
                  </label>
                  <select
                    value={formData.variant_attributes.size || ''}
                    onChange={(e) => {
                      if (process.env.NODE_ENV === 'development') {
                        console.log(`📏 Size select changed:`, e.target.value)
                      }
                      e.preventDefault = undefined // ✅ Ensure event isn't prevented
                      handleVariantAttributeChange('size', e.target.value)
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Seleccionar talla...</option>
                    {EYEWEAR_SIZES.map((size, index) => (
                      <option 
                        key={`size-${size.value}-${index}`} 
                        value={size.value} 
                        title={size.description}
                        data-testid={`size-option-${size.value}`}
                      >
                        {size.label}
                      </option>
                    ))}
                  </select>
                  {formData.variant_attributes.size && (
                    <p className="text-xs text-gray-500 mt-1">
                      {EYEWEAR_SIZES.find(s => s.value === formData.variant_attributes.size)?.description}
                    </p>
                  )}
                </div>

                {/* Material Composition */}
                <div className="col-span-2">
                  <MaterialSelector
                    value={memoizedMaterialComposition}
                    onChange={handleMaterialCompositionChange}
                    required={false}
                  />
                </div>

                {/* Estilo (Opcional) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estilo (Opcional)
                  </label>
                  <select
                    value={formData.variant_attributes.style || ''}
                    onChange={(e) => handleVariantAttributeChange('style', e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Sin estilo específico</option>
                    {EYEWEAR_STYLES.map(style => (
                      <option key={style.value} value={style.value} title={style.description}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                  {formData.variant_attributes.style && (
                    <p className="text-xs text-gray-500 mt-1">
                      {EYEWEAR_STYLES.find(s => s.value === formData.variant_attributes.style)?.description}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Preview del nombre final */}
              {(formData.variant_attributes.color || formData.variant_attributes.size || formData.variant_attributes.material_composition) && (
                <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
                  <h4 className="text-sm font-medium text-gray-900 mb-1">Vista Previa:</h4>
                  <p className="text-sm text-gray-600">
                    <strong>En carrito se mostrará:</strong> "{formData.commercial_name}
                    {formData.variant_attributes.color && ` ${getColorByValue(formData.variant_attributes.color)?.label || formData.variant_attributes.color}`}"
                  </p>
                  <div className="text-xs text-gray-500 mt-1 space-y-1">
                    <p>{generateVariantDescription({ variant_attributes: formData.variant_attributes } as ProductRow)}</p>
                    {formData.variant_attributes.material_composition && (
                      <p>
                        <strong>Material:</strong> {getMaterialDisplayText(formData.variant_attributes.material_composition)}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Precios
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio Regular *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.price_cents / 100}
                      onChange={(e) => handleInputChange('price_cents', Math.round(parseFloat(e.target.value) * 100))}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Precio base del producto</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio de Oferta
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.sale_price_cents ? formData.sale_price_cents / 100 : ''}
                      onChange={(e) => {
                        const value = e.target.value
                        handleInputChange('sale_price_cents', value ? Math.round(parseFloat(value) * 100) : null)
                      }}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      placeholder="Opcional"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Para el catálogo general</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio Landing Page
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.landing_page_price_cents ? formData.landing_page_price_cents / 100 : ''}
                      onChange={(e) => {
                        const value = e.target.value
                        handleInputChange('landing_page_price_cents', value ? Math.round(parseFloat(value) * 100) : null)
                      }}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      placeholder="Opcional"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Precio especial para LP</p>
                </div>
              </div>

              {/* Offer Settings */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="text-md font-medium text-gray-900 mb-4">Configuración de Ofertas</h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Oferta
                    </label>
                    <select
                      value={formData.offer_type}
                      onChange={(e) => handleInputChange('offer_type', e.target.value as 'normal' | 'special')}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="normal">Oferta Normal</option>
                      <option value="special">Oferta Especial</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Las ofertas especiales permiten personalizar el mensaje que se muestra en las landing pages
                    </p>
                  </div>

                  {formData.offer_type === 'special' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Texto de Oferta Especial
                      </label>
                      <input
                        type="text"
                        value={formData.special_offer_text || ''}
                        onChange={(e) => handleInputChange('special_offer_text', e.target.value || null)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Ej: Precio especial - Últimas unidades"
                        maxLength={100}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Este texto se mostrará en las landing pages en lugar del porcentaje de descuento
                      </p>
                    </div>
                  )}

                  {/* Preview */}
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                    <h5 className="text-sm font-medium text-gray-900 mb-1">Vista Previa en Landing Pages:</h5>
                    <div className="text-sm text-gray-600">
                      {formData.offer_type === 'special' && formData.special_offer_text ? (
                        <div className="space-y-1">
                          <span className="inline-block bg-emerald-50 text-emerald-700 px-2 py-1 rounded text-xs">
                            {formData.special_offer_text}
                          </span>
                          {formData.landing_page_price_cents && (
                            <div className="text-xs text-gray-500">
                              Precio LP: ${(formData.landing_page_price_cents / 100).toLocaleString('es-CO')} 
                              {formData.landing_page_price_cents < formData.price_cents && (
                                <span className="ml-1 text-emerald-600">
                                  (ahorra {Math.round(((formData.price_cents - formData.landing_page_price_cents) / formData.price_cents) * 100)}%)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      ) : formData.landing_page_price_cents && formData.landing_page_price_cents < formData.price_cents ? (
                        <div className="space-y-1">
                          <span className="inline-block bg-emerald-50 text-emerald-700 px-2 py-1 rounded text-xs">
                            Ahorra {Math.round(((formData.price_cents - formData.landing_page_price_cents) / formData.price_cents) * 100)}%
                          </span>
                          <div className="text-xs text-gray-500">
                            Precio LP: ${(formData.landing_page_price_cents / 100).toLocaleString('es-CO')}
                          </div>
                        </div>
                      ) : formData.sale_price_cents && formData.sale_price_cents < formData.price_cents ? (
                        <div className="space-y-1">
                          <span className="inline-block bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                            Ahorra {Math.round(((formData.price_cents - formData.sale_price_cents) / formData.price_cents) * 100)}% (precio catálogo)
                          </span>
                          <div className="text-xs text-gray-500">
                            Precio oferta: ${(formData.sale_price_cents / 100).toLocaleString('es-CO')}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">No hay oferta configurada para LP</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Variantes */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Gestión de Variantes
              </h3>
              
              {/* Determinar estado del producto para variantes */}
              {(() => {
                const isVariant = formData.variant_type === 'variant'
                const hasVariants = variants.length > 0
                
                // Si es variante (hijo), no puede tener variantes
                if (isVariant) {
                  return (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-md">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start">
                          <ExclamationTriangleIcon className="h-5 w-5 text-amber-400 mr-2 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-amber-900">
                              Este producto es una variante
                            </p>
                            <p className="text-xs text-amber-700 mt-1">
                              Las variantes no pueden tener otras variantes asociadas.
                            </p>
                            {parentProduct && (
                              <div className="mt-3 p-2 bg-white border border-amber-200 rounded">
                                <p className="text-xs font-medium text-gray-600">Producto padre:</p>
                                <p className="text-sm text-gray-900 font-medium">{parentProduct.commercial_name || parentProduct.name}</p>
                                <p className="text-xs text-gray-500 mt-1">SKU: {parentProduct.sku}</p>
                              </div>
                            )}
                          </div>
                        </div>
                        {parentProduct && (
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/products/${parentProduct.id}/edit`)}
                            className="inline-flex items-center px-3 py-2 text-sm font-medium text-amber-700 bg-amber-100 hover:bg-amber-200 rounded-md transition-colors"
                          >
                            <LinkIcon className="h-4 w-4 mr-1" />
                            Ir al Padre
                          </button>
                        )}
                      </div>
                    </div>
                  )
                }
                
                // Si ya tiene variantes (es padre), mostrar lista
                if (hasVariants) {
                  return (
                    <div className="space-y-4">
                      <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-green-900">
                              Producto con Variantes
                            </h4>
                            <p className="text-xs text-green-700">
                              {variants.length} variante{variants.length === 1 ? '' : 's'} asociada{variants.length === 1 ? '' : 's'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectorMode('select-for-association')
                              setShowProductSelectorModal(true)
                            }}
                            className="inline-flex items-center px-3 py-1 text-xs font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-md transition-colors"
                          >
                            <LinkIcon className="h-4 w-4 mr-1" />
                            Asociar más variantes
                          </button>
                        </div>
                      </div>

                      {/* Variants List */}
                      {variants.length > 0 && (
                        <div className="border rounded-md">
                          <div className="px-3 py-2 bg-gray-50 border-b">
                            <h5 className="text-sm font-medium text-gray-900">Variantes asociadas</h5>
                          </div>
                          <div className="divide-y divide-gray-200">
                            {variants.map((variant) => (
                              <div key={variant.id} className="p-3 hover:bg-gray-50">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <h6 className="text-sm font-medium text-gray-900">
                                      {variant.commercial_name || variant.name}
                                    </h6>
                                    <p className="text-xs text-gray-500 font-mono">
                                      {variant.technical_name || variant.name}
                                    </p>
                                    <div className="flex items-center space-x-3 mt-1">
                                      <span className="text-xs text-gray-500">SKU: {variant.sku}</span>
                                      {variant.variant_attributes && Object.keys(variant.variant_attributes).length > 0 && (
                                        <div className="flex space-x-2">
                                          {Object.entries(variant.variant_attributes).map(([key, value]) => (
                                            value && (
                                              <span key={key} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                                {key}: {typeof value === 'object' ? JSON.stringify(value) : value}
                                              </span>
                                            )
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="text-right mr-3">
                                      <p className="text-sm font-medium text-gray-900">
                                        ${(variant.price_cents / 100).toLocaleString('es-CO')}
                                      </p>
                                      {variant.stock_quantity !== null && (
                                        <p className="text-xs text-gray-500">Stock: {variant.stock_quantity}</p>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => navigate(`/admin/products/${variant.id}/edit`)}
                                      className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-md transition-colors"
                                      title="Editar variante"
                                    >
                                      <PencilIcon className="h-3 w-3 mr-1" />
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDisassociateVariant(variant.id)}
                                      className="text-red-600 hover:text-red-800 transition-colors p-1"
                                      title="Desasociar variante"
                                    >
                                      <XMarkIcon className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                }

                
                // Si no tiene variantes y no es variante, puede asociar
                return (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-900">
                          Producto sin variantes
                        </p>
                        <p className="text-xs text-blue-700 mt-1">
                          Puedes asociar productos existentes como variantes de este producto.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectorMode('select-for-association')
                          setShowProductSelectorModal(true)
                        }}
                        className="inline-flex items-center px-3 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                      >
                        <LinkIcon className="h-4 w-4 mr-1" />
                        Asociar variantes
                      </button>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Inventory */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Inventario
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="track_inventory"
                    checked={formData.track_inventory}
                    onChange={(e) => handleInputChange('track_inventory', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="track_inventory" className="ml-2 text-sm text-gray-700">
                    Realizar seguimiento de inventario
                  </label>
                </div>

                {formData.track_inventory && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cantidad en Stock
                    </label>
                    <input
                      type="number"
                      value={formData.stock_quantity || ''}
                      onChange={(e) => handleInputChange('stock_quantity', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      placeholder="0"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Product Status */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Estado del Producto
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => handleInputChange('is_active', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
                    Producto activo
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_featured"
                    checked={formData.is_featured}
                    onChange={(e) => handleInputChange('is_featured', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_featured" className="ml-2 text-sm text-gray-700">
                    Producto destacado
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_new"
                    checked={formData.is_new}
                    onChange={(e) => handleInputChange('is_new', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_new" className="ml-2 text-sm text-gray-700">
                    Producto nuevo
                  </label>
                </div>
              </div>
            </div>

            {/* Product Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Información del Producto
              </h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Categoría:</span>
                  <span className="ml-2 text-gray-600">{formData.category || 'Sin categoría'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Marca:</span>
                  <span className="ml-2 text-gray-600">{formData.brand || 'Sin marca'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">ID:</span>
                  <span className="ml-2 text-gray-600 font-mono text-xs">{product.id}</span>
                </div>
              </div>
            </div>

            {/* Product Media */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Contenido Multimedia
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <PhotoIcon className="h-4 w-4" />
                  <span>Imágenes</span>
                  <VideoCameraIcon className="h-4 w-4 ml-2" />
                  <span>Videos</span>
                </div>
              </div>
              
              {/* Media Uploader */}
              <div className="mb-4">
                <MediaUploader
                  allowVideos={true}
                  maxFiles={15}
                  maxSize={10 * 1024 * 1024} // 10MB for images
                  maxVideoSize={50 * 1024 * 1024} // 50MB for videos
                  onFilesChange={handleMediaFilesChange}
                  existingFiles={mediaFiles}
                  className="mb-4"
                />
              </div>

              {/* Shared Images Selector */}
              <div className="mt-4">
                <SharedImageSelector
                  productId={product.id}
                  currentImages={product?.product_images?.map(img => ({ id: img.id, url: img.url })) || []}
                  onImageAdded={handleSharedImageAdded}
                  onImageRemoved={handleSharedImageRemoved}
                />
              </div>

              {/* Existing Images */}
              {product?.product_images && product.product_images.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Imágenes existentes ({product.product_images.length})
                  </h4>
                  <AdminImageGrid
                    images={product.product_images}
                    onImageDeleted={handleImageDeleted}
                    onImageDisassociated={handleImageDisassociated}
                    sharedImageUrls={sharedImageUrls}
                    sharedImageSources={sharedImageSources}
                    className="mb-2"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    🗑️ Pasa el cursor sobre las imágenes: <strong>eliminar permanentemente</strong> las originales o <strong>desasociar</strong> las compartidas (🔗). Las nuevas imágenes se agregarán.
                  </p>
                </div>
              )}

              {/* Existing Videos */}
              {productVideos && productVideos.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Videos existentes ({productVideos.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {productVideos.map((video) => (
                      <div key={video.id} className="relative bg-gray-100 rounded-lg overflow-hidden aspect-video group">
                        <video
                          src={video.url}
                          poster={video.thumbnail_url || video.poster_url || undefined}
                          className="w-full h-full object-cover"
                          controls={false}
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-25">
                          <PlayIcon className="w-6 h-6 text-white" />
                        </div>
                        
                        {/* Duration indicator */}
                        <div className="absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 py-0.5 rounded">
                          {video.duration_seconds ? Math.floor(video.duration_seconds / 60) + ':' + String(Math.floor(video.duration_seconds % 60)).padStart(2, '0') : '--:--'}
                          {video.trim_start_seconds !== null && video.trim_end_seconds !== null && (
                            <span className="ml-1 text-yellow-300">⏱️</span>
                          )}
                          {video.crop_x !== null && video.crop_y !== null && video.crop_width !== null && video.crop_height !== null && (
                            <span className="ml-1 text-blue-300">🎞️</span>
                          )}
                        </div>
                        
                        {/* Video type indicator */}
                        <div className="absolute top-1 left-1 bg-blue-600 text-white text-xs px-1 py-0.5 rounded">
                          🎥
                        </div>

                        {/* Delete button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleVideoDeleted(video.id)
                          }}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                          title="Eliminar video"
                        >
                          <XMarkIcon className="h-3 w-3" />
                        </button>

                        {/* Video info on hover */}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-white text-xs truncate">
                            {video.alt_text || `Video ${video.video_type || 'showcase'}`}
                          </p>
                          {video.trim_start_seconds !== null && video.trim_end_seconds !== null && (
                            <p className="text-yellow-300 text-xs">
                              ⏱️ Tiempo: {video.trim_start_seconds?.toFixed(1)}s - {video.trim_end_seconds?.toFixed(1)}s
                            </p>
                          )}
                          {video.crop_x !== null && video.crop_y !== null && video.crop_width !== null && video.crop_height !== null && (
                            <p className="text-blue-300 text-xs">
                              🎞️ Dimensiones: {video.crop_width}×{video.crop_height}px desde ({video.crop_x},{video.crop_y})
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    🎥 Videos actuales del producto. Pasa el cursor sobre un video para <strong>eliminarlo (🗑️)</strong>. Indicadores: ⏱️ recorte temporal, 🎞️ recorte dimensional.
                  </p>
                </div>
              )}

              {/* Combined Media Gallery Preview */}
              {((product?.product_images && product.product_images.length > 0) || (productVideos && productVideos.length > 0)) && (
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Vista previa de galería completa
                  </h4>
                  <div className="max-w-sm">
                    <ProductMediaGallery
                      images={product?.product_images || []}
                      videos={productVideos}
                      productName={product?.commercial_name || product?.name || 'Producto'}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Esta es la vista que verán los clientes en la página del producto.
                  </p>
                </div>
              )}
              
              {/* Upload Status */}
              {uploading && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                    <span className="text-sm text-blue-800">Subiendo contenido multimedia...</span>
                  </div>
                </div>
              )}
              
              {/* Info */}
              <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
                <p className="text-xs text-gray-600">
                  💡 <strong>Archivos soportados:</strong><br/>
                  • <strong>Imágenes:</strong> PNG, JPG, WebP hasta 10MB<br/>
                  • <strong>Videos:</strong> MP4, WebM, MOV hasta 50MB<br/>
                  • Los archivos se procesarán automáticamente al guardar el producto
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex flex-col space-y-3">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Guardando...' : uploading ? 'Subiendo imágenes...' : 'Guardar Cambios'}
                </button>
                
                <Link
                  to="/admin/products"
                  className="w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-md font-medium transition-colors"
                >
                  ← Volver a Productos
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Modals */}
      {product && (
        <>
          <CreateVariantModal
            isOpen={showCreateVariantModal}
            onClose={() => setShowCreateVariantModal(false)}
            parentProduct={product}
            onVariantCreated={handleVariantCreated}
          />

          <ProductSelectorModal
            isOpen={showProductSelectorModal}
            onClose={() => setShowProductSelectorModal(false)}
            currentProductId={product.id}
            onProductSelected={handleProductSelected}
            mode={selectorMode}
            title={
              selectorMode === 'select-parent'
                ? 'Seleccionar Producto Padre'
                : 'Asociar con Producto Existente'
            }
          />
        </>
      )}
    </div>
  )
}

export default ProductEdit