import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse,
  Tables, 
  TablesInsert, 
  TablesUpdate 
} from './supabase'

type WishlistItem = Tables<'user_wishlists'>

export interface WishlistProductDetails {
  wishlist_id: string
  product_id: string
  product_name: string
  product_slug: string
  product_description: string
  base_price_cents: number
  sale_price_cents: number | null
  stock_quantity: number
  product_images: any
  brand_name: string | null
  category_name: string | null
  added_at: string
  notes: string | null
}

export interface AddToWishlistResponse {
  success: boolean
  message: string
  wishlist_item_id: string | null
}

export interface RemoveFromWishlistResponse {
  success: boolean
  message: string
}

export class WishlistService extends BaseService {
  constructor() {
    super(supabase)
  }

  // Get user's wishlist with product details
  async getUserWishlist(userId?: string): Promise<ServiceResponse<WishlistProductDetails[]>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    const cacheKey = `wishlist:${targetUserId}`

    return this.executeQuery(
      async () => {
        return this.client.rpc('get_user_wishlist_with_products', {
          user_uuid: targetUserId
        })
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache
    )
  }

  // Check if a product is in user's wishlist
  async isProductInWishlist(productId: string, userId?: string): Promise<ServiceResponse<boolean>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: false,
        error: null,
        success: true
      }
    }

    const cacheKey = `wishlist_check:${targetUserId}:${productId}`

    return this.executeQuery(
      async () => {
        return this.client.rpc('is_product_in_wishlist', {
          user_uuid: targetUserId,
          product_uuid: productId
        })
      },
      cacheKey,
      2 * 60 * 1000 // 2 minutes cache
    )
  }

  // Get wishlist count for user
  async getWishlistCount(userId?: string): Promise<ServiceResponse<number>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: 0,
        error: null,
        success: true
      }
    }

    const cacheKey = `wishlist_count:${targetUserId}`

    return this.executeQuery(
      async () => {
        return this.client.rpc('get_user_wishlist_count', {
          user_uuid: targetUserId
        })
      },
      cacheKey,
      1 * 60 * 1000 // 1 minute cache
    )
  }

  // Add product to wishlist
  async addToWishlist(
    productId: string, 
    notes?: string, 
    userId?: string
  ): Promise<ServiceResponse<AddToWishlistResponse>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const result = await this.client.rpc('add_to_wishlist', {
          user_uuid: targetUserId,
          product_uuid: productId,
          product_notes: notes || null
        })

        // Clear related caches
        this.clearCache(`wishlist:${targetUserId}`)
        this.clearCache(`wishlist_count:${targetUserId}`)
        this.clearCache(`wishlist_check:${targetUserId}:${productId}`)

        return result
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Remove product from wishlist
  async removeFromWishlist(
    productId: string, 
    userId?: string
  ): Promise<ServiceResponse<RemoveFromWishlistResponse>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const result = await this.client.rpc('remove_from_wishlist', {
          user_uuid: targetUserId,
          product_uuid: productId
        })

        // Clear related caches
        this.clearCache(`wishlist:${targetUserId}`)
        this.clearCache(`wishlist_count:${targetUserId}`)
        this.clearCache(`wishlist_check:${targetUserId}:${productId}`)

        return result
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Toggle product in/out of wishlist
  async toggleWishlist(
    productId: string, 
    notes?: string, 
    userId?: string
  ): Promise<ServiceResponse<{ isInWishlist: boolean; message: string }>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    try {
      // Check if product is currently in wishlist
      const checkResult = await this.isProductInWishlist(productId, targetUserId)
      
      if (!checkResult.success || checkResult.data === null) {
        return {
          data: null,
          error: {
            message: 'Error checking wishlist status',
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      const isCurrentlyInWishlist = checkResult.data

      if (isCurrentlyInWishlist) {
        // Remove from wishlist
        const removeResult = await this.removeFromWishlist(productId, targetUserId)
        if (removeResult.success && removeResult.data) {
          return {
            data: {
              isInWishlist: false,
              message: removeResult.data.message
            },
            error: null,
            success: true
          }
        } else {
          return {
            data: null,
            error: removeResult.error,
            success: false
          }
        }
      } else {
        // Add to wishlist
        const addResult = await this.addToWishlist(productId, notes, targetUserId)
        if (addResult.success && addResult.data) {
          return {
            data: {
              isInWishlist: true,
              message: addResult.data.message
            },
            error: null,
            success: true
          }
        } else {
          return {
            data: null,
            error: addResult.error,
            success: false
          }
        }
      }
    } catch (error) {
      return {
        data: null,
        error: {
          message: 'Error toggling wishlist status',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  // Update wishlist item notes
  async updateWishlistItemNotes(
    productId: string, 
    notes: string, 
    userId?: string
  ): Promise<ServiceResponse<WishlistItem>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const updateData: TablesUpdate<'user_wishlists'> = {
          notes
        }

        const result = await this.client
          .from('user_wishlists')
          .update(updateData)
          .eq('user_id', targetUserId)
          .eq('product_id', productId)
          .select()
          .single()

        // Clear related caches
        this.clearCache(`wishlist:${targetUserId}`)

        return result
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Clear all wishlist for user (utility function)
  async clearWishlist(userId?: string): Promise<ServiceResponse<boolean>> {
    const targetUserId = userId || (await this.getCurrentUserId())

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('user_wishlists')
          .delete()
          .eq('user_id', targetUserId)

        // Clear all related caches
        this.clearCache(`wishlist:${targetUserId}`)
        this.clearCache(`wishlist_count:${targetUserId}`)
        // Clear all wishlist check caches for this user
        this.cache.forEach((_, key) => {
          if (key.startsWith(`wishlist_check:${targetUserId}:`)) {
            this.cache.delete(key)
          }
        })

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Helper method to get current user ID
  private async getCurrentUserId(): Promise<string | null> {
    try {
      const { data: { user } } = await this.client.auth.getUser()
      return user?.id || null
    } catch (error) {
      console.error('Error getting current user:', error)
      return null
    }
  }

  // Cache management
  clearWishlistCache(userId?: string): void {
    if (userId) {
      this.clearCache(`wishlist:${userId}`)
      this.clearCache(`wishlist_count:${userId}`)
      // Clear all wishlist check caches for this user
      this.cache.forEach((_, key) => {
        if (key.startsWith(`wishlist_check:${userId}:`)) {
          this.cache.delete(key)
        }
      })
    } else {
      this.clearCache('wishlist:')
      this.clearCache('wishlist_count:')
      this.clearCache('wishlist_check:')
    }
  }
}

// Export singleton instance
export const wishlistService = new WishlistService()