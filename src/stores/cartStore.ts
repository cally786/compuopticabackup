import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
// Real services
import { productService, analyticsService } from '../services'

// Temporary type definition until real types are available
export interface ProductWithRelations {
  id: string
  name: string
  slug: string
  price_cents: number
  sale_price_cents?: number | null
  brand: string
  category: string
  brands?: { name: string }
  categories?: { name: string }
  product_images: Array<{ image_url: string }>
  track_inventory: boolean
  stock_quantity: number | null
}

export interface CartItem {
  product: ProductWithRelations
  quantity: number
  addedAt: string
  landingPagePrice?: number | null // Precio específico de landing page si fue añadido desde LP
}

interface CartState {
  items: CartItem[]
  isOpen: boolean
  isLoading: boolean
  error: string | null
}

interface CartActions {
  addItem: (product: ProductWithRelations, quantity?: number, landingPagePrice?: number | null) => Promise<boolean>
  removeItem: (productId: string, landingPagePrice?: number | null) => void
  updateQuantity: (productId: string, quantity: number, landingPagePrice?: number | null) => Promise<boolean>
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
  validateCart: () => Promise<void>
  restoreCart: () => Promise<void>
}

interface CartGetters {
  getTotalItems: () => number
  getTotalPrice: () => number
  getSubtotal: () => number
  getShipping: () => number
  getTax: () => number
  getItemById: (productId: string) => CartItem | undefined
  isProductInCart: (productId: string) => boolean
}

type CartStore = CartState & CartActions & CartGetters

