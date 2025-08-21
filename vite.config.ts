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
    // Bind to all interfaces for flexibility (Docker/WSL/local)
    host: '0.0.0.0',
    port: 5173,
    watch: {
      usePolling: true, // ✅ Necesario para Docker
      interval: 100     // ✅ Polling cada 100ms (más rápido)
    },
    hmr: {
      // Use browser-friendly host to fix WS connection errors in local browsers
      host: 'localhost',
      port: 5173
    }
  }
})
