import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { userService, analyticsService } from '../services'
import { supabase } from '../services/supabase'
import type { User, Session } from '@supabase/supabase-js'
import type { Tables, AuthResponse, CreateProfileData, UpdateProfileData } from '../services'

type UserProfile = Tables<'user_profiles'>

interface UserState {
  user: User | null
  profile: UserProfile | null
  session: Session | null
  isLoading: boolean
  isInitialized: boolean
  error: string | null
  role: string
  pendingConfirmationEmail: string | null
}

interface UserActions {
  initialize: () => Promise<void>
  signUp: (email: string, password: string, profileData: CreateProfileData) => Promise<boolean>
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  updateProfile: (data: UpdateProfileData) => Promise<boolean>
  updateEmail: (newEmail: string) => Promise<boolean>
  updatePassword: (newPassword: string) => Promise<boolean>
  resetPassword: (email: string) => Promise<boolean>
  resendConfirmationEmail: (email: string) => Promise<boolean>
  refreshSession: () => Promise<void>
  clearError: () => void
}

interface UserGetters {
  isAuthenticated: () => boolean
  isAdmin: () => boolean
  isAdminOrLogistics: () => boolean
  getDisplayName: () => string
  getInitials: () => string
  hasRole: (role: string) => boolean
}

type UserStore = UserState & UserActions & UserGetters


