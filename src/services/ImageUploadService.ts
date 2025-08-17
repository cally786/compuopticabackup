import { supabase, BaseService } from './supabase'
import type { ServiceResponse } from './supabase'
import type { ProductImageInsert } from '../types/database-products'

export interface ImageUploadOptions {
  quality?: number
  maxWidth?: number
  maxHeight?: number
  format?: 'webp' | 'jpeg' | 'png'
  folder?: string
}

export interface UploadedImageData {
  id: string
  url: string
  publicUrl: string
  fileName: string
  fileSize: number
  mimeType: string
  width?: number
  height?: number
}


/**
 * ImageUploadService - Handles image uploads to Supabase Storage
 * Features: compression, format conversion, thumbnail generation
 */
export class ImageUploadService extends BaseService {
  private readonly BUCKET_NAME = 'product-images'
  private readonly MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
  
  constructor() {
    super(supabase)
  }

  /**
   * Upload a single image file to Supabase Storage
   */
  async uploadImage(
    file: File, 
    options: ImageUploadOptions = {}
  ): Promise<ServiceResponse<UploadedImageData>> {
    try {
      // Validate file
      const validation = this.validateFile(file)
      if (!validation.isValid) {
        return {
          data: null,
          error: {
            message: validation.error!,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // Compress and optimize image
      const optimizedFile = await this.optimizeImage(file, options)
      
      // Generate unique filename
      const fileName = this.generateFileName(file.name, options.folder)
      
      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await this.client.storage
        .from(this.BUCKET_NAME)
        .upload(fileName, optimizedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: optimizedFile.type
        })

      if (uploadError) {
        return {
          data: null,
          error: {
            message: `Upload failed: ${uploadError.message}`,
            code: uploadError.name,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // Get public URL
      const { data: urlData } = this.client.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(fileName)

      // Get image dimensions
      const dimensions = await this.getImageDimensions(optimizedFile)

      const result: UploadedImageData = {
        id: uploadData.id || fileName,
        url: urlData.publicUrl,
        publicUrl: urlData.publicUrl,
        fileName,
        fileSize: optimizedFile.size,
        mimeType: optimizedFile.type,
        width: dimensions.width,
        height: dimensions.height
      }

      return {
        data: result,
        error: null,
        success: true
      }
    } catch (error) {
      console.error('Image upload error:', error)
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Unknown upload error',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Upload multiple images and associate with product
   */
  async uploadProductImages(
    productId: string,
    files: File[],
    options: ImageUploadOptions & { 
      altTexts?: string[]
      colorGroup?: string
      familyId?: string
      sharingStrategy?: 'none' | 'by_color' | 'by_design' | 'by_attributes' | 'family_wide'
      isCatalogImage?: boolean
    } = {}
  ): Promise<ServiceResponse<ProductImageInsert[]>> {
    try {
      const uploadPromises = files.map(async (file, index) => {
        const uploadResult = await this.uploadImage(file, {
          ...options,
          folder: `products/${productId}`
        })

        if (!uploadResult.success || !uploadResult.data) {
          throw new Error(`Failed to upload ${file.name}: ${uploadResult.error?.message}`)
        }

        // Determine appropriate image_scope based on constraint requirements
        let imageScope: string
        let familyId: string | null = null
        let productIdForRecord: string | null = productId

        if (options.familyId) {
          // If familyId is provided, we need to set scope appropriately
          if (options.sharingStrategy === 'by_color' || options.colorGroup) {
            imageScope = 'color_group'
            familyId = options.familyId
          } else {
            imageScope = 'family'
            familyId = options.familyId
            productIdForRecord = null // family scope requires product_id to be null
          }
        } else {
          // No familyId provided - use product scope
          imageScope = 'product'
          familyId = null
        }

        // Create product_images record
        const imageRecord: ProductImageInsert = {
          product_id: productIdForRecord,
          url: uploadResult.data.publicUrl,
          alt_text: options.altTexts?.[index] || `Imagen ${index + 1}`,
          title: file.name.split('.')[0],
          image_type: 'gallery', // Default DB value matches
          display_order: index + 1,
          width: uploadResult.data.width,
          height: uploadResult.data.height,
          file_size_bytes: uploadResult.data.fileSize,
          mime_type: uploadResult.data.mimeType, // ✅ Correct field
          format: uploadResult.data.mimeType.split('/')[1].toUpperCase(), // Format description
          storage_path: uploadResult.data.fileName,
          is_active: true,
          is_primary: index === 0, // First image is primary
          family_id: familyId,
          image_scope: imageScope,
          color_group: options.colorGroup || null,
          sharing_strategy: options.sharingStrategy || 'none',
          // 🔐 CONSTRAINT: Only first image of first upload should be catalog
          // Will be verified later to avoid constraint violations
          is_catalog_image: index === 0, // Only first image in this batch could be catalog
          catalog_priority: index === 0 ? 1 : 0,
          applies_to_attributes: {}
        }

        return imageRecord
      })

      const imageRecords = await Promise.all(uploadPromises)

      // Handle catalog image constraint intelligently
      if (imageRecords.some(record => record.is_catalog_image)) {
        // Check if product already has a catalog image
        const { data: existingCatalogImage } = await this.client
          .from('product_images')
          .select('id')
          .eq('product_id', productId)
          .eq('is_catalog_image', true)
          .single()

        if (existingCatalogImage) {
          // If catalog image exists, don't set new ones as catalog
          console.log('⚠️ Product already has catalog image, disabling catalog flag for new images')
          imageRecords.forEach(record => {
            record.is_catalog_image = false
            record.catalog_priority = 0
          })
        }
      }

      // Insert into database
      const { data: insertedImages, error: insertError } = await this.client
        .from('product_images')
        .insert(imageRecords)
        .select()

      if (insertError) {
        // Cleanup uploaded files if database insert fails
        await this.cleanupFailedUpload(imageRecords.map(img => img.url))
        
        return {
          data: null,
          error: {
            message: `Database insert failed: ${insertError.message}`,
            code: insertError.code,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // 🔗 AUTO-SHARE: If product has variants or is a variant, share images automatically
      if (insertedImages && insertedImages.length > 0) {
        await this.autoShareWithVariants(productId, insertedImages)
      }

      return {
        data: imageRecords,
        error: null,
        success: true
      }
    } catch (error) {
      console.error('Batch upload error:', error)
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Batch upload failed',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Copy images from one product to another
   */
  async copyProductImages(
    sourceProductId: string,
    targetProductId: string
  ): Promise<ServiceResponse<ProductImageInsert[]>> {
    try {
      // Get source images (no need to filter by is_active - hard delete removes them)
      const { data: sourceImages, error: fetchError } = await this.client
        .from('product_images')
        .select('*')
        .eq('product_id', sourceProductId)
        .order('display_order')

      if (fetchError) {
        return {
          data: null,
          error: {
            message: `Failed to fetch source images: ${fetchError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      if (!sourceImages || sourceImages.length === 0) {
        return {
          data: [],
          error: null,
          success: true
        }
      }

      // Create copies for target product
      const copiedImages: ProductImageInsert[] = sourceImages.map(img => ({
        product_id: targetProductId,
        url: img.url, // Same URL - sharing the image
        webp_url: img.webp_url,
        avif_url: img.avif_url,
        thumbnail_url: img.thumbnail_url,
        alt_text: img.alt_text,
        title: img.title,
        caption: img.caption,
        image_type: img.image_type,
        display_order: img.display_order,
        width: img.width,
        height: img.height,
        file_size_bytes: img.file_size_bytes,
        mime_type: img.mime_type,
        format: img.format,
        storage_path: img.storage_path,
        is_active: true,
        is_primary: img.is_primary,
        family_id: img.family_id,
        image_scope: img.image_scope,
        color_group: img.color_group,
        design_group: img.design_group,
        applies_to_attributes: img.applies_to_attributes,
        sharing_strategy: 'by_color', // Mark as shared by color
        // 🔐 CONSTRAINT: Only first copied image can be catalog image (unique constraint per family_id)
        is_catalog_image: img.is_catalog_image && sourceImages.indexOf(img) === 0,
        catalog_priority: (img.is_catalog_image && sourceImages.indexOf(img) === 0) ? 1 : 0
      }))

      // Insert copies
      const { data: insertedImages, error: insertError } = await this.client
        .from('product_images')
        .insert(copiedImages)
        .select()

      if (insertError) {
        return {
          data: null,
          error: {
            message: `Failed to copy images: ${insertError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      return {
        data: copiedImages,
        error: null,
        success: true
      }
    } catch (error) {
      console.error('Copy images error:', error)
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Copy images failed',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Delete image from storage and database (HARD DELETE - REAL ELIMINATION)
   */
  async deleteImage(imageId: string): Promise<ServiceResponse<boolean>> {
    try {
      // Get image record first
      const { data: imageRecord, error: fetchError } = await this.client
        .from('product_images')
        .select('url, storage_path')
        .eq('id', imageId)
        .single()

      if (fetchError) {
        return {
          data: false,
          error: {
            message: `Image not found: ${fetchError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // Extract file path from URL or use storage_path
      const filePath = imageRecord.storage_path || this.extractFilePathFromUrl(imageRecord.url)
      
      // 🗑️ HARD DELETE: Remove from database first
      const { error: dbError } = await this.client
        .from('product_images')
        .delete()
        .eq('id', imageId)

      if (dbError) {
        return {
          data: false,
          error: {
            message: `Database deletion failed: ${dbError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // 🗑️ HARD DELETE: Remove from storage
      const { error: storageError } = await this.client.storage
        .from(this.BUCKET_NAME)
        .remove([filePath])

      // Storage error is not critical if DB deletion succeeded
      if (storageError) {
        console.warn('Storage deletion failed, but DB record removed:', storageError)
      }

      return {
        data: true,
        error: null,
        success: true
      }
    } catch (error) {
      console.error('Delete image error:', error)
      return {
        data: false,
        error: {
          message: error instanceof Error ? error.message : 'Delete failed',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  // ==================== PRIVATE METHODS ====================

  private validateFile(file: File): { isValid: boolean; error?: string } {
    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: `File too large. Maximum size is ${this.MAX_FILE_SIZE / 1024 / 1024}MB`
      }
    }

    // Check file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      return {
        isValid: false,
        error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed'
      }
    }

    return { isValid: true }
  }

  private async optimizeImage(file: File, options: ImageUploadOptions): Promise<File> {
    const {
      quality = 85,
      maxWidth = 1200,
      maxHeight = 1200,
      format = 'webp'
    } = options

    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      const img = new Image()

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width *= ratio
          height *= ratio
        }

        // Set canvas size
        canvas.width = width
        canvas.height = height

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height)
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const optimizedFile = new File(
                [blob], 
                file.name.replace(/\.[^/.]+$/, `.${format}`),
                { type: `image/${format}` }
              )
              resolve(optimizedFile)
            } else {
              resolve(file) // Fallback to original
            }
          },
          `image/${format}`,
          quality / 100
        )
      }

      img.src = URL.createObjectURL(file)
    })
  }

  private generateFileName(originalName: string, folder?: string): string {
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 8)
    const extension = originalName.split('.').pop()?.toLowerCase() || 'webp'
    const baseName = originalName.split('.')[0].replace(/[^a-zA-Z0-9-]/g, '_')
    
    const fileName = `${baseName}_${timestamp}_${randomId}.${extension}`
    
    return folder ? `${folder}/${fileName}` : fileName
  }

  private async getImageDimensions(file: File): Promise<{ width?: number; height?: number }> {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight })
      }
      img.onerror = () => {
        resolve({}) // No dimensions if failed
      }
      img.src = URL.createObjectURL(file)
    })
  }

  private extractFilePathFromUrl(url: string): string {
    // Extract path after the bucket name
    const urlParts = url.split(`/${this.BUCKET_NAME}/`)
    return urlParts[1] || url.split('/').pop() || ''
  }

  private async cleanupFailedUpload(urls: string[]): Promise<void> {
    try {
      const filePaths = urls.map(url => this.extractFilePathFromUrl(url))
      await this.client.storage
        .from(this.BUCKET_NAME)
        .remove(filePaths)
    } catch (error) {
      console.warn('Cleanup failed:', error)
    }
  }

  /**
   * Auto-share uploaded images with all related variants (parent/siblings)
   */
  private async autoShareWithVariants(sourceProductId: string, uploadedImages: any[]) {
    try {
      console.log('🔗 Auto-sharing images with variants for product:', sourceProductId)
      
      // Get product info to understand variant relationships
      const { data: sourceProduct, error: productError } = await this.client
        .from('products')
        .select('id, variant_type, variant_parent_id')
        .eq('id', sourceProductId)
        .single()

      if (productError || !sourceProduct) {
        console.log('❌ Could not get source product info for auto-sharing')
        return
      }

      // Determine related products to share with
      let relatedProductIds: string[] = []

      if (sourceProduct.variant_type === 'parent') {
        // If source is parent, share with all its variants
        const { data: variants } = await this.client
          .from('products')
          .select('id')
          .eq('variant_parent_id', sourceProductId)
          .eq('variant_type', 'variant')

        relatedProductIds = variants?.map(v => v.id) || []
        console.log(`🔗 Sharing with ${relatedProductIds.length} child variants`)
      } 
      else if (sourceProduct.variant_type === 'variant' && sourceProduct.variant_parent_id) {
        // If source is variant, share with parent and sibling variants
        relatedProductIds.push(sourceProduct.variant_parent_id)
        
        const { data: siblings } = await this.client
          .from('products')
          .select('id')
          .eq('variant_parent_id', sourceProduct.variant_parent_id)
          .eq('variant_type', 'variant')
          .neq('id', sourceProductId)

        relatedProductIds.push(...(siblings?.map(s => s.id) || []))
        console.log(`🔗 Sharing with parent and ${siblings?.length || 0} sibling variants`)
      }

      if (relatedProductIds.length === 0) {
        console.log('ℹ️ No related products found for auto-sharing')
        return
      }

      // Create image records for each related product
      const sharedImageRecords = []
      
      for (const image of uploadedImages) {
        for (const targetProductId of relatedProductIds) {
          // Get max display order for target product
          const { data: maxOrderResult } = await this.client
            .from('product_images')
            .select('display_order')
            .eq('product_id', targetProductId)
            .order('display_order', { ascending: false })
            .limit(1)
            .single()

          const nextDisplayOrder = (maxOrderResult?.display_order || 0) + 1

          sharedImageRecords.push({
            product_id: targetProductId,
            url: image.url,
            alt_text: image.alt_text,
            title: image.title,
            image_type: image.image_type,
            display_order: nextDisplayOrder,
            width: image.width,
            height: image.height,
            file_size_bytes: image.file_size_bytes,
            mime_type: image.mime_type,
            format: image.format,
            storage_path: image.storage_path,
            is_active: true,
            is_primary: false, // Shared images are not primary by default
            is_catalog_image: false, // Shared images are not catalog by default
            catalog_priority: 0,
            family_id: image.family_id,
            image_scope: image.image_scope,
            color_group: image.color_group,
            sharing_strategy: 'by_family', // Mark as shared by family
            applies_to_attributes: image.applies_to_attributes || {}
          })
        }
      }

      if (sharedImageRecords.length > 0) {
        const { error: insertError } = await this.client
          .from('product_images')
          .insert(sharedImageRecords)

        if (insertError) {
          console.error('❌ Error auto-sharing images:', insertError)
        } else {
          console.log(`✅ Successfully auto-shared ${uploadedImages.length} images to ${relatedProductIds.length} related products`)
        }
      }
    } catch (error) {
      console.error('❌ Exception in auto-sharing:', error)
    }
  }
}

// Export singleton instance
export const imageUploadService = new ImageUploadService()