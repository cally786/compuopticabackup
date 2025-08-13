import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse, 
  PaginatedResponse,
  ProductWithRelations
} from './supabase'
import type {
  ProductRow,
  ProductInsert,
  ProductUpdate,
  VariantType,
  VariantAttributes,
  ProductWithVariants,
  CreateVariantData,
  AssociateVariantData
} from '../types/database-products'

/**
 * ProductVariantService - Handles product variant operations
 * Manages parent-child relationships between products and their variants
 */
export class ProductVariantService extends BaseService {
  constructor() {
    super(supabase)
  }

  /**
   * Get product with all its variants
   */
  async getProductWithVariants(productId: string): Promise<ServiceResponse<ProductWithVariants>> {
    try {
      const { data: product, error: productError } = await this.client
        .from('products')
        .select(`
          *,
          brand:brands(*),
          category:categories(*),
          product_images(*),
          variants:products!variant_parent_id(*),
          parent_product:products!variant_parent_id(*)
        `)
        .eq('id', productId)
        .is('deleted_at', null)
        .single()

      if (productError) {
        return { data: null, error: productError.message }
      }

      // Add variant count
      const productWithVariants: ProductWithVariants = {
        ...product,
        variant_count: product.variants?.length || 0
      }

      return { data: productWithVariants, error: null }
    } catch (error) {
      return { 
        data: null, 
        error: `Error fetching product with variants: ${error}` 
      }
    }
  }

  /**
   * Get all variants of a parent product
   */
  async getVariantsByParent(parentId: string): Promise<ServiceResponse<ProductRow[]>> {
    try {
      const { data, error } = await this.client
        .from('products')
        .select(`
          *,
          brand:brands(*),
          category:categories(*),
          product_images(*)
        `)
        .eq('variant_parent_id', parentId)
        .eq('variant_type', 'variant')
        .is('deleted_at', null)
        .order('position_in_variant', { ascending: true })

      if (error) {
        return { data: [], error: error.message }
      }

      return { data: data || [], error: null }
    } catch (error) {
      return { 
        data: [], 
        error: `Error fetching variants: ${error}` 
      }
    }
  }

  /**
   * Create a new variant for a parent product
   */
  async createVariant(variantData: CreateVariantData): Promise<ServiceResponse<ProductRow>> {
    try {
      // First, verify parent product exists and is of type 'parent'
      const { data: parentProduct, error: parentError } = await this.client
        .from('products')
        .select('id, variant_type')
        .eq('id', variantData.parent_product_id)
        .single()

      if (parentError || !parentProduct) {
        return { 
          data: null, 
          error: 'Parent product not found' 
        }
      }

      if (parentProduct.variant_type !== 'parent') {
        return { 
          data: null, 
          error: 'Parent product must be of type "parent" to have variants' 
        }
      }

      // Get next position for the variant
      const { count } = await this.client
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('variant_parent_id', variantData.parent_product_id)

      const nextPosition = (count || 0) + 1

      // Create the variant
      const insertData: ProductInsert = {
        name: variantData.commercial_name,
        technical_name: variantData.technical_name,
        commercial_name: variantData.commercial_name,
        description: variantData.description,
        short_description: variantData.short_description,
        sku: variantData.sku,
        price_cents: variantData.price_cents,
        sale_price_cents: variantData.sale_price_cents,
        variant_parent_id: variantData.parent_product_id,
        variant_type: 'variant',
        variant_attributes: variantData.variant_attributes,
        position_in_variant: nextPosition,
        stock_quantity: variantData.stock_quantity,
        // Inherit some properties from parent
        brand_id: '',  // Will be updated below
        category_id: '', // Will be updated below
        is_active: true,
        track_inventory: true
      }

      // Get parent product details to inherit brand and category
      const { data: parentDetails, error: parentDetailsError } = await this.client
        .from('products')
        .select('brand_id, category_id')
        .eq('id', variantData.parent_product_id)
        .single()

      if (parentDetailsError || !parentDetails) {
        return { 
          data: null, 
          error: 'Could not get parent product details' 
        }
      }

      insertData.brand_id = parentDetails.brand_id
      insertData.category_id = parentDetails.category_id

      const { data, error } = await this.client
        .from('products')
        .insert(insertData)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      return { data, error: null }
    } catch (error) {
      return { 
        data: null, 
        error: `Error creating variant: ${error}` 
      }
    }
  }

