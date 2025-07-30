import { useCallback } from 'react'
import { useCartStore } from '../stores'
import { useToast } from '../stores/toastStore'
import type { ProductWithRelations } from '../services'

interface UseCartReturn {
  // State
  items: ReturnType<typeof useCartStore>['items']
  totalItems: number
  totalPrice: number
  subtotal: number
  shipping: number
  tax: number
  isLoading: boolean
  error: string | null
  
  // Actions  
  addToCart: (product: ProductWithRelations, quantity?: number) => Promise<boolean>
  removeFromCart: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => Promise<boolean>
  clearCart: () => void
  validateCart: () => Promise<void>
  
  // Getters
  isInCart: (productId: string) => boolean
  getCartItem: (productId: string) => ReturnType<typeof useCartStore>['items'][0] | undefined
  getItemQuantity: (productId: string) => number
  
  // Cart state
  openCart: () => void
  closeCart: () => void
  isCartOpen: boolean
}

export const useCart = (): UseCartReturn => {
  const {
    items,
    isOpen,
    isLoading,
    error,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    openCart,
    closeCart,
    validateCart,
    getTotalItems,
    getTotalPrice,
    getSubtotal,
    getShipping,
    getTax,
    getItemById,
    isProductInCart
  } = useCartStore()

  const { success, error: showError, warning } = useToast()

  // Wrapped actions with error handling and notifications
  const addToCart = useCallback(async (product: ProductWithRelations, quantity = 1): Promise<boolean> => {
    try {
      const success = await addItem(product, quantity)
      
      if (success) {
        const wasInCart = isProductInCart(product.id)
        const actionText = wasInCart ? 'actualizado en' : 'agregado al'
        
        showNotification.success(
          `Producto ${actionText} el carrito`,
          `${product.name} (${quantity} unidad${quantity !== 1 ? 'es' : ''})`,
          {
            action: {
              label: 'Ver carrito',
              onClick: openCart
            }
          }
        )
      } else {
        showNotification.error(
          'Error al agregar producto',
          'No se pudo agregar el producto al carrito. Intenta de nuevo.'
        )
      }
      
      return success
    } catch (error) {
      console.error('Error adding to cart:', error)
      showNotification.error(
        'Error al agregar producto',
        'Ocurrió un error inesperado. Intenta de nuevo.'
      )
      return false
    }
  }, [addItem, isProductInCart, openCart])

  const showNotification = { success, error: showError, warning }

  const removeFromCart = useCallback((productId: string) => {
    try {
      const item = getItemById(productId)
      removeItem(productId)
      
      if (item) {
        showNotification.success(
          'Producto eliminado',
          `${item.product.name} ha sido eliminado del carrito`
        )
      }
    } catch (error) {
      console.error('Error removing from cart:', error)
      showNotification.error(
        'Error al eliminar producto',
        'No se pudo eliminar el producto del carrito'
      )
    }
  }, [removeItem, getItemById])

  const updateItemQuantity = useCallback(async (productId: string, quantity: number): Promise<boolean> => {
    try {
      const success = await updateQuantity(productId, quantity)
      
      if (!success) {
        showNotification.error(
          'Error al actualizar cantidad',
          'No se pudo actualizar la cantidad del producto'
        )
      }
      
      return success
    } catch (error) {
      console.error('Error updating quantity:', error)
      showNotification.error(
        'Error al actualizar cantidad',
        'Ocurrió un error inesperado'
      )
      return false
    }
  }, [updateQuantity])

  const clearCartWithConfirmation = useCallback(() => {
    try {
      clearCart()
      showNotification.success(
        'Carrito vaciado',
        'Todos los productos han sido eliminados del carrito'
      )
    } catch (error) {
      console.error('Error clearing cart:', error)
      showNotification.error(
        'Error al vaciar carrito',
        'No se pudo vaciar el carrito'
      )
    }
  }, [clearCart])

  const validateCartItems = useCallback(async () => {
    try {
      await validateCart()
    } catch (error) {
      console.error('Error validating cart:', error)
    }
  }, [validateCart])

  const getCartItem = useCallback((productId: string) => {
    return getItemById(productId)
  }, [getItemById])

  const getItemQuantity = useCallback((productId: string): number => {
    const item = getItemById(productId)
    return item?.quantity || 0
  }, [getItemById])

  const isInCart = useCallback((productId: string): boolean => {
    return isProductInCart(productId)
  }, [isProductInCart])

  return {
    // State
    items,
    totalItems: getTotalItems(),
    totalPrice: getTotalPrice(),
    subtotal: getSubtotal(),
    shipping: getShipping(),
    tax: getTax(),
    isLoading,
    error,
    
    // Actions
    addToCart,
    removeFromCart,
    updateQuantity: updateItemQuantity,
    clearCart: clearCartWithConfirmation,
    validateCart: validateCartItems,
    
    // Getters
    isInCart,
    getCartItem,
    getItemQuantity,
    
    // Cart state
    openCart,
    closeCart,
    isCartOpen: isOpen
  }
}

// Utility functions for cart calculations
export const cartUtils = {
  formatPrice: (cents: number): string => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100)
  },

  calculateDiscount: (originalPrice: number, salePrice: number): number => {
    if (!salePrice || salePrice >= originalPrice) return 0
    return Math.round(((originalPrice - salePrice) / originalPrice) * 100)
  },

  isEligibleForFreeShipping: (subtotal: number, threshold = 20000000): boolean => {
    return subtotal >= threshold
  },

  calculateShippingProgress: (subtotal: number, threshold = 20000000): number => {
    return Math.min((subtotal / threshold) * 100, 100)
  },

  getRemainingForFreeShipping: (subtotal: number, threshold = 20000000): number => {
    return Math.max(threshold - subtotal, 0)
  }
}