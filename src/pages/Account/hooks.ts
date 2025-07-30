import { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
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

        // Mock customer orders
        const mockOrders: CustomerOrder[] = [
          {
            id: 'order-001',
            orderNumber: 'ORD-2025-001234',
            status: 'delivered',
            total: 39580000,
            itemCount: 1,
            createdAt: '2025-01-25T14:10:00Z',
            deliveredAt: '2025-01-26T16:30:00Z',
            trackingNumber: 'TCC123456789',
            items: [
              {
                id: 'item-001',
                productName: 'Ray-Ban Aviator Classic RB3025',
                productBrand: 'Ray-Ban',
                productImage: 'https://cdn.compuoptica.co/images/rayban-aviator-classic-rb3025-front.jpg',
                quantity: 1,
                unitPrice: 32000000,
                totalPrice: 32000000
              }
            ]
          },
          {
            id: 'order-002',
            orderNumber: 'ORD-2025-001198',
            status: 'shipped',
            total: 36605000,
            itemCount: 1,
            createdAt: '2025-01-20T09:15:00Z',
            trackingNumber: 'SERV987654321',
            items: [
              {
                id: 'item-002',
                productName: 'Ray-Ban Wayfarer Classic RB2140',
                productBrand: 'Ray-Ban',
                productImage: 'https://cdn.compuoptica.co/images/rayban-wayfarer-classic-rb2140-front.jpg',
                quantity: 1,
                unitPrice: 29500000,
                totalPrice: 29500000
              }
            ]
          },
          {
            id: 'order-003',
            orderNumber: 'ORD-2024-002847',
            status: 'delivered',
            total: 82325000,
            itemCount: 1,
            createdAt: '2024-12-15T16:20:00Z',
            deliveredAt: '2024-12-18T14:30:00Z',
            items: [
              {
                id: 'item-003',
                productName: 'Tom Ford Dimitry TF334',
                productBrand: 'Tom Ford',
                productImage: 'https://cdn.compuoptica.co/images/tomford-dimitry-tf334-front.jpg',
                quantity: 1,
                unitPrice: 67500000,
                totalPrice: 67500000
              }
            ]
          }
        ]

        // Mock wishlist
        const mockWishlist: WishlistItem[] = [
          {
            id: 'wish-001',
            productId: '023f17cd-13fe-481a-84b2-cbbf5bbbf3d1',
            productName: 'Tom Ford Anoushka TF371',
            productBrand: 'Tom Ford',
            productImage: 'https://cdn.compuoptica.co/images/placeholder-glasses.jpg',
            price: 82000000,
            isAvailable: false,
            addedAt: '2025-01-15T10:30:00Z'
          },
          {
            id: 'wish-002',
            productId: 'ba575007-dcfb-4dd2-902a-7eea681c3086',
            productName: 'Gucci GG0061S',
            productBrand: 'Gucci',
            productImage: 'https://cdn.compuoptica.co/images/placeholder-glasses.jpg',
            price: 68000000,
            isAvailable: true,
            addedAt: '2025-01-10T14:45:00Z'
          },
          {
            id: 'wish-003',
            productId: '747ad5a3-84d8-47de-b4f1-198a6ea35f77',
            productName: 'Oakley Holbrook OO9102',
            productBrand: 'Oakley',
            productImage: 'https://cdn.compuoptica.co/images/oakley-holbrook-oo9102-front.jpg',
            price: 35000000,
            salePrice: 31500000,
            isAvailable: true,
            addedAt: '2025-01-08T11:20:00Z'
          }
        ]

        // Mock addresses
        const mockAddresses: CustomerAddress[] = [
          {
            id: 'addr-001',
            type: 'billing',
            firstName: 'María',
            lastName: 'González Pérez',
            street: 'Carrera 15 #85-42, Apartamento 501',
            city: 'Bogotá',
            department: 'Cundinamarca',
            zipCode: '110221',
            phone: '+57 300 123 4567',
            isDefault: true,
            createdAt: '2024-11-15T10:00:00Z'
          },
          {
            id: 'addr-002',
            type: 'shipping',
            firstName: 'María',
            lastName: 'González Pérez',
            street: 'Calle 127 #15-45, Oficina 8B',
            city: 'Bogotá',
            department: 'Cundinamarca',
            zipCode: '110111',
            phone: '+57 300 123 4567',
            isDefault: false,
            createdAt: '2025-01-05T09:30:00Z'
          }
        ]

        setProfile(mockProfile)
        setOrders(mockOrders)
        setWishlist(mockWishlist)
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