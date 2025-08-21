import { supabase, BaseService } from './supabase'
import type { ServiceResponse, Tables, TablesInsert, TablesUpdate } from './supabase'

type Category = Tables<'categories'>

export class CategoryService extends BaseService {
  constructor() {
    super(supabase)
  }

  async getAllCategories(): Promise<ServiceResponse<Category[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select('*')
          .order('display_order', { ascending: true })
          .order('name', { ascending: true })
      },
      'all_categories',
      5 * 60 * 1000 // 5 minutes cache
    )
  }

  async getActiveCategories(): Promise<ServiceResponse<Category[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true })
          .order('name', { ascending: true })
      },
      'active_categories',
      5 * 60 * 1000
    )
  }

  async getCategoryById(id: string): Promise<ServiceResponse<Category>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select('*')
          .eq('id', id)
          .single()
      },
      `category_${id}`,
      10 * 60 * 1000
    )
  }

  async getCategoryBySlug(slug: string): Promise<ServiceResponse<Category>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select('*')
          .eq('slug', slug)
          .single()
      },
      `category_slug_${slug}`,
      10 * 60 * 1000
    )
  }

  async createCategory(data: TablesInsert<'categories'>): Promise<ServiceResponse<Category>> {
    return this.executeQuery(
      async () => {
        // Ensure required fields have defaults
        const insertData = {
          ...data,
          lft: data.lft || 0,
          rgt: data.rgt || 0,
          level: data.level || 0
        }
        
        const result = await this.client
          .from('categories')
          .insert(insertData)
          .select()
          .single()

        // Clear cache
        this.clearCache('all_categories')
        this.clearCache('active_categories')

        return result
      },
      undefined,
      0
    )
  }

  async updateCategory(id: string, data: TablesUpdate<'categories'>): Promise<ServiceResponse<Category>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('categories')
          .update(data)
          .eq('id', id)
          .select()
          .single()

        // Clear cache
        this.clearCache('all_categories')
        this.clearCache('active_categories')
        this.clearCache(`category_${id}`)

        return result
      },
      undefined,
      0
    )
  }

  async deleteCategory(id: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client
          .from('categories')
          .delete()
          .eq('id', id)

        // Clear cache
        this.clearCache('all_categories')
        this.clearCache('active_categories')
        this.clearCache(`category_${id}`)

        return { data: !result.error, error: result.error }
      },
      undefined,
      0
    )
  }

  async getCategoriesWithProductCount(): Promise<ServiceResponse<(Category & { product_count: number })[]>> {
    return this.executeQuery(
      async () => {
        return this.client
          .from('categories')
          .select(`
            *,
            products(count)
          `)
          .order('display_order', { ascending: true })
      },
      'categories_with_count',
      5 * 60 * 1000
    )
  }
}

export const categoryService = new CategoryService()