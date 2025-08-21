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
    landingPagePrice?: number | null
  }
}

export const OrderItem: React.FC<OrderItemProps> = ({ item }) => {
  const itemPrice = useMemo(() => {
    // Priority: Landing Page Price > Sale Price > Regular Price
    const pricePerUnit = item.landingPagePrice || item.product.sale_price_cents || item.product.price_cents
    return pricePerUnit * item.quantity / 100
  }, [item.landingPagePrice, item.product.sale_price_cents, item.product.price_cents, item.quantity])

  // Safe brand extraction
  const getBrandName = (product: any) => {
    if (typeof product.brands === 'string') {
      return product.brands
    }
    if (product.brands && typeof product.brands === 'object' && product.brands.name) {
      return product.brands.name
    }
    if (typeof product.brand === 'string') {
      return product.brand
    }
    if (product.brand && typeof product.brand === 'object' && product.brand.name) {
      return product.brand.name
    }
    return 'Sin marca'
  }

  // Safe category extraction
  const getCategoryName = (product: any) => {
    if (typeof product.categories === 'string') {
      return product.categories
    }
    if (product.categories && typeof product.categories === 'object' && product.categories.name) {
      return product.categories.name
    }
    if (typeof product.category === 'string') {
      return product.category
    }
    if (product.category && typeof product.category === 'object' && product.category.name) {
      return product.category.name
    }
    return 'Monturas'
  }

  return (
    <div className="flex items-center gap-3">
      <img
        src={item.product.product_images?.[0]?.thumbnail_url || item.product.product_images?.[0]?.url || item.product.product_images?.[0]?.image_url || '/placeholder-product.jpg'}
        alt={item.product.name || 'Producto'}
        className="w-12 h-12 object-cover rounded border"
        onError={(e) => {
          e.currentTarget.src = '/placeholder-product.jpg'
        }}
      />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">{item.product.name || 'Producto sin nombre'}</p>
        <p className="text-sm text-gray-600">
          {getBrandName(item.product)} • Cantidad: {item.quantity}
        </p>
        <div className="flex items-center gap-2">
          <p className="text-xs text-blue-600">
            {getCategoryName(item.product)}
          </p>
          {item.landingPagePrice && (
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
              Precio especial
            </span>
          )}
        </div>
      </div>
      <p className="font-medium text-gray-900">
        ${itemPrice.toLocaleString('es-CO')}
      </p>
    </div>
  )
}