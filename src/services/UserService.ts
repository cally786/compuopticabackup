import { supabase, BaseService } from './supabase'
import type { 
  ServiceResponse,
  Tables, 
  TablesInsert, 
  TablesUpdate 
} from './supabase'
import type { User, Session, AuthError } from '@supabase/supabase-js'

type UserProfile = Tables<'user_profiles'>

export interface AuthResponse {
  user: User | null
  session: Session | null
  error: AuthError | null
}

export interface CreateProfileData {
  first_name: string
  last_name: string
  phone?: string
  birth_date?: string
  gender?: 'masculino' | 'femenino' | 'otro'
  preferences?: {
    newsletter: boolean
    promotions: boolean
    language: string
  }
}

export interface UpdateProfileData {
  first_name?: string
  last_name?: string
  phone?: string
  birth_date?: string
  gender?: 'masculino' | 'femenino' | 'otro'
  avatar_url?: string
  preferences?: {
    newsletter?: boolean
    promotions?: boolean
    language?: string
  }
}

export class UserService extends BaseService {
  constructor() {
    super(supabase)
  }

  // Authentication Methods
  async signUp(
    email: string,
    password: string,
    profileData: CreateProfileData
  ): Promise<ServiceResponse<AuthResponse>> {
    return this.executeQuery(
      async () => {
        const authResult = await this.client.auth.signUp({
          email,
          password,
          options: {
            data: {
              first_name: profileData.first_name,
              last_name: profileData.last_name
            }
          }
        })

        if (authResult.error) {
          return authResult
        }

        // Create user profile if signup successful
        if (authResult.data.user && !authResult.data.session) {
          // User was created but needs email confirmation
          const profileInsert: TablesInsert<'user_profiles'> = {
            id: authResult.data.user.id,
            first_name: profileData.first_name,
            last_name: profileData.last_name,
            phone: profileData.phone,
            birth_date: profileData.birth_date,
            gender: profileData.gender,
            role: 'customer',
            preferences: profileData.preferences || {
              newsletter: true,
              promotions: true,
              language: 'es'
            }
          }

          const profileResult = await this.client
            .from('user_profiles')
            .insert(profileInsert)

          // If profile creation fails due to conflict, user already exists
          if (profileResult.error) {
            return {
              data: null,
              error: {
                name: 'UserAlreadyExists',
                message: 'Email ya existe. Por favor haz login.',
                status: 400
              } as any
            }
          }
        } else if (authResult.data.user && authResult.data.session) {
          // User already exists and got logged in automatically
          return {
            data: null,
            error: {
              name: 'UserAlreadyExists',
              message: 'Email ya existe. Por favor haz login.',
              status: 400
            } as any
          }
        }

        return authResult
      },
      undefined, // No caching for auth operations
      0
    )
  }

  async signIn(email: string, password: string): Promise<ServiceResponse<AuthResponse>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.signInWithPassword({
          email,
          password
        })

        // Si hay error en result.error, moverlo a result.data.error para mantener consistencia
        if (result.error && !result.data.error) {
          return {
            data: {
              user: result.data.user,
              session: result.data.session,
              error: result.error
            },
            error: null
          }
        }

