import { create } from 'zustand'
import type { ToastData, ToastType } from '../components/ui/Toast'

interface ToastState {
  toasts: ToastData[]
}

interface ToastActions {
  addToast: (toast: Omit<ToastData, 'id'>) => string
  removeToast: (id: string) => void
  clearAllToasts: () => void
  
  // Convenience methods
  showSuccess: (title: string, message?: string, options?: Partial<ToastData>) => string
  showError: (title: string, message?: string, options?: Partial<ToastData>) => string
  showWarning: (title: string, message?: string, options?: Partial<ToastData>) => string
  showInfo: (title: string, message?: string, options?: Partial<ToastData>) => string
}

type ToastStore = ToastState & ToastActions

const generateId = () => Math.random().toString(36).substring(2, 9)

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],

  addToast: (toastData) => {
    const id = generateId()
    const toast: ToastData = {
      id,
      duration: 5000, // Default 5 seconds
      ...toastData
    }

    set(state => ({
      toasts: [...state.toasts, toast]
    }))

    return id
  },

  removeToast: (id) => {
    set(state => ({
      toasts: state.toasts.filter(toast => toast.id !== id)
    }))
  },

  clearAllToasts: () => {
    set({ toasts: [] })
  },

  showSuccess: (title, message, options = {}) => {
    return get().addToast({
      type: 'success',
      title,
      message,
      ...options
    })
  },

  showError: (title, message, options = {}) => {
    return get().addToast({
      type: 'error',
      title,
      message,
      duration: 7000, // Errors stay longer
      ...options
    })
  },

  showWarning: (title, message, options = {}) => {
    return get().addToast({
      type: 'warning',
      title,
      message,
      duration: 6000,
      ...options
    })
  },

  showInfo: (title, message, options = {}) => {
    return get().addToast({
      type: 'info',
      title,
      message,
      ...options
    })
  }
}))

// Hook for easier usage
export const useToast = () => {
  const { 
    addToast, 
    removeToast, 
    clearAllToasts,
    showSuccess,
    showError,
    showWarning,
    showInfo
  } = useToastStore()

  return {
    toast: addToast,
    success: showSuccess,
    error: showError,
    warning: showWarning,
    info: showInfo,
    remove: removeToast,
    clear: clearAllToasts
  }
}