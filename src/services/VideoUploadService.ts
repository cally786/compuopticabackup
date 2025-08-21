import { supabase, BaseService } from './supabase'
import type { ServiceResponse } from './supabase'
import type { ProductVideoInsert } from '../types/database-products'

export interface VideoUploadOptions {
  quality?: number
  maxSize?: number
  folder?: string
  colorGroup?: string
  familyId?: string
  sharingStrategy?: 'unique' | 'shared_family' | 'shared_design' | 'shared_color'
  isCatalogVideo?: boolean
  // Video trimming options
  trimStart?: number // Start time in seconds
  trimEnd?: number // End time in seconds
  originalDuration?: number // Original duration before trimming
  // Video cropping options
  cropX?: number // X position for cropping
  cropY?: number // Y position for cropping
  cropWidth?: number // Width of cropped area
  cropHeight?: number // Height of cropped area
  originalVideoWidth?: number // Original video width
  originalVideoHeight?: number // Original video height
}

export interface UploadedVideoData {
  id: string
  url: string
  publicUrl: string
  fileName: string
  fileSize: number
  mimeType: string
  duration?: number
  width?: number
  height?: number
  thumbnailUrl?: string
  posterUrl?: string
}

/**
 * VideoUploadService - Handles video uploads to Supabase Storage
 * Features: validation, thumbnail generation, metadata extraction
 */
export class VideoUploadService extends BaseService {
  private readonly BUCKET_NAME = 'product-videos'
  private readonly THUMBNAIL_BUCKET = 'product-images' // Store thumbnails with images
  private readonly MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
  
  constructor() {
    super(supabase)
  }

  /**
   * Upload a single video file to Supabase Storage
   */
  async uploadVideo(
    file: File, 
    options: VideoUploadOptions = {}
  ): Promise<ServiceResponse<UploadedVideoData>> {
    try {
      // Validate file
      const validation = this.validateVideoFile(file)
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

      // Generate unique filename
      const fileName = this.generateFileName(file.name, options.folder)
      
      // Upload video to Supabase Storage
      const { data: uploadData, error: uploadError } = await this.client.storage
        .from(this.BUCKET_NAME)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        })