        return result
      },
      undefined, // No caching for auth operations
      0
    )
  }

  async signOut(): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.signOut()
        
        // Clear all caches on sign out
        this.cache.clear()

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for auth operations
      0
    )
  }

  async resetPassword(email: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`
        })

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for auth operations
      0
    )
  }

  async updatePassword(newPassword: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        // Check current session first
        const session = await this.client.auth.getSession()
        
        if (!session.data.session) {
          return {
            data: null,
            error: {
              message: 'No hay sesión activa. El enlace puede haber expirado.',
              code: 'NO_SESSION'
            }
          }
        }

        // Direct call without timeout - let Supabase handle it naturally
        const result = await this.client.auth.updateUser({
          password: newPassword
        })

        return {
          data: !result.error,
          error: result.error
        }
      },
      undefined, // No caching for auth operations
      0
    )
  }

  // Profile Methods
  async getProfile(userId?: string): Promise<ServiceResponse<UserProfile>> {
    const targetUserId = userId || (await this.getCurrentUser()).data?.id

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    const cacheKey = `profile:${targetUserId}`

    return this.executeQuery(
      async () => {
        return this.client
          .from('user_profiles')
          .select('*')
          .eq('id', targetUserId)
          .single()
      },
      cacheKey,
      10 * 60 * 1000 // 10 minutes cache for profiles
    )
  }

  async updateProfile(
    data: UpdateProfileData,
    userId?: string
  ): Promise<ServiceResponse<UserProfile>> {
    const targetUserId = userId || (await this.getCurrentUser()).data?.id

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        const updateData: TablesUpdate<'user_profiles'> = {
          ...data,
          updated_at: new Date().toISOString()
        }

        const result = await this.client
          .from('user_profiles')
          .update(updateData)
          .eq('id', targetUserId)
          .select()
          .single()

        // Clear profile cache
        this.clearCache(`profile:${targetUserId}`)

        return result
      },
      undefined, // No caching for mutations
      0
    )
  }

  async deleteProfile(userId?: string): Promise<ServiceResponse<boolean>> {
    const targetUserId = userId || (await this.getCurrentUser()).data?.id

    if (!targetUserId) {
      return {
        data: null,
        error: {
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        },
        success: false
      }
    }

    return this.executeQuery(
      async () => {
        // First delete the profile
        const profileResult = await this.client
          .from('user_profiles')
          .delete()
          .eq('id', targetUserId)

        if (profileResult.error) return profileResult

        // Then delete the auth user
        const authResult = await this.client.auth.admin.deleteUser(targetUserId)

        // Clear all caches
        this.cache.clear()

        return { data: !authResult.error, error: authResult.error }
      },
      undefined, // No caching for mutations
      0
    )
  }

  // Session and User Methods
  async getCurrentUser(): Promise<ServiceResponse<User>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.getUser()
        return result
      },
      'current_user',
      1 * 60 * 1000 // 1 minute cache for current user
    )
  }

  async getCurrentSession(): Promise<ServiceResponse<Session>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.getSession()
        return result
      },
      'current_session',
      1 * 60 * 1000 // 1 minute cache for current session
    )
  }

  async getUserRole(userId?: string): Promise<ServiceResponse<string>> {
    const targetUserId = userId || (await this.getCurrentUser()).data?.id

    if (!targetUserId) {
      return {
        data: 'anonymous',
        error: null,
        success: true
      }
    }

    const cacheKey = `user_role:${targetUserId}`

    return this.executeQuery(
      async () => {
        try {
          // Try to use RPC function first
          const result = await this.client.rpc('get_current_user_role')
          return { data: result.data || 'customer', error: result.error }
        } catch (rpcError) {
          // Fallback: Query user_profiles table directly
          console.warn('RPC function get_current_user_role failed, using fallback:', rpcError)
          
          const fallbackResult = await this.client
            .from('user_profiles')
            .select('role')
            .eq('id', targetUserId)
            .single()

          if (fallbackResult.error) {
            // Final fallback: return customer role
            console.warn('Fallback profile query failed, defaulting to customer role:', fallbackResult.error)
            return { data: 'customer', error: null }
          }

          return { data: fallbackResult.data?.role || 'customer', error: null }
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache for user roles
    )
  }

  // Admin Methods
  async isAdmin(userId?: string): Promise<ServiceResponse<boolean>> {
    const targetUserId = userId || (await this.getCurrentUser()).data?.id

    if (!targetUserId) {
      return {
        data: false,
        error: null,
        success: true
      }
    }

    const cacheKey = `is_admin:${targetUserId}`

    return this.executeQuery(
      async () => {
        try {
          // Try to use RPC function first
          const result = await this.client.rpc('is_admin')
          return { data: result.data || false, error: result.error }
        } catch (rpcError) {
          // Fallback: Query user_profiles table directly
          console.warn('RPC function is_admin failed, using fallback:', rpcError)
          
          const fallbackResult = await this.client
            .from('user_profiles')
            .select('role')
            .eq('id', targetUserId)
            .single()

          if (fallbackResult.error) {
            // Final fallback: return false
            console.warn('Fallback admin check failed, defaulting to false:', fallbackResult.error)
            return { data: false, error: null }
          }

          return { data: fallbackResult.data?.role === 'admin', error: null }
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache for admin checks
    )
  }

  async isAdminOrLogistics(userId?: string): Promise<ServiceResponse<boolean>> {
    const targetUserId = userId || (await this.getCurrentUser()).data?.id

    if (!targetUserId) {
      return {
        data: false,
        error: null,
        success: true
      }
    }

    const cacheKey = `is_admin_or_logistics:${targetUserId}`

    return this.executeQuery(
      async () => {
        try {
          // Try to use RPC function first
          const result = await this.client.rpc('is_admin_or_logistics')
          return { data: result.data || false, error: result.error }
        } catch (rpcError) {
          // Fallback: Query user_profiles table directly
          console.warn('RPC function is_admin_or_logistics failed, using fallback:', rpcError)
          
          const fallbackResult = await this.client
            .from('user_profiles')
            .select('role')
            .eq('id', targetUserId)
            .single()

          if (fallbackResult.error) {
            // Final fallback: return false
            console.warn('Fallback admin/logistics check failed, defaulting to false:', fallbackResult.error)
            return { data: false, error: null }
          }

          const role = fallbackResult.data?.role
          return { data: role === 'admin' || role === 'logistics', error: null }
        }
      },
      cacheKey,
      5 * 60 * 1000 // 5 minutes cache for role checks
    )
  }

  // Email Methods
  async updateEmail(newEmail: string): Promise<ServiceResponse<boolean>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.updateUser({
          email: newEmail
        })

        return { data: !result.error, error: result.error }
      },
      undefined, // No caching for auth operations
      0
    )
  }

  async confirmEmail(token: string): Promise<ServiceResponse<AuthResponse>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.verifyOtp({
          token_hash: token,
          type: 'email'
        })

        return { data: result, error: null }
      },
      undefined, // No caching for auth operations
      0
    )
  }

  // Utility Methods
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    return this.client.auth.onAuthStateChange(callback)
  }

  async refreshSession(): Promise<ServiceResponse<AuthResponse>> {
    return this.executeQuery(
      async () => {
        const result = await this.client.auth.refreshSession()
        
        // Clear user-related caches on refresh
        this.clearCache('current_user')
        this.clearCache('current_session')
        this.clearCache('user_role:')
        this.clearCache('is_admin:')
        this.clearCache('is_admin_or_logistics:')

        return { data: result, error: null }
      },
      undefined, // No caching for auth operations
      0
    )
  }

  // Cache management
  clearUserCache(userId?: string): void {
    if (userId) {
      this.clearCache(`profile:${userId}`)
      this.clearCache(`user_role:${userId}`)
      this.clearCache(`is_admin:${userId}`)
      this.clearCache(`is_admin_or_logistics:${userId}`)
    } else {
      this.clearCache('current_user')
      this.clearCache('current_session')
      this.clearCache('profile:')
      this.clearCache('user_role:')
      this.clearCache('is_admin:')
      this.clearCache('is_admin_or_logistics:')
    }
  }
}

// Export singleton instance
export const userService = new UserService()