  /**
   * Associate an existing product as a variant of another product
   */
  async associateAsVariant(data: AssociateVariantData): Promise<ServiceResponse<ProductRow>> {
    try {
      // Verify both products exist
      const { data: products, error: productsError } = await this.client
        .from('products')
        .select('id, variant_type, variant_parent_id')
        .in('id', [data.variant_product_id, data.parent_product_id])

      if (productsError || !products || products.length !== 2) {
        return { 
          data: null, 
          error: 'One or both products not found' 
        }
      }

      const variantProduct = products.find(p => p.id === data.variant_product_id)
      let parentProduct = products.find(p => p.id === data.parent_product_id)

      if (!variantProduct || !parentProduct) {
        return { 
          data: null, 
          error: 'Could not identify products' 
        }
      }

      // Get full parent product data to inherit all fields
      const { data: fullParentData, error: parentError } = await this.client
        .from('products')
        .select('*')
        .eq('id', data.parent_product_id)
        .single()

      if (parentError || !fullParentData) {
        console.error('Error getting parent product:', parentError)
        return { 
          data: null, 
          error: 'Could not get parent product details' 
        }
      }

      parentProduct = fullParentData
      
      console.log('Full parent product data:', {
        id: parentProduct.id,
        name: parentProduct.name,
        commercial_name: parentProduct.commercial_name,
        category_id: parentProduct.category_id,
        brand_id: parentProduct.brand_id,
        short_description: parentProduct.short_description,
        description: parentProduct.description
      })

      // Validate business rules
      if (parentProduct.variant_type !== 'parent' && parentProduct.variant_type !== 'standalone') {
        return { 
          data: null, 
          error: 'Parent product must be of type "parent" or "standalone"' 
        }
      }

      if (variantProduct.variant_parent_id) {
        return { 
          data: null, 
          error: 'Product is already associated as a variant' 
        }
      }

      // If parent is standalone, convert it to parent type
      if (parentProduct.variant_type === 'standalone') {
        await this.client
          .from('products')
          .update({ variant_type: 'parent' })
          .eq('id', data.parent_product_id)
      }

      // Get next position
      const { count } = await this.client
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('variant_parent_id', data.parent_product_id)

      const position = data.position_in_variant || ((count || 0) + 1)

      // Get full variant data to preserve certain fields
      const { data: fullVariantData, error: variantError } = await this.client
        .from('products')
        .select('*')
        .eq('id', data.variant_product_id)
        .single()

      if (variantError || !fullVariantData) {
        console.error('Error getting variant product:', variantError)
        return { 
          data: null, 
          error: 'Could not get variant product details' 
        }
      }
      
      console.log('Current variant data BEFORE update:', {
        id: fullVariantData.id,
        name: fullVariantData.name,
        commercial_name: fullVariantData.commercial_name,
        category_id: fullVariantData.category_id,
        brand_id: fullVariantData.brand_id,
        variant_type: fullVariantData.variant_type,
        variant_parent_id: fullVariantData.variant_parent_id
      })

      // Update the variant product to inherit parent properties
      const updateData: ProductUpdate = {
        variant_parent_id: data.parent_product_id,
        variant_type: 'variant',
        position_in_variant: position,
        // Inherit ALL parent properties for consistency
        commercial_name: parentProduct.commercial_name || parentProduct.name,
        name: parentProduct.commercial_name || parentProduct.name, // Also update name field
        description: parentProduct.description,
        short_description: parentProduct.short_description,
        brand_id: parentProduct.brand_id,
        category_id: parentProduct.category_id,
        // Preserve variant's own SKU, price and stock
        sku: fullVariantData.sku,
        price_cents: fullVariantData.price_cents,
        sale_price_cents: fullVariantData.sale_price_cents,
        stock_quantity: fullVariantData.stock_quantity,
        // Variant attributes default to color and size only
        variant_attributes: data.variant_attributes || {
          color: fullVariantData.variant_attributes?.color || null,
          size: fullVariantData.variant_attributes?.size || null
        }
      }

      console.log('Updating variant with parent data:', {
        variantId: data.variant_product_id,
        parentName: parentProduct.commercial_name || parentProduct.name,
        parentCategory: parentProduct.category_id,
        parentBrand: parentProduct.brand_id,
        updateData
      })

      // First attempt: Update all fields at once
      console.log('Attempting to update variant with data:', updateData)
      
      const { data: updatedProduct, error } = await this.client
        .from('products')
        .update(updateData)
        .eq('id', data.variant_product_id)
        .select()
        .single()
      
      // If the first update succeeded but some fields didn't update, try again with just those fields
      if (!error && updatedProduct) {
        if (updatedProduct.commercial_name !== parentProduct.commercial_name ||
            updatedProduct.category_id !== parentProduct.category_id ||
            updatedProduct.brand_id !== parentProduct.brand_id) {
          
          console.warn('Some fields were not updated, attempting secondary update...')
          
          const secondaryUpdate = {
            commercial_name: parentProduct.commercial_name,
            name: parentProduct.commercial_name || parentProduct.name,
            category_id: parentProduct.category_id,
            brand_id: parentProduct.brand_id,
            description: parentProduct.description,
            short_description: parentProduct.short_description
          }
          
          const { data: secondUpdate, error: secondError } = await this.client
            .from('products')
            .update(secondaryUpdate)
            .eq('id', data.variant_product_id)
            .select()
            .single()
          
          if (!secondError && secondUpdate) {
            console.log('Secondary update result:', secondUpdate)
            return { data: secondUpdate, error: null }
          }
        }
      }

      if (error) {
        console.error('Error updating variant in database:', error)
        return { data: null, error: error.message }
      }

      console.log('Variant successfully updated in database:', {
        id: updatedProduct.id,
        name: updatedProduct.name,
        commercial_name: updatedProduct.commercial_name,
        category_id: updatedProduct.category_id,
        brand_id: updatedProduct.brand_id,
        variant_type: updatedProduct.variant_type,
        variant_parent_id: updatedProduct.variant_parent_id
      })

      // 🖼️ CATALOG IMAGE MANAGEMENT: Disable catalog images when product becomes variant
      try {
        console.log('🖼️ Disabling catalog images for new variant...')
        await this.client
          .from('product_images')
          .update({ 
            is_catalog_image: false,
            catalog_priority: 0 
          })
          .eq('product_id', data.variant_product_id)
          .eq('is_catalog_image', true)

        console.log('✅ Catalog images disabled for variant product')
      } catch (error) {
        console.warn('⚠️ Could not disable catalog images:', error)
      }

      // Verify the update was successful by fetching the product again
      const { data: verifyData, error: verifyError } = await this.client
        .from('products')
        .select('*')
        .eq('id', data.variant_product_id)
        .single()

      if (!verifyError && verifyData) {
        console.log('Database verification - Variant data AFTER update:', {
          id: verifyData.id,
          name: verifyData.name,
          commercial_name: verifyData.commercial_name,
          category_id: verifyData.category_id,
          brand_id: verifyData.brand_id,
          variant_type: verifyData.variant_type,
          variant_parent_id: verifyData.variant_parent_id,
          short_description: verifyData.short_description,
          description: verifyData.description
        })
        
        // Check if the values actually changed
        if (verifyData.commercial_name !== parentProduct.commercial_name) {
          console.warn('⚠️ WARNING: Commercial name was not updated!', {
            expected: parentProduct.commercial_name,
            actual: verifyData.commercial_name
          })
        }
        if (verifyData.category_id !== parentProduct.category_id) {
          console.warn('⚠️ WARNING: Category was not updated!', {
            expected: parentProduct.category_id,
            actual: verifyData.category_id
          })
        }
        if (verifyData.brand_id !== parentProduct.brand_id) {
          console.warn('⚠️ WARNING: Brand was not updated!', {
            expected: parentProduct.brand_id,
            actual: verifyData.brand_id
          })
        }
      } else {
        console.error('Could not verify update:', verifyError)
      }

      return { data: updatedProduct, error: null }
    } catch (error) {
      return { 
        data: null, 
        error: `Error associating variant: ${error}` 
      }
    }
  }

