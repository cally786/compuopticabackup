import React from 'react'
import { useToastStore } from '../../stores'
import { ToastContainer } from './Toast'

export const GlobalNotifications: React.FC = () => {
  const { toasts, removeToast } = useToastStore()

  return (
    <ToastContainer 
      toasts={toasts}
      onClose={removeToast}
    />
  )
}