import { supabase, BaseService } from './supabase'
import type { ServiceResponse, Tables, TablesInsert, TablesUpdate } from './supabase'

type Brand = Tables<'brands'>

export class BrandService extends BaseService {
  constructor() {
    super(supabase)
  }

  async getAllBrands(): Promise<ServiceResponse<Brand[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .order('display_order', { ascending: true })
          .order('name', { ascending: true })
      },
      'all_brands',
      5 * 60 * 1000 // 5 minutes cache
    )
  }

  async getActiveBrands(): Promise<ServiceResponse<Brand[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true })
          .order('name', { ascending: true })
      },
      'active_brands',
      5 * 60 * 1000
    )
  }

  async getFeaturedBrands(): Promise<ServiceResponse<Brand[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .eq('is_active', true)
          .eq('is_featured', true)
          .order('display_order', { ascending: true })
      },
      'featured_brands',
      5 * 60 * 1000
    )
  }

  async getBrandById(id: string): Promise<ServiceResponse<Brand>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .eq('id', id)
          .single()
      },
      `brand_${id}`,
      10 * 60 * 1000
    )
  }

  async getBrandBySlug(slug: string): Promise<ServiceResponse<Brand>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select('*')
          .eq('slug', slug)
          .single()
      },
      `brand_slug_${slug}`,
      10 * 60 * 1000
    )
  }

  async createBrand(data: TablesInsert<'brands'>): Promise<ServiceResponse<Brand>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('brands')
          .insert(data)
          .select()
          .single()

        // Clear cache
        this.clearCache('all_brands')
        this.clearCache('active_brands')
        this.clearCache('featured_brands')

        return result
      },
      undefined,
      0
    )
  }

  async updateBrand(id: string, data: TablesUpdate<'brands'>): Promise<ServiceResponse<Brand>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('brands')
          .update(data)
          .eq('id', id)
          .select()
          .single()

        // Clear cache
        this.clearCache('all_brands')
        this.clearCache('active_brands')
        this.clearCache('featured_brands')
        this.clearCache(`brand_${id}`)

        return result
      },
      undefined,
      0
    )
  }

  async deleteBrand(id: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('brands')
          .delete()
          .eq('id', id)

        // Clear cache
        this.clearCache('all_brands')
        this.clearCache('active_brands')
        this.clearCache('featured_brands')
        this.clearCache(`brand_${id}`)

        return { data: !result.error, error: result.error }
      },
      undefined,
      0
    )
  }

  async getBrandsWithProductCount(): Promise<ServiceResponse<(Brand & { product_count: number })[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('brands')
          .select(`
            *,
            products(count)
          `)
          .order('display_order', { ascending: true })
      },
      'brands_with_count',
      5 * 60 * 1000
    )
  }
}

export const brandService = new BrandService()