  /**
   * Remove variant association (convert back to standalone)
   */
  async removeVariantAssociation(variantId: string): Promise<ServiceResponse<ProductRow>> {
    try {
      const { data, error } = await this.client
        .from('products')
        .update({
          variant_parent_id: null,
          variant_type: 'standalone',
          position_in_variant: null
        })
        .eq('id', variantId)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      // 🖼️ CATALOG IMAGE MANAGEMENT: Re-enable catalog images when product becomes standalone
      try {
        console.log('🖼️ Re-enabling catalog images for newly standalone product...')
        
        // Get the first (primary) image to make it catalog image
        const { data: primaryImage, error: imageError } = await this.client
          .from('product_images')
          .select('id')
          .eq('product_id', variantId)
          .eq('is_primary', true)
          .single()

        if (!imageError && primaryImage) {
          await this.client
            .from('product_images')
            .update({ 
              is_catalog_image: true,
              catalog_priority: 1 
            })
            .eq('id', primaryImage.id)

          console.log('✅ Primary image re-enabled as catalog image')
        } else {
          // If no primary image, enable the first image found
          const { data: firstImage, error: firstImageError } = await this.client
            .from('product_images')
            .select('id')
            .eq('product_id', variantId)
            .order('display_order')
            .limit(1)
            .single()

          if (!firstImageError && firstImage) {
            await this.client
              .from('product_images')
              .update({ 
                is_catalog_image: true,
                catalog_priority: 1,
                is_primary: true // Also make it primary
              })
              .eq('id', firstImage.id)

            console.log('✅ First image set as primary and catalog image')
          } else {
            console.log('ℹ️ No images found for newly standalone product')
          }
        }
      } catch (error) {
        console.warn('⚠️ Could not re-enable catalog images:', error)
      }

      return { data, error: null }
    } catch (error) {
      return { 
        data: null, 
        error: `Error removing variant association: ${error}` 
      }
    }
  }