export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      profile: null,
      session: null,
      isLoading: false,
      isInitialized: false,
      error: null,
      role: 'anonymous',
      pendingConfirmationEmail: null,

      // Actions
      initialize: async () => {
        const currentState = get()
        
        // Prevent multiple simultaneous initializations
        if (currentState.isInitialized || currentState.isLoading) {
          return
        }

        set({ isLoading: true, error: null })

        try {
          // Get current session
          const sessionResult = await userService.getCurrentSession()
          const userResult = await userService.getCurrentUser()

          if (sessionResult.success && userResult.success && userResult.data) {
            const user = userResult.data
            const session = sessionResult.data

            // Get profile
            const profileResult = await userService.getProfile(user.id)
            const roleResult = await userService.getUserRole(user.id)

            set({
              user,
              session,
              profile: profileResult.data,
              role: roleResult.data || 'customer',
              isLoading: false,
              isInitialized: true,
              error: null
            })

            // Update analytics with user info
            try {
              await analyticsService.updateSession({
                user_id: user.id
              })
            } catch (error) {
              console.error('Analytics update failed:', error)
            }
          } else {
            set({
              user: null,
              session: null,
              profile: null,
              role: 'anonymous',
              isLoading: false,
              isInitialized: true,
              error: null
            })
          }

          // Set up auth state change listener
          userService.onAuthStateChange(async (event, session) => {
            const currentState = get()

            // Throttle auth state changes to prevent rapid updates
            if (currentState.isLoading) {
              return
            }

            if (event === 'SIGNED_IN' && session?.user) {
              const profileResult = await userService.getProfile(session.user.id)
              const roleResult = await userService.getUserRole(session.user.id)
              
              set({
                user: session.user,
                session,
                profile: profileResult.data,
                role: roleResult.data || 'customer',
                error: null
              })

              // Update analytics
              try {
                await analyticsService.updateSession({
                  user_id: session.user.id
                })
              } catch (error) {
                console.error('Analytics update failed:', error)
              }
            } else if (event === 'SIGNED_OUT') {
              set({
                user: null,
                session: null,
                profile: null,
                role: 'anonymous',
                error: null
              })

              // End analytics session
              try {
                await analyticsService.endSession()
              } catch (error) {
                console.error('Analytics session end failed:', error)
              }
            } else if (event === 'TOKEN_REFRESHED' && session) {
              set({
                session,
                error: null
              })
            }
          })
        } catch (error) {
          set({
            user: null,
            session: null,
            profile: null,
            role: 'anonymous',
            isLoading: false,
            isInitialized: true,
            error: 'Error al inicializar sesión'
          })
        }
      },

      signUp: async (email: string, password: string, profileData: CreateProfileData) => {
        set({ isLoading: true, error: null })

        try {
          const result = await userService.signUp(email, password, profileData)

          if (!result.success || !result.data) {
            set({
              error: result.error?.message || 'Error al registrar usuario',
              isLoading: false
            })
            return false
          }

          const authResponse = result.data

          if (authResponse.error) {
            set({
              error: authResponse.error.message,
              isLoading: false
            })
            return false
          }

          if (authResponse.user && authResponse.session) {
            const profileResult = await userService.getProfile(authResponse.user.id)
            const roleResult = await userService.getUserRole(authResponse.user.id)

            set({
              user: authResponse.user,
              session: authResponse.session,
              profile: profileResult.data,
              role: roleResult.data || 'customer',
              isLoading: false,
              error: null
            })

            // Update analytics
            await analyticsService.updateSession({
              user_id: authResponse.user.id
            })
          } else {
            set({
              isLoading: false,
              error: null // Successful signup but needs email confirmation
            })
          }

          return true
        } catch (error) {
          console.error('Signup error:', error)
          set({
            error: 'Error al registrar usuario',
            isLoading: false
          })
          return false
        }
      },

      signIn: async (email: string, password: string) => {
        set({ isLoading: true, error: null })

        try {
          const result = await userService.signIn(email, password)

          if (!result.success || !result.data) {
            set({
              error: result.error?.message || 'Error al iniciar sesión',
              isLoading: false
            })
            return false
          }

          const authResponse = result.data

          if (authResponse.error) {
            // Manejar específicamente el error de email no confirmado
            const errorCode = (authResponse.error as any)?.code
            const errorMessage = authResponse.error.message
            
            if (errorCode === 'email_not_confirmed' || 
                errorMessage?.includes('email_not_confirmed') || 
                errorMessage?.includes('Email not confirmed')) {
              set({
                error: 'EMAIL_NOT_CONFIRMED',
                isLoading: false,
                pendingConfirmationEmail: email
              })
            } else {
              set({
                error: authResponse.error.message,
                isLoading: false
              })
            }
            return false
          }

          if (authResponse.user && authResponse.session) {
            const profileResult = await userService.getProfile(authResponse.user.id)
            const roleResult = await userService.getUserRole(authResponse.user.id)

            set({
              user: authResponse.user,
              session: authResponse.session,
              profile: profileResult.data,
              role: roleResult.data || 'customer',
              isLoading: false,
              error: null
            })

            // Update analytics
            try {
              await analyticsService.updateSession({
                user_id: authResponse.user.id
              })
            } catch (analyticsError) {
              console.error('Analytics update failed:', analyticsError)
            }
            
            return true
          }

          set({
            error: 'Error al iniciar sesión',
            isLoading: false
          })
          return false
        } catch (error) {
          set({
            error: 'Error al iniciar sesión',
            isLoading: false
          })
          return false
        }
      },

      signOut: async () => {
        set({ isLoading: true })

        try {
          await userService.signOut()
          
          set({
            user: null,
            session: null,
            profile: null,
            role: 'anonymous',
            isLoading: false,
            error: null
          })

          // End analytics session
          await analyticsService.endSession()
        } catch (error) {
          console.error('Signout error:', error)
          set({
            error: 'Error al cerrar sesión',
            isLoading: false
          })
        }
      },

      updateProfile: async (data: UpdateProfileData) => {
        const currentUser = get().user
        if (!currentUser) {
          set({ error: 'Usuario no autenticado' })
          return false
        }

        set({ isLoading: true, error: null })

        try {
          const result = await userService.updateProfile(data, currentUser.id)

          if (!result.success) {
            set({
              error: result.error?.message || 'Error al actualizar perfil',
              isLoading: false
            })
            return false
          }

          set({
            profile: result.data,
            isLoading: false,
            error: null
          })

          return true
        } catch (error) {
          console.error('Update profile error:', error)
          set({
            error: 'Error al actualizar perfil',
            isLoading: false
          })
          return false
        }
      },

      updateEmail: async (newEmail: string) => {
        set({ isLoading: true, error: null })

        try {
          const result = await userService.updateEmail(newEmail)

          if (!result.success) {
            set({
              error: result.error?.message || 'Error al actualizar email',
              isLoading: false
            })
            return false
          }

          set({
            isLoading: false,
            error: null
          })

          return true
        } catch (error) {
          console.error('Update email error:', error)
          set({
            error: 'Error al actualizar email',
            isLoading: false
          })
          return false
        }
      },

      updatePassword: async (newPassword: string) => {
        try {
          const result = await userService.updatePassword(newPassword)

          if (!result.success) {
            return false
          }

          return true
        } catch (error) {
          console.error('Update password error:', error)
          return false
        }
      },

      resetPassword: async (email: string) => {
        set({ isLoading: true, error: null })

        try {
          const result = await userService.resetPassword(email)

          if (!result.success) {
            set({
              error: result.error?.message || 'Error al enviar email de recuperación',
              isLoading: false
            })
            return false
          }

          set({
            isLoading: false,
            error: null
          })

          return true
        } catch (error) {
          console.error('Reset password error:', error)
          set({
            error: 'Error al enviar email de recuperación',
            isLoading: false
          })
          return false
        }
      },

      resendConfirmationEmail: async (email: string) => {
        set({ isLoading: true, error: null })

        try {
          // Usar la función de Supabase para reenviar confirmación
          const { error } = await supabase.auth.resend({
            type: 'signup',
            email: email,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/confirm`
            }
          })

          if (error) {
            set({
              error: error.message || 'Error al reenviar email de confirmación',
              isLoading: false
            })
            return false
          }

          set({
            isLoading: false,
            error: null
          })

          return true
        } catch (error) {
          console.error('Resend confirmation error:', error)
          set({
            error: 'Error al reenviar email de confirmación',
            isLoading: false
          })
          return false
        }
      },

      refreshSession: async () => {
        set({ isLoading: true })

        try {
          const result = await userService.refreshSession()

          if (result.success && result.data?.session) {
            const session = result.data.session
            const user = result.data.user

            if (user) {
              const profileResult = await userService.getProfile(user.id)
              const roleResult = await userService.getUserRole(user.id)

              set({
                user,
                session,
                profile: profileResult.data,
                role: roleResult.data || 'customer',
                isLoading: false,
                error: null
              })
            }
          } else {
            set({
              user: null,
              session: null,
              profile: null,
              role: 'anonymous',
              isLoading: false,
              error: null
            })
          }
        } catch (error) {
          console.error('Refresh session error:', error)
          set({
            error: 'Error al actualizar sesión',
            isLoading: false
          })
        }
      },

      clearError: () => {
        set({ error: null })
      },

      // Getters
      isAuthenticated: () => {
        const { user, session } = get()
        // Only check if user and session exist, don't depend on role
        // Role can fail to load due to RLS but user might still be authenticated
        return !!(user && session && user.id)
      },

      isAdmin: () => {
        const { role, user } = get()
        // Hardcoded admin UUID as fallback when role fails to load
        return role === 'admin' || user?.id === '93ab6459-f06f-4047-8b48-fa2a8e2d9a92'
      },

      isAdminOrLogistics: () => {
        const { role, user } = get()
        // Hardcoded admin UUID as fallback when role fails to load
        return role === 'admin' || role === 'logistics' || user?.id === '93ab6459-f06f-4047-8b48-fa2a8e2d9a92'
      },

      getDisplayName: () => {
        const { profile, user } = get()
        
        if (profile) {
          return `${profile.first_name} ${profile.last_name}`.trim()
        }
        
        if (user?.user_metadata?.first_name && user?.user_metadata?.last_name) {
          return `${user.user_metadata.first_name} ${user.user_metadata.last_name}`.trim()
        }
        
        return user?.email?.split('@')[0] || 'Usuario'
      },

      getInitials: () => {
        const { profile, user } = get()
        
        if (profile) {
          const firstInitial = profile.first_name?.[0] || ''
          const lastInitial = profile.last_name?.[0] || ''
          return (firstInitial + lastInitial).toUpperCase()
        }
        
        if (user?.user_metadata?.first_name && user?.user_metadata?.last_name) {
          const firstInitial = user.user_metadata.first_name[0] || ''
          const lastInitial = user.user_metadata.last_name[0] || ''
          return (firstInitial + lastInitial).toUpperCase()
        }
        
        return user?.email?.[0]?.toUpperCase() || 'U'
      },

      hasRole: (role: string) => {
        return get().role === role
      }
    }),
    {
      name: 'compuoptica-user',
      storage: createJSONStorage(() => sessionStorage), // Session storage for security
      partialize: (state) => ({
        // Persist essential session data including session for auth continuity
        user: state.user ? {
          id: state.user.id,
          email: state.user.email,
          user_metadata: state.user.user_metadata
        } : null,
        session: state.session ? {
          access_token: state.session.access_token,
          refresh_token: state.session.refresh_token,
          expires_at: state.session.expires_at,
          expires_in: state.session.expires_in,
          token_type: state.session.token_type
        } : null,
        profile: state.profile,
        role: state.role,
        isInitialized: state.isInitialized
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Only set isInitialized flag after rehydration, don't auto-initialize
          // Let components control initialization manually to prevent race conditions
        }
      }
    }
  )
)