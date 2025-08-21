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
   * Update all variants of a parent product with new inherited data
   */
  async updateVariantsFromParent(
    parentId: string, 
    updateData: {
      commercial_name?: string
      name?: string
      description?: string
      short_description?: string
      brand_id?: string
      category_id?: string
    }
  ): Promise<ServiceResponse<number>> {
    try {
      console.log('🔄 Updating variants from parent:', { parentId, updateData })
      
      // Get all variants of this parent
      const { data: variants, error: variantsError } = await this.client
        .from('products')
        .select('id, commercial_name, name')
        .eq('variant_parent_id', parentId)
        .eq('variant_type', 'variant')

      if (variantsError) {
        console.error('Error fetching variants:', variantsError)
        return { data: 0, error: variantsError.message }
      }

      if (!variants || variants.length === 0) {
        console.log('ℹ️ No variants found to update')
        return { data: 0, error: null }
      }

      // Update all variants with inherited data
      const { error: updateError } = await this.client
        .from('products')
        .update(updateData)
        .eq('variant_parent_id', parentId)
        .eq('variant_type', 'variant')

      if (updateError) {
        console.error('Error updating variants:', updateError)
        return { data: 0, error: updateError.message }
      }

      console.log(`✅ Updated ${variants.length} variants with parent data:`, updateData)
      
      return { data: variants.length, error: null }
    } catch (error) {
      console.error('Exception updating variants from parent:', error)
      return { 
        data: 0, 
        error: `Error updating variants from parent: ${error}` 
      }
    }
  }

  /**
   * Get available images from related products (parent and sibling variants)
   * that can be shared with the current product
   */
  async getSharedImagesForProduct(
    productId: string
  ): Promise<ServiceResponse<Array<{
    id: string
    url: string
    alt_text: string
    display_order: number
    image_type: string
    product_id: string
    product_name: string
    is_parent: boolean
  }>>> {
    try {
      console.log('🖼️ Getting shared images for product:', productId)
      
      // First get the current product to understand its variant relationship
      const { data: currentProduct, error: productError } = await this.client
        .from('products')
        .select('id, name, commercial_name, variant_type, variant_parent_id')
        .eq('id', productId)
        .single()

      if (productError || !currentProduct) {
        return { data: [], error: 'Product not found' }
      }

      let relatedProductIds: string[] = []
      
      if (currentProduct.variant_type === 'parent') {
        // If it's a parent, get images from all its variants
        const { data: variants, error: variantsError } = await this.client
          .from('products')
          .select('id')
          .eq('variant_parent_id', productId)
          .eq('variant_type', 'variant')

        if (!variantsError && variants) {
          relatedProductIds = variants.map(v => v.id)
        }
      } else if (currentProduct.variant_type === 'variant' && currentProduct.variant_parent_id) {
        // If it's a variant, get images from parent and sibling variants
        relatedProductIds.push(currentProduct.variant_parent_id)
        
        const { data: siblings, error: siblingsError } = await this.client
          .from('products')
          .select('id')
          .eq('variant_parent_id', currentProduct.variant_parent_id)
          .eq('variant_type', 'variant')
          .neq('id', productId) // Exclude current product

        if (!siblingsError && siblings) {
          relatedProductIds.push(...siblings.map(s => s.id))
        }
      }

      if (relatedProductIds.length === 0) {
        console.log('ℹ️ No related products found for image sharing')
        return { data: [], error: null }
      }

      // Get images from related products
      const { data: images, error: imagesError } = await this.client
        .from('product_images')
        .select(`
          id,
          url,
          alt_text,
          display_order,
          image_type,
          product_id,
          products!inner (
            id,
            name,
            commercial_name,
            variant_type
          )
        `)
        .in('product_id', relatedProductIds)
        .order('display_order', { ascending: true })

      if (imagesError) {
        console.error('Error fetching shared images:', imagesError)
        return { data: [], error: imagesError.message }
      }

      // Transform the data
      const sharedImages = (images || []).map((img: any) => ({
        id: img.id,
        url: img.url,
        alt_text: img.alt_text,
        display_order: img.display_order,
        image_type: img.image_type,
        product_id: img.product_id,
        product_name: img.products.commercial_name || img.products.name,
        is_parent: img.products.variant_type === 'parent'
      }))

      console.log(`✅ Found ${sharedImages.length} shared images from ${relatedProductIds.length} related products`)
      
      return { data: sharedImages, error: null }
    } catch (error) {
      console.error('Exception getting shared images:', error)
      return { 
        data: [], 
        error: `Error getting shared images: ${error}` 
      }
    }
  }

  /**
   * Copy/associate an existing image to a different product
   */
  async copyImageToProduct(
    imageId: string,
    targetProductId: string,
    newDisplayOrder?: number
  ): Promise<ServiceResponse<any>> {
    try {
      console.log('🖼️ Copying image to product:', { imageId, targetProductId, newDisplayOrder })
      
      // Get the source image data
      const { data: sourceImage, error: imageError } = await this.client
        .from('product_images')
        .select('*')
        .eq('id', imageId)
        .single()

      if (imageError || !sourceImage) {
        return { data: null, error: 'Source image not found' }
      }

      // Get the target product max display order
      const { data: maxOrderResult } = await this.client
        .from('product_images')
        .select('display_order')
        .eq('product_id', targetProductId)
        .order('display_order', { ascending: false })
        .limit(1)
        .single()

      const nextDisplayOrder = newDisplayOrder || ((maxOrderResult?.display_order || 0) + 1)

      // Create new image record for target product
      const { data: newImage, error: insertError } = await this.client
        .from('product_images')
        .insert({
          product_id: targetProductId,
          url: sourceImage.url, // Same image URL
          alt_text: sourceImage.alt_text,
          display_order: nextDisplayOrder,
          image_type: sourceImage.image_type,
          is_primary: false, // New image should not be primary by default
          is_catalog_image: false, // Will be set based on target product type
          catalog_priority: 0,
          thumbnail_url: sourceImage.thumbnail_url,
          medium_url: sourceImage.medium_url,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single()

      if (insertError) {
        console.error('Error inserting copied image:', insertError)
        return { data: null, error: insertError.message }
      }

      console.log('✅ Successfully copied image to product:', newImage.id)
      return { data: newImage, error: null }
    } catch (error) {
      console.error('Exception copying image:', error)
      return { 
        data: null, 
        error: `Error copying image: ${error}` 
      }
    }
  }

  /**
   * Remove/disassociate an image from a product (delete the image record, not the actual file)
   */
  async removeImageFromProduct(
    imageId: string,
    productId: string
  ): Promise<ServiceResponse<any>> {
    try {
      console.log('🗑️ Removing image from product:', { imageId, productId })
      
      // Verify the image belongs to the specified product
      const { data: image, error: imageError } = await this.client
        .from('product_images')
        .select('id, product_id, url')
        .eq('id', imageId)
        .eq('product_id', productId)
        .single()

      if (imageError || !image) {
        return { data: null, error: 'Image not found or does not belong to this product' }
      }

      // Delete the image record (this disassociates it, doesn't delete the actual file)
      const { error: deleteError } = await this.client
        .from('product_images')
        .delete()
        .eq('id', imageId)
        .eq('product_id', productId)

      if (deleteError) {
        console.error('Error removing image from product:', deleteError)
        return { data: null, error: deleteError.message }
      }

      console.log('✅ Successfully removed image from product')
      return { data: { success: true }, error: null }
    } catch (error) {
      console.error('Exception removing image from product:', error)
      return { 
        data: null, 
        error: `Error removing image from product: ${error}` 
      }
    }
  }

  /**
   * Copy ALL images from one product to another (bulk operation)
   * This implements the "usar las imgs de esta variante" functionality
   */
  async copyAllImagesFromProduct(
    sourceProductId: string,
    targetProductId: string
  ): Promise<ServiceResponse<{ copiedCount: number, images: any[] }>> {
    try {
      console.log('🔗 Copying ALL images from product:', { sourceProductId, targetProductId })
      
      // Get all images from source product
      const { data: sourceImages, error: sourceError } = await this.client
        .from('product_images')
        .select('*')
        .eq('product_id', sourceProductId)
        .order('display_order', { ascending: true })

      if (sourceError) {
        console.error('Error fetching source images:', sourceError)
        return { data: null, error: sourceError.message }
      }

      if (!sourceImages || sourceImages.length === 0) {
        console.log('ℹ️ No images found in source product')
        return { data: { copiedCount: 0, images: [] }, error: null }
      }

      // Get target product's current max display order
      const { data: maxOrderResult } = await this.client
        .from('product_images')
        .select('display_order')
        .eq('product_id', targetProductId)
        .order('display_order', { ascending: false })
        .limit(1)
        .single()

      let nextDisplayOrder = (maxOrderResult?.display_order || 0) + 1

      // Create image records for target product
      const newImageRecords = sourceImages.map(img => ({
        product_id: targetProductId,
        url: img.url, // Same image URL - shared reference
        alt_text: img.alt_text,
        title: img.title,
        image_type: img.image_type,
        display_order: nextDisplayOrder++, // Increment for each image
        width: img.width,
        height: img.height,
        file_size_bytes: img.file_size_bytes,
        mime_type: img.mime_type,
        format: img.format,
        storage_path: img.storage_path,
        thumbnail_url: img.thumbnail_url,
        medium_url: img.medium_url,
        webp_url: img.webp_url,
        avif_url: img.avif_url,
        is_active: true,
        is_primary: false, // Shared images are not primary by default
        is_catalog_image: false, // Shared images are not catalog by default
        catalog_priority: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }))

      // Insert all new image records at once
      const { data: insertedImages, error: insertError } = await this.client
        .from('product_images')
        .insert(newImageRecords)
        .select()

      if (insertError) {
        console.error('Error inserting bulk images:', insertError)
        return { data: null, error: insertError.message }
      }

      console.log(`✅ Successfully copied ${insertedImages.length} images from ${sourceProductId} to ${targetProductId}`)
      
      return { 
        data: { 
          copiedCount: insertedImages.length,
          images: insertedImages 
        }, 
        error: null 
      }
    } catch (error) {
      console.error('Exception copying all images:', error)
      return { 
        data: null, 
        error: `Error copying all images: ${error}` 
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