  /**
   * Get products that can be used as parents (parent or standalone types)
   */
  async getPotentialParentProducts(
    excludeIds: string[] = [],
    limit = 50
  ): Promise<ServiceResponse<ProductRow[]>> {
    try {
      let query = this.client
        .from('products')
        .select(`
          id,
          name,
          commercial_name,
          technical_name,
          sku,
          variant_type,
          brand:brands(name),
          category:categories(name)
        `)
        .in('variant_type', ['parent', 'standalone'])
        .is('deleted_at', null)
        .is('variant_parent_id', null)
        .eq('is_active', true)
        .order('commercial_name')
        .limit(limit)

      if (excludeIds.length > 0) {
        query = query.not('id', 'in', `(${excludeIds.join(',')})`)
      }

      const { data, error } = await query

      if (error) {
        return { data: [], error: error.message }
      }

      return { data: data || [], error: null }
    } catch (error) {
      return { 
        data: [], 
        error: `Error fetching potential parent products: ${error}` 
      }
    }
  }

  /**
   * Update variant position
   */
  async updateVariantPosition(
    variantId: string, 
    newPosition: number
  ): Promise<ServiceResponse<ProductRow>> {
    try {
      const { data, error } = await this.client
        .from('products')
        .update({ position_in_variant: newPosition })
        .eq('id', variantId)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      return { data, error: null }
    } catch (error) {
      return { 
        data: null, 
        error: `Error updating variant position: ${error}` 
      }
    }
  }

  /**
   * Check if product can be safely modified (not locked by variant relationships)
   */
  async canModifyProduct(productId: string): Promise<ServiceResponse<{
    canModify: boolean
    reason?: string
    restrictions?: string[]
  }>> {
    try {
      const { data: product, error } = await this.client
        .from('products')
        .select('variant_type, variant_parent_id')
        .eq('id', productId)
        .single()

      if (error || !product) {
        return { 
          data: null, 
          error: 'Product not found' 
        }
      }

      const restrictions: string[] = []
      let canModify = true
      let reason = ''

      // If it's a parent with variants, some fields are restricted
      if (product.variant_type === 'parent') {
        const { count } = await this.client
          .from('products')
          .select('*', { count: 'exact', head: true })
          .eq('variant_parent_id', productId)

        if (count && count > 0) {
          restrictions.push('brand_id', 'category_id', 'variant_type')
          reason = 'Product has variants - brand, category, and variant type cannot be changed'
        }
      }

      // If it's a variant, type change is restricted
      if (product.variant_type === 'variant' && product.variant_parent_id) {
        restrictions.push('variant_type', 'variant_parent_id')
        reason = 'Product is a variant - type and parent association are locked'
        canModify = false // Variant type changes require special handling
      }

      return { 
        data: { 
          canModify, 
          reason: reason || undefined, 
          restrictions: restrictions.length > 0 ? restrictions : undefined 
        }, 
        error: null 
      }
    } catch (error) {
      return { 
        data: null, 
        error: `Error checking product modification permissions: ${error}` 
      }
    }
  }
}

// Export singleton instance
export const productVariantService = new ProductVariantService()