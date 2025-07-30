import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      usePolling: true, // ✅ Necesario para Docker
      interval: 100     // ✅ Polling cada 100ms (más rápido)
    },
    hmr: {
      host: '0.0.0.0',   // ✅ HMR para Docker
      port: 5173
    }
  }
})
