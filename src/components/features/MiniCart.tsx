import React, { useState, useEffect } from 'react'
import { ShoppingBagIcon } from '@heroicons/react/24/outline'
import { useCartStore } from '../../stores'
import { CartDrawer } from './CartDrawer'

interface MiniCartProps {
  className?: string
}

export const MiniCart: React.FC<MiniCartProps> = ({ className = '' }) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const [prevItemCount, setPrevItemCount] = useState(0)

  const { getTotalItems, items } = useCartStore()

  const totalItems = getTotalItems()

  // Animate when items are added
  useEffect(() => {
    if (totalItems > prevItemCount && prevItemCount > 0) {
      setIsAnimating(true)
      const timer = setTimeout(() => setIsAnimating(false), 600)
      return () => clearTimeout(timer)
    }
    setPrevItemCount(totalItems)
  }, [totalItems, prevItemCount])

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  const handleClick = () => {
    setIsDrawerOpen(true)
  }

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false)
  }

  return (
    <>
      {/* Cart button */}
      <button
        onClick={handleClick}
        className={`
          relative p-2 text-gray-600 hover:text-gray-900 transition-colors
          ${isAnimating ? 'animate-bounce' : ''}
          ${className}
        `}
        aria-label={`Carrito de compras - ${totalItems} artículos`}
      >
        {/* Cart icon */}
        <ShoppingBagIcon className="w-6 h-6" />

        {/* Item count badge */}
        {totalItems > 0 && (
          <span 
            className={`
              absolute -top-1 -right-1 bg-blue-600 text-white text-xs font-medium
              rounded-full min-w-[1.25rem] h-5 flex items-center justify-center px-1
              transform transition-all duration-300
              ${isAnimating ? 'scale-125' : 'scale-100'}
            `}
          >
            {totalItems > 99 ? '99+' : totalItems}
          </span>
        )}

        {/* Add to cart animation */}
        {isAnimating && (
          <div className="absolute inset-0 rounded-full bg-blue-100 animate-ping opacity-75" />
        )}
      </button>

      {/* Cart preview tooltip (hidden on mobile) */}
      {totalItems > 0 && (
        <div className="hidden lg:block absolute top-full right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-gray-900">Carrito de compras</h3>
              <span className="text-sm text-gray-500">{totalItems} artículos</span>
            </div>
            {/* Quick preview: solo el último producto agregado + subtotal */}
            {(() => {
              const latest = [...items].sort((a,b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime())[0]
              if (!latest) return null
              const unit = latest.product.sale_price_cents || latest.product.price_cents || 0
              const itemSubtotal = unit * latest.quantity
              const stockText = (latest.product.track_inventory && latest.product.stock_quantity != null)
                ? `Stock: ${latest.product.stock_quantity}`
                : null
              return (
                <>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={latest.product.product_images?.[0]?.thumbnail_url || latest.product.product_images?.[0]?.image_url || '/placeholder-product.jpg'}
                        alt={latest.product.name}
                        className="w-10 h-10 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {latest.product.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {latest.quantity} × {formatPrice(unit)}{stockText ? ` • ${stockText}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                  {/* Subtotal del producto */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span className="font-medium text-gray-900">Subtotal</span>
                    <span className="font-bold text-gray-900">{formatPrice(itemSubtotal)}</span>
                  </div>
                </>
              )
            })()}

            {/* Action buttons */}
            <div className="mt-4 space-y-2">
              <button
                onClick={handleClick}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Ver carrito
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart drawer */}
      <CartDrawer 
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
      />
    </>
  )
}

// Extended version with price display for desktop
export const MiniCartExtended: React.FC<MiniCartProps> = ({ className = '' }) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const { getTotalItems, getTotalPrice } = useCartStore()

  const totalItems = getTotalItems()

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  }

  return (
    <>
      <button
        onClick={() => setIsDrawerOpen(true)}
        className={`
          flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg
          hover:border-gray-300 hover:shadow-sm transition-all
          ${className}
        `}
      >
        {/* Icon with badge */}
        <div className="relative">
          <ShoppingBagIcon className="w-6 h-6 text-gray-600" />
          {totalItems > 0 && (
            <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs font-medium rounded-full min-w-[1.25rem] h-5 flex items-center justify-center px-1">
              {totalItems > 99 ? '99+' : totalItems}
            </span>
          )}
        </div>

        {/* Text */}
        <div className="text-left">
          <div className="text-sm font-medium text-gray-900">
            {totalItems === 0 ? 'Carrito vacío' : `${totalItems} artículo${totalItems !== 1 ? 's' : ''}`}
          </div>
          {totalItems > 0 && (
            <div className="text-xs text-gray-500">
              {formatPrice(getTotalPrice())}
            </div>
          )}
        </div>
      </button>

      <CartDrawer 
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </>
  )
}
