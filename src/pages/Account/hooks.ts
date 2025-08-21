import { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { wishlistService } from '../../services/WishlistService'
import { orderService } from '../../services/orderService'
import type { CustomerProfile, CustomerOrder, WishlistItem, CustomerAddress } from './types'
import { generateMockProfile } from './utils'

// Custom hook for customer data management
export const useCustomerData = (user: any) => {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])

  useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) return
      
      setLoading(true)
      try {
        // Mock customer profile
        const mockProfile = generateMockProfile(user)

        // Load real orders from database
        let realOrders: CustomerOrder[] = []
        try {
          console.log('🔥 LOADING ORDERS FOR USER:', user.id)
          const ordersResult = await orderService.getUserOrders(user.id)
          console.log('🔥 ORDERS RESULT:', ordersResult)
          
          if (ordersResult.success && ordersResult.data) {
            // Transform orders data to match CustomerOrder interface
            realOrders = ordersResult.data.data.map(order => ({
              id: order.id,
              orderNumber: order.order_number,
              status: order.status,
              paymentStatus: order.payment_status,
              total: order.total_cents / 100, // Convert from cents to currency
              itemCount: order.order_items?.length || 0,
              createdAt: order.created_at,
              deliveredAt: order.status === 'delivered' ? order.updated_at : undefined,
              trackingNumber: undefined, // Add when tracking is implemented
              items: (order.order_items || []).map(item => ({
                id: item.id,
                productId: item.product_id,
                productName: item.product?.name || 'Producto',
                productBrand: item.product?.brand?.name || 'Sin marca',
                productImage: item.product?.product_images?.find(img => img.image_type === 'primary')?.url ||
                  item.product?.product_images?.[0]?.url ||
                  '/placeholder-product.svg',
                quantity: item.quantity,
                unitPrice: item.unit_price_cents / 100 // Convert from cents
              }))
            }))
            console.log('✅ Loaded real orders:', realOrders.length, 'orders')
          } else {
            console.log('❌ Error loading orders:', ordersResult.error)
          }
        } catch (error) {
          console.error('Error loading orders:', error)
        }

        // Load real wishlist from database
        let realWishlist: WishlistItem[] = []
        try {
          const wishlistResult = await wishlistService.getUserWishlist(user.id)
          if (wishlistResult.success && wishlistResult.data) {
            // Transform wishlist data to match CustomerProfile interface
            realWishlist = wishlistResult.data.map(item => {
              // Extract first image URL from product_images if available
              let imageUrl = '/placeholder-product.svg'
              
              // Try to use real product images first
              if (item.product_images && Array.isArray(item.product_images) && item.product_images.length > 0) {
                imageUrl = item.product_images[0].url || imageUrl
              }
              
              return {
                id: item.wishlist_id,
                productId: item.product_id,
                productName: item.product_name,
                productBrand: item.brand_name || 'Sin marca',
                productImage: imageUrl,
                price: item.base_price_cents,
                salePrice: item.sale_price_cents,
                isAvailable: (item.stock_quantity || 0) > 0,
                addedAt: item.added_at
              }
            })
            console.log('✅ Loaded real wishlist:', realWishlist.length, 'items')
          } else {
            console.log('❌ Error loading wishlist:', wishlistResult.error)
          }
        } catch (error) {
          console.error('Error loading wishlist:', error)
        }

        // Load real addresses from database
        // TODO: Replace with actual address service call  
        const mockAddresses: CustomerAddress[] = []

        setProfile(mockProfile)
        setOrders(realOrders)
        setWishlist(realWishlist)
        setAddresses(mockAddresses)
        setLoading(false)
      } catch (error) {
        toast.error('Error al cargar datos del cliente')
        setLoading(false)
      }
    }

    loadCustomerData()
  }, [user])

  return {
    loading,
    profile,
    orders,
    wishlist,
    addresses,
    setProfile,
    setOrders,
    setWishlist,
    setAddresses
  }
}

// Custom hook for profile management
export const useProfileForm = (profile: CustomerProfile | null) => {
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState<Partial<CustomerProfile>>({})

  useEffect(() => {
    if (profile) {
      setProfileForm(profile)
    }
  }, [profile])

  const handleProfileUpdate = async (
    e: React.FormEvent,
    setProfile: (profile: CustomerProfile | null) => void
  ) => {
    e.preventDefault()
    try {
      setProfile(profile ? { ...profile, ...profileForm } : null)
      setEditingProfile(false)
      toast.success('Perfil actualizado correctamente')
    } catch (error) {
      toast.error('Error al actualizar perfil')
    }
  }

  return {
    editingProfile,
    setEditingProfile,
    profileForm,
    setProfileForm,
    handleProfileUpdate
  }
}

// Custom hook for wishlist management
export const useWishlistActions = () => {
  const handleRemoveFromWishlist = async (
    itemId: string,
    setWishlist: React.Dispatch<React.SetStateAction<WishlistItem[]>>
  ) => {
    try {
      setWishlist(prev => prev.filter(item => item.id !== itemId))
      toast.success('Producto removido de favoritos')
    } catch (error) {
      toast.error('Error al remover de favoritos')
    }
  }

  const handleAddToCart = async (productId: string) => {
    try {
      // In real implementation, this would add to cart via cart store
      toast.success('Producto agregado al carrito')
    } catch (error) {
      toast.error('Error al agregar al carrito')
    }
  }

  return {
    handleRemoveFromWishlist,
    handleAddToCart
  }
}