      if (uploadError) {
        return {
          data: null,
          error: {
            message: `Video upload failed: ${uploadError.message}`,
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

      // Extract video metadata
      const metadata = await this.extractVideoMetadata(file)
      
      // Generate thumbnail
      let thumbnailUrl: string | undefined
      try {
        const thumbnailBlob = await this.generateVideoThumbnail(file)
        if (thumbnailBlob) {
          const thumbnailResult = await this.uploadThumbnail(thumbnailBlob, fileName)
          if (thumbnailResult.success && thumbnailResult.data) {
            thumbnailUrl = thumbnailResult.data.url
          }
        }
      } catch (error) {
        console.warn('Failed to generate video thumbnail:', error)
        // Continue without thumbnail - video will still work
      }

      const result: UploadedVideoData = {
        id: uploadData.id || fileName,
        url: urlData.publicUrl,
        publicUrl: urlData.publicUrl,
        fileName,
        fileSize: file.size,
        mimeType: file.type,
        duration: metadata.duration,
        width: metadata.width,
        height: metadata.height,
        thumbnailUrl,
        posterUrl: thumbnailUrl // Use same as thumbnail for now
      }

      return {
        data: result,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: {
          message: `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Upload multiple videos for a product
   */
  async uploadProductVideos(
    productId: string,
    files: File[],
    options: VideoUploadOptions = {}
  ): Promise<ServiceResponse<string[]>> {
    try {
      if (files.length === 0) {
        return {
          data: [],
          error: null,
          success: true
        }
      }

      const uploadPromises = files.map((file, index) => 
        this.uploadSingleProductVideo(productId, file, {
          ...options,
          displayOrder: index
        })
      )

      const results = await Promise.allSettled(uploadPromises)
      
      const successfulUploads: string[] = []
      const errors: string[] = []

      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value.success && result.value.data) {
          successfulUploads.push(result.value.data)
        } else {
          const error = result.status === 'rejected' 
            ? result.reason?.message || 'Unknown error'
            : result.value.error?.message || 'Upload failed'
          errors.push(`File ${index + 1}: ${error}`)
        }
      })

      if (errors.length > 0 && successfulUploads.length === 0) {
        return {
          data: null,
          error: {
            message: `All uploads failed: ${errors.join('; ')}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      return {
        data: successfulUploads,
        error: errors.length > 0 ? {
          message: `Partial success. Errors: ${errors.join('; ')}`,
          timestamp: new Date().toISOString()
        } : null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: {
          message: `Batch upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Upload single video and create database record
   */
  async uploadSingleProductVideo(
    productId: string,
    file: File,
    options: VideoUploadOptions & { displayOrder?: number } = {}
  ): Promise<ServiceResponse<string>> {
    try {
      // Upload video file
      const uploadResult = await this.uploadVideo(file, {
        ...options,
        folder: `products/${productId}`
      })

      if (!uploadResult.success || !uploadResult.data) {
        return {
          data: null,
          error: uploadResult.error,
          success: false
        }
      }

      const videoData = uploadResult.data

      // Create database record
      const insertData: ProductVideoInsert = {
        product_id: productId,
        url: videoData.url,
        alt_text: `Video de ${file.name}`,
        display_order: options.displayOrder || 0,
        video_type: 'showcase',
        duration_seconds: videoData.duration ? Math.round(videoData.duration) : null,
        width: videoData.width || null,
        height: videoData.height || null,
        file_size_bytes: videoData.fileSize,
        format: this.getVideoFormat(file.name),
        thumbnail_url: videoData.thumbnailUrl || null,
        poster_url: videoData.posterUrl || null,
        storage_path: videoData.fileName,
        mime_type: videoData.mimeType,
        color_group: options.colorGroup || null,
        family_id: options.familyId || null,
        sharing_strategy: options.sharingStrategy || 'unique',
        is_catalog_video: options.isCatalogVideo || false,
        // Video trimming information
        trim_start_seconds: options.trimStart || null,
        trim_end_seconds: options.trimEnd || null,
        original_duration_seconds: options.originalDuration || (videoData.duration ? Math.round(videoData.duration) : null),
        // Video cropping information
        crop_x: options.cropX || null,
        crop_y: options.cropY || null,
        crop_width: options.cropWidth || null,
        crop_height: options.cropHeight || null,
        original_width: options.originalVideoWidth || videoData.width || null,
        original_height: options.originalVideoHeight || videoData.height || null
      }

      const { data: dbData, error: dbError } = await this.client
        .from('product_videos')
        .insert(insertData)
        .select('id')
        .single()

      if (dbError) {
        // Clean up uploaded file if database insert fails
        await this.client.storage
          .from(this.BUCKET_NAME)
          .remove([videoData.fileName])

        return {
          data: null,
          error: {
            message: `Database insert failed: ${dbError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      return {
        data: dbData.id,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: {
          message: `Single video upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Upload thumbnail to images bucket
   */
  private async uploadThumbnail(
    thumbnailBlob: Blob,
    originalFileName: string
  ): Promise<ServiceResponse<{ url: string }>> {
    try {
      const thumbnailFileName = this.generateThumbnailFileName(originalFileName)
      
      const { data: uploadData, error: uploadError } = await this.client.storage
        .from(this.THUMBNAIL_BUCKET)
        .upload(thumbnailFileName, thumbnailBlob, {
          cacheControl: '3600',
          upsert: false,
          contentType: 'image/jpeg'
        })

      if (uploadError) {
        return {
          data: null,
          error: {
            message: `Thumbnail upload failed: ${uploadError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      const { data: urlData } = this.client.storage
        .from(this.THUMBNAIL_BUCKET)
        .getPublicUrl(thumbnailFileName)

      return {
        data: { url: urlData.publicUrl },
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: {
          message: `Thumbnail processing error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Validate video file
   */
  private validateVideoFile(file: File): { isValid: boolean; error?: string } {
    // Check file type
    const allowedTypes = ['video/mp4', 'video/webm', 'video/mov', 'video/avi', 'video/quicktime']
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `Tipo de archivo no soportado: ${file.type}. Formatos permitidos: MP4, WebM, MOV, AVI`
      }
    }

    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: `Archivo muy grande: ${(file.size / 1024 / 1024).toFixed(1)}MB. Máximo permitido: ${this.MAX_FILE_SIZE / 1024 / 1024}MB`
      }
    }

    return { isValid: true }
  }

  /**
   * Extract video metadata
   */
  private extractVideoMetadata(file: File): Promise<{
    duration?: number
    width?: number
    height?: number
  }> {
    return new Promise((resolve) => {
      const video = document.createElement('video')
      
      video.addEventListener('loadedmetadata', () => {
        resolve({
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight
        })
      })
      
      video.addEventListener('error', () => {
        resolve({}) // Return empty metadata on error
      })
      
      video.src = URL.createObjectURL(file)
      video.load()
    })
  }

  /**
   * Generate video thumbnail
   */
  private generateVideoThumbnail(file: File, quality: number = 0.7): Promise<Blob | null> {
    return new Promise((resolve) => {
      const video = document.createElement('video')
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      video.addEventListener('loadedmetadata', () => {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        
        // Seek to 1 second or 10% of duration, whichever is smaller
        video.currentTime = Math.min(1, video.duration * 0.1)
      })
      
      video.addEventListener('seeked', () => {
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          
          canvas.toBlob((blob) => {
            resolve(blob)
          }, 'image/jpeg', quality)
        } else {
          resolve(null)
        }
      })
      
      video.addEventListener('error', () => {
        resolve(null)
      })
      
      video.src = URL.createObjectURL(file)
      video.load()
    })
  }

  /**
   * Generate unique filename for video
   */
  private generateFileName(originalName: string, folder?: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 8)
    const extension = originalName.split('.').pop() || 'mp4'
    const baseName = originalName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9-_]/g, '_')
    
    const fileName = `${baseName}_${timestamp}_${random}.${extension}`
    return folder ? `${folder}/${fileName}` : fileName
  }

  /**
   * Generate thumbnail filename
   */
  private generateThumbnailFileName(videoFileName: string): string {
    const baseName = videoFileName.replace(/\.[^/.]+$/, '')
    return `${baseName}_thumb.jpg`
  }

  /**
   * Get video format from filename
   */
  private getVideoFormat(fileName: string): string {
    const extension = fileName.split('.').pop()?.toLowerCase()
    return extension || 'mp4'
  }

  /**
   * Delete video and associated files
   */
  async deleteVideo(videoId: string): Promise<ServiceResponse<boolean>> {
    try {
      // Get video record first
      const { data: video, error: selectError } = await this.client
        .from('product_videos')
        .select('storage_path, thumbnail_url')
        .eq('id', videoId)
        .single()

      if (selectError || !video) {
        return {
          data: null,
          error: {
            message: 'Video not found',
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // Delete database record
      const { error: deleteError } = await this.client
        .from('product_videos')
        .delete()
        .eq('id', videoId)

      if (deleteError) {
        return {
          data: null,
          error: {
            message: `Failed to delete video record: ${deleteError.message}`,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // Delete video file from storage
      if (video.storage_path) {
        await this.client.storage
          .from(this.BUCKET_NAME)
          .remove([video.storage_path])
      }

      // Delete thumbnail if exists
      if (video.thumbnail_url) {
        const thumbnailPath = this.extractThumbnailPath(video.thumbnail_url)
        if (thumbnailPath) {
          await this.client.storage
            .from(this.THUMBNAIL_BUCKET)
            .remove([thumbnailPath])
        }
      }

      return {
        data: true,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: {
          message: `Video deletion failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  /**
   * Extract thumbnail path from URL
   */
  private extractThumbnailPath(url: string): string | null {
    try {
      const urlParts = url.split('/')
      return urlParts[urlParts.length - 1] || null
    } catch {
      return null
    }
  }
}

// Export singleton instance
export const videoUploadService = new VideoUploadService()