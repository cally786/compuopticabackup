import { useEffect } from 'react'
import { stockReservationService } from '../services/StockReservationService'

/**
 * Hook para limpiar reservas de stock automáticamente
 * Se ejecuta cuando el usuario:
 * - Cierra la pestaña
 * - Navega a otra página
 * - Refresca la página
 */
export const useStockReservationCleanup = () => {
  useEffect(() => {
    const cleanup = async () => {
      try {
        const result = await stockReservationService.releaseAllSessionReservations()
        if (result.success) {
          console.log(`🧹 Cleaned up ${result.data} stock reservations`)
        }
      } catch (error) {
        console.error('Error cleaning up stock reservations:', error)
      }
    }

    // Only cleanup when page is about to be completely closed
    const handleBeforeUnload = () => {
      // This runs when user closes browser tab/window or navigates away
      cleanup()
    }

    // More conservative visibility change - only after extended absence  
    let hiddenTimestamp = 0
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenTimestamp = Date.now()
      } else if (document.visibilityState === 'visible' && hiddenTimestamp > 0) {
        const hiddenDuration = Date.now() - hiddenTimestamp
        // Only cleanup if hidden for more than 10 minutes (user probably left)
        if (hiddenDuration > 10 * 60 * 1000) {
          console.log('🕒 Page was hidden for > 10 minutes, cleaning up reservations...')
          cleanup()
        }
        hiddenTimestamp = 0
      }
    }

    // Event listeners - much more conservative
    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Note: Automatic cleanup is now triggered only on specific payment events
    // No periodic cleanup needed

    // Cleanup al desmontar el hook (only when app unmounts)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])
}