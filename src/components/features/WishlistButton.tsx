import React, { useState } from 'react'
import { HeartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { useWishlist } from '../../hooks/useWishlist'
import { useUserStore } from '../../stores/userStore'

interface WishlistButtonProps {
  productId: string
  productName?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'floating' | 'minimal'
  showLabel?: boolean
  className?: string
  onToggle?: (isInWishlist: boolean) => void
}

const WishlistButton: React.FC<WishlistButtonProps> = ({
  productId,
  productName = 'este producto',
  size = 'md',
  variant = 'default',
  showLabel = false,
  className = '',
  onToggle
}) => {
  const { isAuthenticated } = useUserStore()
  const { isInWishlist, toggleWishlist, isLoading } = useWishlist()
  const [isAnimating, setIsAnimating] = useState(false)
  
  const inWishlist = isInWishlist(productId)

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAuthenticated()) {
      // Could open auth modal here
      return
    }

    // Animation
    setIsAnimating(true)
    setTimeout(() => setIsAnimating(false), 300)

    const success = await toggleWishlist(productId)
    
    if (success && onToggle) {
      onToggle(!inWishlist)
    }
  }

  // Size configurations
  const sizeConfig = {
    sm: {
      icon: 'h-4 w-4',
      button: 'p-1.5',
      text: 'text-xs'
    },
    md: {
      icon: 'h-5 w-5',
      button: 'p-2',
      text: 'text-sm'
    },
    lg: {
      icon: 'h-6 w-6',
      button: 'p-2.5',
      text: 'text-base'
    }
  }

  // Variant configurations
  const variantConfig = {
    default: {
      base: 'border border-gray-300 bg-white hover:bg-gray-50',
      active: 'border-red-300 bg-red-50 text-red-600',
      inactive: 'text-gray-600 hover:text-red-500'
    },
    floating: {
      base: 'shadow-lg bg-white/90 backdrop-blur-sm hover:bg-white',
      active: 'bg-red-50 text-red-600',
      inactive: 'text-gray-600 hover:text-red-500'
    },
    minimal: {
      base: 'bg-transparent hover:bg-gray-100',
      active: 'text-red-600 hover:bg-red-50',
      inactive: 'text-gray-500 hover:text-red-500'
    }
  }

  const currentSize = sizeConfig[size]
  const currentVariant = variantConfig[variant]
  
  // Build button classes
  const buttonClasses = [
    'relative inline-flex items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2',
    currentSize.button,
    currentVariant.base,
    inWishlist ? currentVariant.active : currentVariant.inactive,
    isAnimating ? 'scale-110' : 'scale-100',
    isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
    className
  ].join(' ')

  // Icon component
  const IconComponent = inWishlist ? HeartSolidIcon : HeartIcon

  return (
    <button
      onClick={handleClick}
      disabled={isLoading}
      className={buttonClasses}
      title={inWishlist ? `Quitar ${productName} de favoritos` : `Agregar ${productName} a favoritos`}
      aria-label={inWishlist ? `Quitar ${productName} de favoritos` : `Agregar ${productName} a favoritos`}
    >
      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {/* Icon */}
      <IconComponent 
        className={`${currentSize.icon} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity`}
      />

      {/* Pulse animation for active state */}
      {inWishlist && !isLoading && (
        <span className="absolute inset-0 rounded-full bg-red-400 opacity-25 animate-ping"></span>
      )}

      {/* Label */}
      {showLabel && (
        <span className={`ml-2 font-medium ${currentSize.text}`}>
          {inWishlist ? 'En favoritos' : 'Agregar a favoritos'}
        </span>
      )}
    </button>
  )
}

export default WishlistButton