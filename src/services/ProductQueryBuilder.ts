import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '../types/database'
import type { ProductSearchFilters } from './supabase'

type Product = Tables<'products'>

export interface QueryBuilderOptions {
  includeRelations?: boolean
  includeImages?: boolean
  includeInactive?: boolean
  includeDeleted?: boolean
  customSelect?: string
}

export interface SortOption {
  column: string
  ascending?: boolean
  nullsFirst?: boolean
  referencedTable?: string
}

export interface FilterGroup {
  operator: 'AND' | 'OR'
  conditions: FilterCondition[]
}

export interface FilterCondition {
  column: string
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'contains' | 'textSearch'
  value: any
  referencedTable?: string
}

export class ProductQueryBuilder {
  private client: SupabaseClient<Database>
  private baseQuery: any
  private selectClause: string
  private filters: FilterGroup[]
  private sorts: SortOption[]
  private limitValue?: number
  private offsetValue?: number
  private rangeStart?: number
  private rangeEnd?: number

  constructor(client: SupabaseClient<Database>) {
    this.client = client
    this.selectClause = '*'
    this.filters = []
    this.sorts = []
    this.resetQuery()
  }

  /**
   * Reset query to initial state
   */
  resetQuery(): ProductQueryBuilder {
    this.baseQuery = this.client.from('products')
    this.selectClause = '*'
    this.filters = []
    this.sorts = []
    this.limitValue = undefined
    this.offsetValue = undefined
    this.rangeStart = undefined
    this.rangeEnd = undefined
    return this
  }

  /**
   * Set custom select clause
   */
  select(clause?: string, options: QueryBuilderOptions = {}): ProductQueryBuilder {
    if (clause) {
      this.selectClause = clause
    } else {
      this.selectClause = this.buildSelectClause(options)
    }
    return this
  }

  /**
   * Build optimized select clause based on options
   */
  private buildSelectClause(options: QueryBuilderOptions): string {
    let select = '*'

    if (options.includeRelations || options.includeImages) {
      const relations: string[] = []
      
      if (options.includeRelations) {
        relations.push('brand:brands(*)', 'category:categories(*)')
      }
      
      if (options.includeImages) {
        relations.push('product_images(*)')
      }

      select = `*, ${relations.join(', ')}`
    }

    return select
  }

  /**
   * Add filters using ProductSearchFilters interface
   */
  applyProductFilters(filters: ProductSearchFilters, options: QueryBuilderOptions = {}): ProductQueryBuilder {
    const conditions: FilterCondition[] = []

    // Basic status filters
    if (!options.includeInactive) {
      conditions.push({ column: 'is_active', operator: 'eq', value: true })
    }

    if (!options.includeDeleted) {
      conditions.push({ column: 'deleted_at', operator: 'eq', value: null })
    }

    // Brand filters
    if (filters.brandIds?.length) {
      conditions.push({ column: 'brand_id', operator: 'in', value: filters.brandIds })
    }

    // Category filters
    if (filters.categoryIds?.length) {
      conditions.push({ column: 'category_id', operator: 'in', value: filters.categoryIds })
    }

    // Price range filters
    if (filters.priceRange) {
      conditions.push({ column: 'price_cents', operator: 'gte', value: filters.priceRange[0] * 100 })
      conditions.push({ column: 'price_cents', operator: 'lte', value: filters.priceRange[1] * 100 })
    }

    // Stock filters
    if (filters.inStock) {
      conditions.push({ column: 'stock_quantity', operator: 'gt', value: 0 })
    }

    // Featured filter
    if (filters.featured !== undefined) {
      conditions.push({ column: 'is_featured', operator: 'eq', value: filters.featured })
    }

    // Search query filter
    if (filters.searchQuery) {
      conditions.push({ 
        column: 'search_vector', 
        operator: 'textSearch', 
        value: filters.searchQuery 
      })
    }

    // Specification filters
    if (filters.gender) {
      conditions.push({ 
        column: 'specifications', 
        operator: 'contains', 
        value: { genero: filters.gender } 
      })
    }

    if (filters.frameType) {
      conditions.push({ 
        column: 'specifications', 
        operator: 'contains', 
        value: { tipo_armazon: filters.frameType } 
      })
    }

    if (filters.material) {
      conditions.push({ 
        column: 'specifications', 
        operator: 'contains', 
        value: { material: filters.material } 
      })
    }

    // Shape filters (OR logic)
    if (filters.shapes?.length) {
      const shapeConditions = filters.shapes.map(shape => ({
        column: 'specifications->>forma',
        operator: 'eq' as const,
        value: shape
      }))
      
      this.addFilterGroup({ operator: 'OR', conditions: shapeConditions })
    }

    // Add main conditions as AND group
    if (conditions.length > 0) {
      this.addFilterGroup({ operator: 'AND', conditions })
    }

    return this
  }

  /**
   * Add a filter group
   */
  addFilterGroup(group: FilterGroup): ProductQueryBuilder {
    this.filters.push(group)
    return this
  }

  /**
   * Add individual filter condition
   */
  addFilter(condition: FilterCondition): ProductQueryBuilder {
    this.addFilterGroup({ operator: 'AND', conditions: [condition] })
    return this
  }

  /**
   * Add sorting
   */
  orderBy(column: string, ascending = false, options: { nullsFirst?: boolean; referencedTable?: string } = {}): ProductQueryBuilder {
    this.sorts.push({
      column,
      ascending,
      nullsFirst: options.nullsFirst,
      referencedTable: options.referencedTable
    })
    return this
  }

  /**
   * Add multiple sort options
   */
  orderByMultiple(sorts: SortOption[]): ProductQueryBuilder {
    this.sorts.push(...sorts)
    return this
  }

