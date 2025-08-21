import React, { useState, useRef, useEffect } from 'react'
import { PlayIcon, PauseIcon, ScissorsIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'

export interface VideoTrimSettings {
  startTime: number
  endTime: number
  duration: number
  // Dimension cropping
  cropX?: number
  cropY?: number
  cropWidth?: number
  cropHeight?: number
  originalWidth?: number
  originalHeight?: number
}

interface VideoTrimmerProps {
  videoFile: File
  onTrimChange: (settings: VideoTrimSettings) => void
  onCancel: () => void
  onConfirm: (settings: VideoTrimSettings) => void
  className?: string
}

export const VideoTrimmer: React.FC<VideoTrimmerProps> = ({
  videoFile,
  onTrimChange,
  onCancel,
  onConfirm,
  className = ''
}) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(0)
  const [videoUrl, setVideoUrl] = useState<string>('')
  
  // Video dimensions and cropping
  const [videoWidth, setVideoWidth] = useState(0)
  const [videoHeight, setVideoHeight] = useState(0)
  const [cropX, setCropX] = useState(0)
  const [cropY, setCropY] = useState(0)
  const [cropWidth, setCropWidth] = useState(0)
  const [cropHeight, setCropHeight] = useState(0)
  const [showCropControls, setShowCropControls] = useState(false)

  // Initialize video
  useEffect(() => {
    if (videoFile) {
      const url = URL.createObjectURL(videoFile)
      setVideoUrl(url)
      
      return () => {
        URL.revokeObjectURL(url)
      }
    }
  }, [videoFile])

  // Handle video metadata loaded
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleLoadedMetadata = () => {
      const videoDuration = video.duration
      const vWidth = video.videoWidth
      const vHeight = video.videoHeight
      
      setDuration(videoDuration)
      setEndTime(videoDuration)
      setVideoWidth(vWidth)
      setVideoHeight(vHeight)
      
      // Initialize crop to full video
      setCropX(0)
      setCropY(0)
      setCropWidth(vWidth)
      setCropHeight(vHeight)
      
      // Notify parent with initial settings
      onTrimChange({
        startTime: 0,
        endTime: videoDuration,
        duration: videoDuration,
        cropX: 0,
        cropY: 0,
        cropWidth: vWidth,
        cropHeight: vHeight,
        originalWidth: vWidth,
        originalHeight: vHeight
      })
    }

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime)
      
      // Auto-pause when reaching end time
      if (video.currentTime >= endTime) {
        video.pause()
        setIsPlaying(false)
      }
    }

    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('play', () => setIsPlaying(true))
    video.addEventListener('pause', () => setIsPlaying(false))

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('play', () => setIsPlaying(true))
      video.removeEventListener('pause', () => setIsPlaying(false))
    }
  }, [endTime, onTrimChange])

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const handlePlay = () => {
    const video = videoRef.current
    if (!video) return

    if (isPlaying) {
      video.pause()
    } else {
      // If at end, restart from start time
      if (video.currentTime >= endTime || video.currentTime < startTime) {
        video.currentTime = startTime
      }
      video.play()
    }
  }

  const handleSeek = (time: number) => {
    const video = videoRef.current
    if (!video) return
    
    video.currentTime = Math.max(startTime, Math.min(endTime, time))
  }

  const handleStartTimeChange = (newStartTime: number) => {
    const clampedStart = Math.max(0, Math.min(newStartTime, endTime - 0.1))
    setStartTime(clampedStart)
    
    // Update video position if needed
    const video = videoRef.current
    if (video && video.currentTime < clampedStart) {
      video.currentTime = clampedStart
    }
    
    onTrimChange({
      startTime: clampedStart,
      endTime,
      duration: endTime - clampedStart,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      originalWidth: videoWidth,
      originalHeight: videoHeight
    })
  }

  const handleEndTimeChange = (newEndTime: number) => {
    const clampedEnd = Math.max(startTime + 0.1, Math.min(newEndTime, duration))
    setEndTime(clampedEnd)
    
    onTrimChange({
      startTime,
      endTime: clampedEnd,
      duration: clampedEnd - startTime,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      originalWidth: videoWidth,
      originalHeight: videoHeight
    })
  }

  // Handle crop dimension changes
  const handleCropChange = (newCropX?: number, newCropY?: number, newCropWidth?: number, newCropHeight?: number) => {
    const updatedCropX = newCropX !== undefined ? Math.max(0, Math.min(newCropX, videoWidth - 1)) : cropX
    const updatedCropY = newCropY !== undefined ? Math.max(0, Math.min(newCropY, videoHeight - 1)) : cropY
    const updatedCropWidth = newCropWidth !== undefined ? Math.max(1, Math.min(newCropWidth, videoWidth - updatedCropX)) : cropWidth
    const updatedCropHeight = newCropHeight !== undefined ? Math.max(1, Math.min(newCropHeight, videoHeight - updatedCropY)) : cropHeight

    setCropX(updatedCropX)
    setCropY(updatedCropY)
    setCropWidth(updatedCropWidth)
    setCropHeight(updatedCropHeight)

    onTrimChange({
      startTime,
      endTime,
      duration: endTime - startTime,
      cropX: updatedCropX,
      cropY: updatedCropY,
      cropWidth: updatedCropWidth,
      cropHeight: updatedCropHeight,
      originalWidth: videoWidth,
      originalHeight: videoHeight
    })
  }

  const resetCrop = () => {
    handleCropChange(0, 0, videoWidth, videoHeight)
  }

  const handleConfirm = () => {
    onConfirm({
      startTime,
      endTime,
      duration: endTime - startTime,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      originalWidth: videoWidth,
      originalHeight: videoHeight
    })
  }

  const trimmedDuration = endTime - startTime

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <ScissorsIcon className="h-5 w-5 text-blue-600" />
            <h3 className="font-medium text-gray-900">Recortar Video</h3>
          </div>
          
          {/* Mode Toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setShowCropControls(false)}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                !showCropControls 
                  ? 'bg-white text-gray-900 shadow' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              ⏱️ Tiempo
            </button>
            <button
              onClick={() => setShowCropControls(true)}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                showCropControls 
                  ? 'bg-white text-gray-900 shadow' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🎞️ Dimensiones
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
          >
            <XMarkIcon className="h-4 w-4 inline mr-1" />
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            className="px-3 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
          >
            <CheckIcon className="h-4 w-4 inline mr-1" />
            Aplicar Recorte
          </button>
        </div>
      </div>

      {/* Video Player */}
      <div className="relative bg-black rounded-lg overflow-hidden mb-4">
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full aspect-video object-contain"
          controls={false}
        />
        
        {/* Play/Pause Overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            onClick={handlePlay}
            className="bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full p-3 transition-all"
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
          >
            {isPlaying ? (
              <PauseIcon className="w-6 h-6 text-white" />
            ) : (
              <PlayIcon className="w-6 h-6 text-white" />
            )}
          </button>
        </div>

        {/* Time Display */}
        <div className="absolute bottom-2 left-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      </div>

      {/* Timeline and Controls */}
      <div className="space-y-4">
        {!showCropControls ? (
          <>
            {/* Timeline */}
            <div className="relative">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                {/* Full timeline */}
                <div className="h-full bg-gray-300 relative">
                  {/* Selected range */}
                  <div
                    className="absolute h-full bg-blue-600"
                    style={{
                      left: `${(startTime / duration) * 100}%`,
                      width: `${((endTime - startTime) / duration) * 100}%`
                    }}
                  />
                  {/* Current position */}
                  <div
                    className="absolute top-0 w-0.5 h-full bg-red-500"
                    style={{ left: `${(currentTime / duration) * 100}%` }}
                  />
                </div>
              </div>

              {/* Timeline markers */}
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0:00</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Trim Controls */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Inicio
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min={0}
                    max={duration}
                    step={0.1}
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(parseFloat(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[40px]">
                    {formatTime(startTime)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Final
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min={startTime + 0.1}
                    max={duration}
                    step={0.1}
                    value={endTime}
                    onChange={(e) => handleEndTimeChange(parseFloat(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[40px]">
                    {formatTime(endTime)}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Seek Buttons */}
            <div className="flex justify-center space-x-2">
              <button
                onClick={() => handleSeek(startTime)}
                className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
              >
                Ir al inicio
              </button>
              <button
                onClick={() => handleSeek(endTime)}
                className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
              >
                Ir al final
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Dimension Crop Controls */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Posición X (izq)
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min={0}
                    max={videoWidth - 1}
                    step={1}
                    value={cropX}
                    onChange={(e) => handleCropChange(parseInt(e.target.value), undefined, undefined, undefined)}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[40px]">
                    {cropX}px
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Posición Y (sup)
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min={0}
                    max={videoHeight - 1}
                    step={1}
                    value={cropY}
                    onChange={(e) => handleCropChange(undefined, parseInt(e.target.value), undefined, undefined)}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[40px]">
                    {cropY}px
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ancho
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min={1}
                    max={videoWidth - cropX}
                    step={1}
                    value={cropWidth}
                    onChange={(e) => handleCropChange(undefined, undefined, parseInt(e.target.value), undefined)}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[40px]">
                    {cropWidth}px
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Altura
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min={1}
                    max={videoHeight - cropY}
                    step={1}
                    value={cropHeight}
                    onChange={(e) => handleCropChange(undefined, undefined, undefined, parseInt(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[40px]">
                    {cropHeight}px
                  </span>
                </div>
              </div>
            </div>

            {/* Crop Reset Button */}
            <div className="flex justify-center space-x-2">
              <button
                onClick={resetCrop}
                className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
              >
                Restablecer dimensiones
              </button>
            </div>
          </>
        )}

        {/* Summary */}
        <div className="bg-gray-50 p-3 rounded-md">
          {!showCropControls ? (
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Duración original:</span>
                <div className="font-medium">{formatTime(duration)}</div>
              </div>
              <div>
                <span className="text-gray-600">Duración recortada:</span>
                <div className="font-medium text-blue-600">{formatTime(trimmedDuration)}</div>
              </div>
              <div>
                <span className="text-gray-600">Reducción temporal:</span>
                <div className="font-medium text-green-600">
                  {((duration - trimmedDuration) / duration * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Dimensiones originales:</span>
                <div className="font-medium">{videoWidth} × {videoHeight}px</div>
              </div>
              <div>
                <span className="text-gray-600">Dimensiones recortadas:</span>
                <div className="font-medium text-blue-600">{cropWidth} × {cropHeight}px</div>
              </div>
              <div>
                <span className="text-gray-600">Área original:</span>
                <div className="font-medium">{(videoWidth * videoHeight).toLocaleString()}px²</div>
              </div>
              <div>
                <span className="text-gray-600">Reducción de área:</span>
                <div className="font-medium text-green-600">
                  {(((videoWidth * videoHeight) - (cropWidth * cropHeight)) / (videoWidth * videoHeight) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          )}
          
          {/* Combined summary when both time and crop are applied */}
          {(trimmedDuration < duration) && (cropWidth < videoWidth || cropHeight < videoHeight) && (
            <div className="mt-3 pt-3 border-t border-gray-200 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>🎬 Recorte temporal + dimensional aplicado</span>
                <span className="font-medium text-purple-600">
                  Reducción total del archivo estimada: ~{(
                    (1 - (trimmedDuration / duration)) * 0.7 + 
                    (1 - (cropWidth * cropHeight) / (videoWidth * videoHeight)) * 0.3
                  ) * 100}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}