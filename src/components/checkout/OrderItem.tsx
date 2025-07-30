import React, { useMemo } from 'react'

interface OrderItemProps {
  item: {
    product: {
      id: string
      name: string
      sale_price_cents?: number
      price_cents: number
      product_images?: Array<{ image_url: string }>
      brands?: { name: string }
      categories?: { name: string }
    }
    quantity: number
    addedAt?: number
  }
}

export const OrderItem: React.FC<OrderItemProps> = ({ item }) => {
  const itemPrice = useMemo(() => {
    return (item.product.sale_price_cents || item.product.price_cents) * item.quantity / 100
  }, [item.product.sale_price_cents, item.product.price_cents, item.quantity])

  return (
    <div className="flex items-center gap-3">
      <img
        src={item.product.product_images?.[0]?.image_url || '/api/placeholder/150/150'}
        alt={item.product.name}
        className="w-12 h-12 object-cover rounded border"
      />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">{item.product.name}</p>
        <p className="text-sm text-gray-600">
          {item.product.brands?.name || 'Sin marca'} • Cantidad: {item.quantity}
        </p>
        <p className="text-xs text-blue-600">{item.product.categories?.name || 'Monturas'}</p>
      </div>
      <p className="font-medium text-gray-900">
        ${itemPrice.toLocaleString('es-CO')}
      </p>
    </div>
  )
}