  /**
   * Set limit
   */
  limit(count: number): ProductQueryBuilder {
    this.limitValue = count
    return this
  }

  /**
   * Set range for pagination
   */
  range(start: number, end: number): ProductQueryBuilder {
    this.rangeStart = start
    this.rangeEnd = end
    return this
  }

  /**
   * Set pagination using page and limit
   */
  paginate(page: number, limit: number): ProductQueryBuilder {
    const start = (page - 1) * limit
    const end = start + limit - 1
    return this.range(start, end)
  }

  /**
   * Get single result
   */
  single(): ProductQueryBuilder {
    this.limitValue = 1
    return this
  }

  /**
   * Execute query and return results
   */
  async execute(): Promise<any> {
    let query = this.baseQuery.select(this.selectClause, { count: 'exact' })

    // Apply filters
    query = this.applyFiltersToQuery(query)

    // Apply sorting
    query = this.applySortsToQuery(query)

    // Apply pagination
    if (this.rangeStart !== undefined && this.rangeEnd !== undefined) {
      query = query.range(this.rangeStart, this.rangeEnd)
    } else if (this.limitValue) {
      query = query.limit(this.limitValue)
    }

    return await query
  }

  /**
   * Execute query for single result
   */
  async executeSingle(): Promise<any> {
    let query = this.baseQuery.select(this.selectClause)

    // Apply filters
    query = this.applyFiltersToQuery(query)

    // Apply sorting
    query = this.applySortsToQuery(query)

    return await query.single()
  }

  /**
   * Get count only (optimized for counting)
   */
  async count(): Promise<any> {
    let query = this.baseQuery.select('id', { count: 'exact', head: true })

    // Apply filters
    query = this.applyFiltersToQuery(query)

    return await query
  }

  /**
   * Apply filters to query
   */
  private applyFiltersToQuery(query: any): any {
    for (const filterGroup of this.filters) {
      if (filterGroup.operator === 'AND') {
        for (const condition of filterGroup.conditions) {
          query = this.applyCondition(query, condition)
        }
      } else if (filterGroup.operator === 'OR') {
        const orConditions = filterGroup.conditions.map(condition => 
          this.buildConditionString(condition)
        ).join(',')
        
        if (orConditions) {
          query = query.or(orConditions)
        }
      }
    }

    return query
  }

  /**
   * Apply sorting to query
   */
  private applySortsToQuery(query: any): any {
    for (const sort of this.sorts) {
      const options: any = { ascending: sort.ascending }
      
      if (sort.nullsFirst !== undefined) {
        options.nullsFirst = sort.nullsFirst
      }
      
      if (sort.referencedTable) {
        options.referencedTable = sort.referencedTable
      }

      query = query.order(sort.column, options)
    }

    return query
  }

  /**
   * Apply individual condition to query
   */
  private applyCondition(query: any, condition: FilterCondition): any {
    const { column, operator, value, referencedTable } = condition

    switch (operator) {
      case 'eq':
        return referencedTable 
          ? query.eq(`${referencedTable}.${column}`, value)
          : query.eq(column, value)
      
      case 'neq':
        return referencedTable
          ? query.neq(`${referencedTable}.${column}`, value)
          : query.neq(column, value)
      
      case 'gt':
        return query.gt(column, value)
      
      case 'gte':
        return query.gte(column, value)
      
      case 'lt':
        return query.lt(column, value)
      
      case 'lte':
        return query.lte(column, value)
      
      case 'like':
        return query.like(column, value)
      
      case 'ilike':
        return query.ilike(column, value)
      
      case 'in':
        return query.in(column, value)
      
      case 'contains':
        return query.contains(column, value)
      
      case 'textSearch':
        return query.textSearch(column, value, { config: 'spanish' })
      
      default:
        return query
    }
  }

  /**
   * Build condition string for OR operations
   */
  private buildConditionString(condition: FilterCondition): string {
    const { column, operator, value } = condition

    switch (operator) {
      case 'eq':
        return `${column}.eq.${value}`
      case 'neq':
        return `${column}.neq.${value}`
      case 'gt':
        return `${column}.gt.${value}`
      case 'gte':
        return `${column}.gte.${value}`
      case 'lt':
        return `${column}.lt.${value}`
      case 'lte':
        return `${column}.lte.${value}`
      case 'like':
        return `${column}.like.${value}`
      case 'ilike':
        return `${column}.ilike.${value}`
      case 'in':
        return `${column}.in.(${Array.isArray(value) ? value.join(',') : value})`
      default:
        return ''
    }
  }

  /**
   * Get query execution plan (for debugging)
   */
  getExecutionPlan(): {
    select: string
    filters: FilterGroup[]
    sorts: SortOption[]
    pagination: { limit?: number; range?: [number, number] }
  } {
    return {
      select: this.selectClause,
      filters: this.filters,
      sorts: this.sorts,
      pagination: {
        limit: this.limitValue,
        range: this.rangeStart !== undefined && this.rangeEnd !== undefined
          ? [this.rangeStart, this.rangeEnd]
          : undefined
      }
    }
  }

  /**
   * Clone query builder for reuse
   */
  clone(): ProductQueryBuilder {
    const cloned = new ProductQueryBuilder(this.client)
    cloned.selectClause = this.selectClause
    cloned.filters = [...this.filters]
    cloned.sorts = [...this.sorts]
    cloned.limitValue = this.limitValue
    cloned.offsetValue = this.offsetValue
    cloned.rangeStart = this.rangeStart
    cloned.rangeEnd = this.rangeEnd
    return cloned
  }
}