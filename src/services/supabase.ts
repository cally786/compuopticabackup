import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '../types/database'

// Helper to safely get environment variables
const getEnvVar = (key: string, defaultValue?: string): string => {
  try {
    // @ts-ignore - Vite handles import.meta correctly at runtime
    return import.meta?.env?.[key] || defaultValue || ''
  } catch (error) {
    return defaultValue || ''
  }
}

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL', 'https://vwcnljszwldodinycxvc.supabase.co')
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8')

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

console.log('🔥 SUPABASE CLIENT: Creating client with:')
console.log('🔥 SUPABASE CLIENT: URL:', supabaseUrl)
console.log('🔥 SUPABASE CLIENT: Anon Key length:', supabaseAnonKey?.length)
console.log('🔥 SUPABASE CLIENT: Anon Key preview:', supabaseAnonKey?.substring(0, 20) + '...')

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  global: {
    headers: {
      'x-client-info': 'compuoptica-web@1.0.0'
    }
  },
  db: {
    schema: 'public'
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
})

console.log('🔥 SUPABASE CLIENT: Client created successfully')
console.log('🔥 SUPABASE CLIENT: Client instance:', supabase)

// Service Response Types
export interface ServiceResponse<T> {
  data: T | null
  error: ServiceError | null
  success: boolean
}

export interface ServiceError {
  message: string
  code?: string
  details?: any
  timestamp: string
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number | null
  page: number
  limit: number
  hasMore: boolean
}

// Query Options
export interface QueryOptions {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface ProductFilters {
  brandIds?: string[]
  categoryIds?: string[]
  priceRange?: [number, number]
  inStock?: boolean
  featured?: boolean
  searchQuery?: string
}

export interface ProductSearchFilters extends ProductFilters {
  gender?: 'hombre' | 'mujer' | 'unisex'
  frameType?: string
  material?: string  
  shapes?: string[]
}

export interface ProductWithRelations extends Tables<'products'> {
  brand: Tables<'brands'>
  category: Tables<'categories'>
  product_images: Tables<'product_images'>[]
}

// Base Service Class
export abstract class BaseService {
  protected client: SupabaseClient<Database>
  protected cache: Map<string, { data: any; timestamp: number; ttl: number }>

  constructor(client: SupabaseClient<Database>) {
    this.client = client
    this.cache = new Map()
  }

  protected async executeQuery<T>(
    queryFn: () => Promise<any>,
    cacheKey?: string,
    cacheTTL: number = 5 * 60 * 1000 // 5 minutes default
  ): Promise<ServiceResponse<T>> {
    try {
      console.log('🔥 BASE SERVICE: executeQuery called')
      console.log('🔥 BASE SERVICE: Cache key:', cacheKey)
      
      // Check cache first
      if (cacheKey && this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey)!
        if (Date.now() - cached.timestamp < cached.ttl) {
          console.log('🔥 BASE SERVICE: Returning cached result')
          return {
            data: cached.data,
            error: null,
            success: true
          }
        }
        this.cache.delete(cacheKey)
      }

      console.log('🔥 BASE SERVICE: About to execute queryFn')
      const result = await queryFn()
      console.log('🔥 BASE SERVICE: queryFn executed, result:', JSON.stringify(result, null, 2))

      if (result.error) {
        return {
          data: null,
          error: {
            message: result.error.message,
            code: result.error.code,
            details: result.error.details,
            timestamp: new Date().toISOString()
          },
          success: false
        }
      }

      // Cache successful result
      if (cacheKey) {
        this.cache.set(cacheKey, {
          data: result.data,
          timestamp: Date.now(),
          ttl: cacheTTL
        })
      }

      return {
        data: result.data,
        error: null,
        success: true
      }
    } catch (error) {
      console.log('🔥 BASE SERVICE: Error caught in executeQuery')
      console.log('🔥 BASE SERVICE: Error type:', typeof error)
      console.log('🔥 BASE SERVICE: Error:', JSON.stringify(error, null, 2))
      console.error('Service query error:', error)
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }
  }

  protected clearCache(pattern?: string): void {
    if (!pattern) {
      this.cache.clear()
      return
    }

    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key)
      }
    }
  }

  protected buildPaginatedResponse<T>(
    data: T[],
    count: number | null,
    page: number,
    limit: number
  ): PaginatedResponse<T> {
    return {
      data,
      count,
      page,
      limit,
      hasMore: count ? (page * limit) < count : false
    }
  }
}

// Export types
export type { Database, Tables, TablesInsert, TablesUpdate } from '../types/database'