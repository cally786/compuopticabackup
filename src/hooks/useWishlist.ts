import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import { wishlistService, type WishlistProductDetails } from '../services'
import { useUserStore } from '../stores/userStore'

interface UseWishlistOptions {
  // Load wishlist immediately on hook initialization
  autoLoad?: boolean
  // Show toast notifications for actions
  showToasts?: boolean
  // Optimistic updates for better UX
  optimisticUpdates?: boolean
}

interface UseWishlistReturn {
  // State
  wishlist: WishlistProductDetails[]
  wishlistCount: number
  isLoading: boolean
  error: string | null
  
  // Actions
  addToWishlist: (productId: string, notes?: string) => Promise<boolean>
  removeFromWishlist: (productId: string) => Promise<boolean>
  toggleWishlist: (productId: string, notes?: string) => Promise<boolean>
  clearWishlist: () => Promise<boolean>
  refreshWishlist: () => Promise<void>
  updateItemNotes: (productId: string, notes: string) => Promise<boolean>
  
  // Utilities
  isInWishlist: (productId: string) => boolean
  getItemById: (productId: string) => WishlistProductDetails | undefined
  clearError: () => void
}

export const useWishlist = (options: UseWishlistOptions = {}): UseWishlistReturn => {
  const {
    autoLoad = true,
    showToasts = true,
    optimisticUpdates = true
  } = options

  const { isAuthenticated, user } = useUserStore()
  
  // State
  const [wishlist, setWishlist] = useState<WishlistProductDetails[]>([])
  const [wishlistCount, setWishlistCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Load wishlist
  const loadWishlist = useCallback(async () => {
    if (!isAuthenticated() || !user?.id) {
      setWishlist([])
      setWishlistCount(0)
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const result = await wishlistService.getUserWishlist()

      if (result.success && result.data) {
        setWishlist(result.data)
        setWishlistCount(result.data.length)
      } else {
        throw new Error(result.error?.message || 'Error loading wishlist')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error loading wishlist'
      setError(errorMessage)
      if (showToasts) {
        toast.error(errorMessage)
      }
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, user?.id, showToasts])

  // Refresh wishlist
  const refreshWishlist = useCallback(async () => {
    await loadWishlist()
  }, [loadWishlist])

  // Add to wishlist
  const addToWishlist = useCallback(async (productId: string, notes?: string): Promise<boolean> => {
    if (!isAuthenticated() || !user?.id) {
      if (showToasts) {
        toast.error('Debes iniciar sesión para agregar favoritos')
      }
      return false
    }

    try {
      setError(null)

      // Optimistic update
      if (optimisticUpdates) {
        setWishlistCount(prev => prev + 1)
      }

      const result = await wishlistService.addToWishlist(productId, notes)

      if (result.success && result.data) {
        if (showToasts) {
          toast.success(result.data.message || 'Producto agregado a favoritos')
        }
        
        // Refresh wishlist to get complete data
        await loadWishlist()
        return true
      } else {
        throw new Error(result.error?.message || 'Error adding to wishlist')
      }
    } catch (err) {
      // Revert optimistic update
      if (optimisticUpdates) {
        setWishlistCount(prev => Math.max(0, prev - 1))
      }

      const errorMessage = err instanceof Error ? err.message : 'Error adding to wishlist'
      setError(errorMessage)
      if (showToasts) {
        toast.error(errorMessage)
      }
      return false
    }
  }, [isAuthenticated, user?.id, showToasts, optimisticUpdates, loadWishlist])

  // Remove from wishlist
  const removeFromWishlist = useCallback(async (productId: string): Promise<boolean> => {
    if (!isAuthenticated() || !user?.id) {
      if (showToasts) {
        toast.error('Debes iniciar sesión para modificar favoritos')
      }
      return false
    }

    try {
      setError(null)

      // Store current item for potential rollback
      const currentItem = wishlist.find(item => item.product_id === productId)

      // Optimistic update
      if (optimisticUpdates) {
        setWishlist(prev => prev.filter(item => item.product_id !== productId))
        setWishlistCount(prev => Math.max(0, prev - 1))
      }

      const result = await wishlistService.removeFromWishlist(productId)

      if (result.success && result.data) {
        if (showToasts) {
          toast.success(result.data.message || 'Producto eliminado de favoritos')
        }
        
        // Refresh to ensure consistency
        if (!optimisticUpdates) {
          await loadWishlist()
        }
        return true
      } else {
        throw new Error(result.error?.message || 'Error removing from wishlist')
      }
    } catch (err) {
      // Revert optimistic update
      if (optimisticUpdates) {
        await loadWishlist() // Full reload to ensure consistency
      }

      const errorMessage = err instanceof Error ? err.message : 'Error removing from wishlist'
      setError(errorMessage)
      if (showToasts) {
        toast.error(errorMessage)
      }
      return false
    }
  }, [isAuthenticated, user?.id, showToasts, optimisticUpdates, wishlist, loadWishlist])

  // Toggle wishlist
  const toggleWishlist = useCallback(async (productId: string, notes?: string): Promise<boolean> => {
    const isCurrentlyInWishlist = wishlist.some(item => item.product_id === productId)
    
    if (isCurrentlyInWishlist) {
      return await removeFromWishlist(productId)
    } else {
      return await addToWishlist(productId, notes)
    }
  }, [wishlist, removeFromWishlist, addToWishlist])

  // Clear entire wishlist
  const clearWishlist = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated() || !user?.id) {
      if (showToasts) {
        toast.error('Debes iniciar sesión para modificar favoritos')
      }
      return false
    }

    try {
      setError(null)

      // Store current wishlist for potential rollback
      const currentWishlist = [...wishlist]

      // Optimistic update
      if (optimisticUpdates) {
        setWishlist([])
        setWishlistCount(0)
      }

      const result = await wishlistService.clearWishlist()

      if (result.success && result.data) {
        if (showToasts) {
          toast.success('Lista de favoritos limpiada')
        }
        
        if (!optimisticUpdates) {
          setWishlist([])
          setWishlistCount(0)
        }
        return true
      } else {
        throw new Error(result.error?.message || 'Error clearing wishlist')
      }
    } catch (err) {
      // Revert optimistic update
      if (optimisticUpdates) {
        await loadWishlist()
      }

      const errorMessage = err instanceof Error ? err.message : 'Error clearing wishlist'
      setError(errorMessage)
      if (showToasts) {
        toast.error(errorMessage)
      }
      return false
    }
  }, [isAuthenticated, user?.id, showToasts, optimisticUpdates, wishlist, loadWishlist])

  // Update item notes
  const updateItemNotes = useCallback(async (productId: string, notes: string): Promise<boolean> => {
    if (!isAuthenticated() || !user?.id) {
      if (showToasts) {
        toast.error('Debes iniciar sesión para modificar favoritos')
      }
      return false
    }

    try {
      setError(null)

      // Optimistic update
      if (optimisticUpdates) {
        setWishlist(prev => 
          prev.map(item => 
            item.product_id === productId 
              ? { ...item, notes }
              : item
          )
        )
      }

      const result = await wishlistService.updateWishlistItemNotes(productId, notes)

      if (result.success && result.data) {
        if (showToasts) {
          toast.success('Notas actualizadas')
        }
        
        if (!optimisticUpdates) {
          await loadWishlist()
        }
        return true
      } else {
        throw new Error(result.error?.message || 'Error updating notes')
      }
    } catch (err) {
      // Revert optimistic update
      if (optimisticUpdates) {
        await loadWishlist()
      }

      const errorMessage = err instanceof Error ? err.message : 'Error updating notes'
      setError(errorMessage)
      if (showToasts) {
        toast.error(errorMessage)
      }
      return false
    }
  }, [isAuthenticated, user?.id, showToasts, optimisticUpdates, loadWishlist])

  // Utility functions
  const isInWishlist = useCallback((productId: string): boolean => {
    return wishlist.some(item => item.product_id === productId)
  }, [wishlist])

  const getItemById = useCallback((productId: string): WishlistProductDetails | undefined => {
    return wishlist.find(item => item.product_id === productId)
  }, [wishlist])

  // Auto-load wishlist when user changes or component mounts
  useEffect(() => {
    if (autoLoad && isAuthenticated() && user?.id) {
      loadWishlist()
    } else if (!isAuthenticated()) {
      // Clear wishlist when user logs out
      setWishlist([])
      setWishlistCount(0)
      setError(null)
    }
  }, [isAuthenticated, user?.id, autoLoad, loadWishlist])

  // Memoize return object to prevent unnecessary rerenders
  return useMemo(() => ({
    // State
    wishlist,
    wishlistCount,
    isLoading,
    error,
    
    // Actions
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    clearWishlist,
    refreshWishlist,
    updateItemNotes,
    
    // Utilities
    isInWishlist,
    getItemById,
    clearError
  }), [
    wishlist,
    wishlistCount,
    isLoading,
    error,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    clearWishlist,
    refreshWishlist,
    updateItemNotes,
    isInWishlist,
    getItemById,
    clearError
  ])
}

export default useWishlist