const SHIPPING_RATE = 15000 // $15,000 COP standard shipping (cart no longer adds this)
const TAX_RATE = 0.0 // Prices incluyen IVA; no sumamos IVA adicional

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      // State
      items: [],
      isOpen: false,
      isLoading: false,
      error: null,

      // Actions
      addItem: async (product: ProductWithRelations, quantity = 1, landingPagePrice: number | null = null) => {
        if (process.env.NODE_ENV === 'development') {
          console.info('🛒 CartStore AddItem Debug:', {
            productName: product.name,
            quantity,
            landingPagePrice,
            sale_price_cents: product.sale_price_cents,
            price_cents: product.price_cents
          })
        }
        
        set({ isLoading: true, error: null })

        try {
          // Check stock
          if (product.track_inventory && product.stock_quantity !== null) {
            const currentItem = get().getItemById(product.id)
            const totalQuantity = (currentItem?.quantity || 0) + quantity

            if (totalQuantity > product.stock_quantity) {
              set({ 
                error: `Solo ${product.stock_quantity} unidades disponibles`,
                isLoading: false 
              })
              return false
            }
          }

          set((state) => {
            const existingItemIndex = state.items.findIndex(item => item.product.id === product.id)
            
            if (existingItemIndex >= 0) {
              const updatedItems = [...state.items]
              const existingItem = updatedItems[existingItemIndex]
              
              // Si el item existente tiene el mismo precio LP (o ambos no tienen), actualizar cantidad
              // Si tienen precios LP diferentes, crear nuevo item
              if (existingItem.landingPagePrice === landingPagePrice) {
                updatedItems[existingItemIndex] = {
                  ...existingItem,
                  quantity: existingItem.quantity + quantity
                }
                
                return {
                  items: updatedItems,
                  isOpen: true,
                  isLoading: false,
                  error: null
                }
              }
            }
            
            return {
              items: [...state.items, { 
                product, 
                quantity,
                addedAt: new Date().toISOString(),
                landingPagePrice
              }],
              isOpen: true,
              isLoading: false,
              error: null
            }
          })

          return true
        } catch (error) {
          console.error('Error adding item to cart:', error)
          set({ 
            error: 'Error al agregar producto al carrito',
            isLoading: false 
          })
          return false
        }
      },

      removeItem: (productId: string, landingPagePrice: number | null = null) => {
        console.warn('🗑️ removeItem called with:', { productId, landingPagePrice })
        set((state) => {
          const beforeLength = state.items.length
          const filteredItems = state.items.filter(item => {
            const isSameProduct = item.product.id === productId
            const isSamePrice = (item.landingPagePrice || null) === (landingPagePrice || null)
            const shouldRemove = isSameProduct && isSamePrice
            console.warn('🔍 Checking item:', {
              itemId: item.product.id,
              itemLP: item.landingPagePrice,
              searchId: productId,
              searchLP: landingPagePrice,
              isSameProduct,
              isSamePrice,
              shouldRemove
            })
            return !shouldRemove
          })
          console.warn('🗑️ Filter result:', { beforeLength, afterLength: filteredItems.length })
          return {
            items: filteredItems,
            error: null
          }
        })
      },

      updateQuantity: async (productId: string, quantity: number, landingPagePrice: number | null = null) => {
        if (quantity <= 0) {
          get().removeItem(productId, landingPagePrice)
          return true
        }

        set({ isLoading: true, error: null })

        try {
          const item = get().items.find(item => {
            const isSameProduct = item.product.id === productId
            const isSamePrice = (item.landingPagePrice || null) === (landingPagePrice || null)
            return isSameProduct && isSamePrice
          })
          if (!item) {
            set({ 
              error: 'Producto no encontrado en el carrito',
              isLoading: false 
            })
            return false
          }

          // Check stock
          if (item.product.track_inventory && item.product.stock_quantity !== null) {
            if (quantity > item.product.stock_quantity) {
              set({ 
                error: `Solo ${item.product.stock_quantity} unidades disponibles`,
                isLoading: false 
              })
              return false
            }
          }

          set((state) => ({
            items: state.items.map(item => {
              const isSameProduct = item.product.id === productId
              const isSamePrice = (item.landingPagePrice || null) === (landingPagePrice || null)
              return (isSameProduct && isSamePrice) ? { ...item, quantity } : item
            }),
            isLoading: false,
            error: null
          }))

          return true
        } catch (error) {
          console.error('Error updating quantity:', error)
          set({ 
            error: 'Error al actualizar cantidad',
            isLoading: false 
          })
          return false
        }
      },

      clearCart: () => {
        set({ 
          items: [],
          error: null
        })
      },

      openCart: () => {
        set({ isOpen: true })
      },

      closeCart: () => {
        set({ isOpen: false })
      },

      validateCart: async () => {
        const items = get().items
        if (items.length === 0) return

        set({ isLoading: true, error: null })

        try {
          const validatedItems: CartItem[] = []
          let hasChanges = false

          for (const item of items) {
            // Check if product still exists and is available
            const productResult = await productService.getProduct(item.product.id)
            
            if (!productResult.success || !productResult.data) {
              hasChanges = true
              continue // Remove unavailable products
            }

            const product = productResult.data
            let newQuantity = item.quantity

            // Validate stock
            if (product.track_inventory && product.stock_quantity !== null) {
              if (item.quantity > product.stock_quantity) {
                newQuantity = product.stock_quantity
                hasChanges = true
              }
            }

            // Update product data with latest info
            validatedItems.push({
              ...item,
              product,
              quantity: newQuantity
            })
          }

          if (hasChanges) {
            set({ 
              items: validatedItems,
              isLoading: false,
              error: hasChanges ? 'El carrito fue actualizado debido a cambios en disponibilidad' : null
            })
          } else {
            set({ isLoading: false })
          }
        } catch (error) {
          console.error('Error validating cart:', error)
          set({ 
            error: 'Error al validar el carrito',
            isLoading: false 
          })
        }
      },

      restoreCart: async () => {
        // This can be used to restore cart from server for logged-in users
        // For now, we just validate the current cart
        await get().validateCart()
      },

      // Getters
      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },

      // Only products total (in cents). Shipping and taxes handled in checkout
      getTotalPrice: () => {
        const subtotal = get().getSubtotal()
        return subtotal
      },

      getSubtotal: () => {
        return get().items.reduce((total, item) => {
          // Prioridad: Landing Page Price > Sale Price > Regular Price
          const price = item.landingPagePrice || item.product.sale_price_cents || item.product.price_cents
          return total + (price * item.quantity)
        }, 0)
      },

      // Shipping handled dynamically per ciudad in checkout
      getShipping: () => {
        return 0
      },

      // IVA ya está incluido en los precios de los productos
      getTax: () => 0,

      getItemById: (productId: string) => {
        return get().items.find(item => item.product.id === productId)
      },

      isProductInCart: (productId: string) => {
        return get().items.some(item => item.product.id === productId)
      }
    }),
    {
      name: 'compuoptica-cart',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ 
        items: state.items.map(item => ({
          quantity: item.quantity,
          addedAt: item.addedAt,
          landingPagePrice: item.landingPagePrice, // Persistir precio LP
          // Only persist essential product data to avoid stale information
          product: {
            id: item.product.id,
            name: item.product.name,
            slug: item.product.slug,
            price_cents: item.product.price_cents,
            sale_price_cents: item.product.sale_price_cents,
            brand: item.product.brand,
            category: item.product.category,
            brands: item.product.brands,
            categories: item.product.categories,
            product_images: item.product.product_images?.slice(0, 1) || [], // Only first image, safe access
            track_inventory: item.product.track_inventory,
            stock_quantity: item.product.stock_quantity
          }
        }))
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Validate cart after rehydration
          state.validateCart()
        }
      }
    }
  )
)
