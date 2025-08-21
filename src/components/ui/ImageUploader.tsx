import React, { useState, useRef, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import {
  PhotoIcon,
  VideoCameraIcon,
  XMarkIcon,
  CloudArrowUpIcon,
  ExclamationTriangleIcon,
  PlayIcon,
  ScissorsIcon
} from '@heroicons/react/24/outline'
import { VideoTrimmer, type VideoTrimSettings } from './VideoTrimmer'

export interface MediaFile {
  file: File
  preview: string
  id: string
  name: string
  size: number
  type: string
  mediaType: 'image' | 'video'
  isUploading?: boolean
  uploadProgress?: number
  error?: string
  duration?: number // Para videos
  thumbnail?: string // Thumbnail generado para videos
  // Video trimming
  trimStart?: number // Start time in seconds
  trimEnd?: number // End time in seconds  
  originalDuration?: number // Original duration before trimming
  // Video cropping
  cropX?: number // X position for cropping
  cropY?: number // Y position for cropping
  cropWidth?: number // Width of cropped area
  cropHeight?: number // Height of cropped area
  originalWidth?: number // Original video width
  originalHeight?: number // Original video height
}

// Backward compatibility
export type ImageFile = MediaFile

export interface MediaUploaderProps {
  maxFiles?: number
  maxSize?: number // in bytes
  acceptedTypes?: string[]
  onFilesChange: (files: MediaFile[]) => void
  disabled?: boolean
  existingFiles?: MediaFile[]
  showPreview?: boolean
  className?: string
  allowVideos?: boolean
  maxVideoSize?: number // in bytes, separate limit for videos
  videoThumbnailQuality?: number // 0-1, quality for video thumbnails
}

// Backward compatibility
export type ImageUploaderProps = MediaUploaderProps

const MediaUploader: React.FC<MediaUploaderProps> = ({
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  onFilesChange,
  disabled = false,
  existingFiles = [],
  showPreview = true,
  className = '',
  allowVideos = false,
  maxVideoSize = 50 * 1024 * 1024, // 50MB for videos
  videoThumbnailQuality = 0.7
}) => {
  const [isDragOver, setIsDragOver] = useState(false)
  const [files, setFiles] = useState<MediaFile[]>(existingFiles)
  const [editingVideo, setEditingVideo] = useState<MediaFile | null>(null)
  const [showVideoTrimmer, setShowVideoTrimmer] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  // Update files when existingFiles changes
  React.useEffect(() => {
    setFiles(existingFiles)
  }, [existingFiles])

  // Get all accepted types including videos if enabled
  const getAllAcceptedTypes = () => {
    let types = [...acceptedTypes]
    if (allowVideos) {
      types.push('video/mp4', 'video/webm', 'video/mov', 'video/avi')
    }
    return types
  }

  // Generate video thumbnail
  const generateVideoThumbnail = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      video.addEventListener('loadedmetadata', () => {
        // Set canvas size to video dimensions
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        
        // Seek to 1 second or 10% of video duration
        video.currentTime = Math.min(1, video.duration * 0.1)
      })
      
      video.addEventListener('seeked', () => {
        if (ctx) {
          // Draw video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          
          // Convert to blob and create URL
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(URL.createObjectURL(blob))
            } else {
              reject(new Error('Failed to generate thumbnail'))
            }
          }, 'image/jpeg', videoThumbnailQuality)
        } else {
          reject(new Error('Canvas context not available'))
        }
      })
      
      video.addEventListener('error', () => {
        reject(new Error('Failed to load video'))
      })
      
      // Load video
      video.src = URL.createObjectURL(file)
      video.load()
    })
  }

  // Get video duration
  const getVideoDuration = (file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      
      video.addEventListener('loadedmetadata', () => {
        resolve(video.duration)
      })
      
      video.addEventListener('error', () => {
        reject(new Error('Failed to load video metadata'))
      })
      
      video.src = URL.createObjectURL(file)
      video.load()
    })
  }

  const handleFilesAdded = useCallback(async (newFiles: File[]) => {
    const processedFiles: MediaFile[] = []
    const allAcceptedTypes = getAllAcceptedTypes()

    for (const file of newFiles) {
      // Validate file type
      if (!allAcceptedTypes.includes(file.type)) {
        toast.error(`Tipo de archivo no válido: ${file.name}`)
        continue
      }

      // Determine if it's a video or image
      const isVideo = file.type.startsWith('video/')
      const isImage = file.type.startsWith('image/')

      // Validate file size based on type
      const sizeLimit = isVideo ? maxVideoSize : maxSize
      if (file.size > sizeLimit) {
        toast.error(`Archivo muy grande: ${file.name}. Máximo ${sizeLimit / 1024 / 1024}MB`)
        continue
      }

      // Check if we haven't exceeded max files
      if (files.length + processedFiles.length >= maxFiles) {
        toast.error(`Máximo ${maxFiles} archivos permitidos`)
        break
      }

      // Create preview URL
      const preview = URL.createObjectURL(file)
      
      const mediaFile: MediaFile = {
        file,
        preview,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        mediaType: isVideo ? 'video' : 'image'
      }

      // For videos, generate thumbnail and get duration
      if (isVideo) {
        try {
          const [thumbnail, duration] = await Promise.all([
            generateVideoThumbnail(file),
            getVideoDuration(file)
          ])
          mediaFile.thumbnail = thumbnail
          mediaFile.duration = duration
        } catch (error) {
          console.warn('Failed to process video metadata:', error)
          // Continue without thumbnail - video will still work
        }
      }

      processedFiles.push(mediaFile)
    }

    if (processedFiles.length > 0) {
      const updatedFiles = [...files, ...processedFiles]
      setFiles(updatedFiles)
      onFilesChange(updatedFiles)
    }
  }, [files, maxFiles, maxSize, maxVideoSize, getAllAcceptedTypes, onFilesChange, generateVideoThumbnail, getVideoDuration])

  // Handle video editing
  const handleEditVideo = useCallback((mediaFile: MediaFile) => {
    setEditingVideo(mediaFile)
    setShowVideoTrimmer(true)
  }, [])

  const handleVideoTrimChange = useCallback((settings: VideoTrimSettings) => {
    if (!editingVideo) return
    
    const updatedFile = {
      ...editingVideo,
      trimStart: settings.startTime,
      trimEnd: settings.endTime,
      originalDuration: settings.duration,
      duration: settings.endTime - settings.startTime
    }
    
    setEditingVideo(updatedFile)
  }, [editingVideo])

  const handleConfirmVideoTrim = useCallback((settings: VideoTrimSettings) => {
    if (!editingVideo) return

    const updatedFile = {
      ...editingVideo,
      trimStart: settings.startTime,
      trimEnd: settings.endTime,
      originalDuration: editingVideo.duration || settings.duration,
      duration: settings.endTime - settings.startTime,
      // Crop information
      cropX: settings.cropX,
      cropY: settings.cropY,
      cropWidth: settings.cropWidth,
      cropHeight: settings.cropHeight,
      originalWidth: settings.originalWidth,
      originalHeight: settings.originalHeight
    }

    const updatedFiles = files.map(f => 
      f.id === editingVideo.id ? updatedFile : f
    )
    
    setFiles(updatedFiles)
    onFilesChange(updatedFiles)
    setShowVideoTrimmer(false)
    setEditingVideo(null)
    
    const hasTimeTrim = settings.startTime > 0 || settings.endTime < (settings.originalWidth ? settings.duration : editingVideo.duration || 0)
    const hasCrop = settings.cropWidth && settings.originalWidth && (settings.cropWidth < settings.originalWidth || settings.cropHeight! < settings.originalHeight!)
    
    if (hasTimeTrim && hasCrop) {
      toast.success('Video recortado en tiempo y dimensiones')
    } else if (hasTimeTrim) {
      toast.success('Video recortado en tiempo')
    } else if (hasCrop) {
      toast.success('Video recortado en dimensiones')
    } else {
      toast.success('Configuración de video aplicada')
    }
  }, [editingVideo, files, onFilesChange])

  const handleCancelVideoTrim = useCallback(() => {
    setShowVideoTrimmer(false)
    setEditingVideo(null)
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    handleFilesAdded(files)
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [handleFilesAdded])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    
    if (disabled) return

    const files = Array.from(e.dataTransfer.files)
    handleFilesAdded(files)
  }, [disabled, handleFilesAdded])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) {
      setIsDragOver(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const removeFile = useCallback((id: string) => {
    const updatedFiles = files.filter(file => {
      if (file.id === id) {
        // Cleanup preview URLs to prevent memory leaks
        URL.revokeObjectURL(file.preview)
        if (file.thumbnail) {
          URL.revokeObjectURL(file.thumbnail)
        }
        return false
      }
      return true
    })
    setFiles(updatedFiles)
    onFilesChange(updatedFiles)
  }, [files, onFilesChange])

  const openFileDialog = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Drop Zone */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 transition-colors cursor-pointer
          ${isDragOver 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={openFileDialog}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={getAllAcceptedTypes().join(',')}
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled}
        />

        <div className="text-center">
          {isDragOver ? (
            <CloudArrowUpIcon className="mx-auto h-12 w-12 text-blue-400" />
          ) : allowVideos ? (
            <div className="flex justify-center space-x-2">
              <PhotoIcon className="h-12 w-12 text-gray-400" />
              <VideoCameraIcon className="h-12 w-12 text-gray-400" />
            </div>
          ) : (
            <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
          )}
          
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-900">
              {isDragOver 
                ? `Soltar ${allowVideos ? 'archivos' : 'imágenes'} aquí` 
                : `Agregar ${allowVideos ? 'imágenes y videos' : 'imágenes'}`
              }
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Arrastra y suelta o haz clic para seleccionar
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {allowVideos 
                ? `Imágenes: PNG, JPG, WebP hasta ${maxSize / 1024 / 1024}MB • Videos: MP4, WebM hasta ${maxVideoSize / 1024 / 1024}MB`
                : `PNG, JPG, WebP hasta ${maxSize / 1024 / 1024}MB`
              } • Máximo {maxFiles} archivos
            </p>
          </div>
        </div>

        {/* File count indicator */}
        {files.length > 0 && (
          <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
            {files.length}/{maxFiles}
          </div>
        )}
      </div>

      {/* Preview Grid */}
      {showPreview && files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {files.map((file, index) => (
            <div key={file.id} className="relative group">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                {/* Media content */}
                {file.mediaType === 'video' ? (
                  <div className="relative w-full h-full">
                    {/* Video thumbnail or poster */}
                    {file.thumbnail ? (
                      <img
                        src={file.thumbnail}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={file.preview}
                        className="w-full h-full object-cover"
                        muted
                        poster=""
                      />
                    )}
                    
                    {/* Video play indicator */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-black bg-opacity-50 rounded-full p-2">
                        <PlayIcon className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    
                    {/* Duration indicator */}
                    {file.duration && (
                      <div className="absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 py-0.5 rounded">
                        {Math.floor(file.duration / 60)}:{String(Math.floor(file.duration % 60)).padStart(2, '0')}
                        {(file.trimStart !== undefined && file.trimEnd !== undefined) && (
                          <span className="ml-1 text-yellow-300">⏱️</span>
                        )}
                        {(file.cropWidth !== undefined && file.originalWidth !== undefined && 
                          (file.cropWidth < file.originalWidth || file.cropHeight! < file.originalHeight!)) && (
                          <span className="ml-1 text-blue-300">🎞️</span>
                        )}
                      </div>
                    )}

                    {/* Edit/Trim button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleEditVideo(file)
                      }}
                      className="absolute top-1 left-1 bg-blue-600 bg-opacity-75 hover:bg-opacity-100 text-white p-1 rounded transition-opacity opacity-0 group-hover:opacity-100"
                      title="Recortar video"
                    >
                      <ScissorsIcon className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <img
                    src={file.preview}
                    alt={file.name}
                    className="w-full h-full object-cover"
                  />
                )}
                
                {/* Upload Progress */}
                {file.isUploading && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="text-white text-center">
                      <div className="text-xs font-medium mb-1">Subiendo...</div>
                      <div className="w-16 bg-gray-200 rounded-full h-1">
                        <div 
                          className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                          style={{ width: `${file.uploadProgress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Error State */}
                {file.error && (
                  <div className="absolute inset-0 bg-red-500 bg-opacity-75 flex items-center justify-center">
                    <div className="text-white text-center">
                      <ExclamationTriangleIcon className="h-6 w-6 mx-auto mb-1" />
                      <div className="text-xs">Error</div>
                    </div>
                  </div>
                )}

                {/* Media type indicator */}
                <div className="absolute top-1 left-1 bg-black bg-opacity-75 text-white text-xs px-1 py-0.5 rounded">
                  {file.mediaType === 'video' ? (
                    <VideoCameraIcon className="h-3 w-3" />
                  ) : (
                    <PhotoIcon className="h-3 w-3" />
                  )}
                </div>

                {/* Remove Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    removeFile(file.id)
                  }}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                  disabled={disabled || file.isUploading}
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>

                {/* Primary indicator */}
                {index === 0 && files.length > 1 && (
                  <div className="absolute bottom-1 left-1 bg-green-500 text-white text-xs px-2 py-0.5 rounded">
                    Principal
                  </div>
                )}
              </div>

              {/* File Info */}
              <div className="mt-1 text-center">
                <p className="text-xs font-medium text-gray-900 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-gray-500">
                  {(file.size / 1024 / 1024).toFixed(1)} MB
                  {file.mediaType === 'video' && file.duration && (
                    <span> • {Math.floor(file.duration)}s</span>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Instructions */}
      {files.length === 0 && (
        <div className="text-center text-sm text-gray-500 space-y-1">
          <p>📸 <strong>Consejos para mejor contenido:</strong></p>
          <ul className="text-xs space-y-0.5">
            <li>• Usa fondo blanco o neutro</li>
            <li>• Buena iluminación natural</li>
            <li>• Múltiples ángulos del producto</li>
            {allowVideos && (
              <>
                <li>• Videos cortos (30-60 segundos)</li>
                <li>• Muestra el producto en uso</li>
              </>
            )}
            <li>• Primer archivo será el principal</li>
          </ul>
        </div>
      )}

      {/* Video Trimmer Modal */}
      {showVideoTrimmer && editingVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <VideoTrimmer
              videoFile={editingVideo.file}
              onTrimChange={handleVideoTrimChange}
              onCancel={handleCancelVideoTrim}
              onConfirm={handleConfirmVideoTrim}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// Export both names for backward compatibility
export default MediaUploader
export { MediaUploader }
export const ImageUploader = MediaUploader