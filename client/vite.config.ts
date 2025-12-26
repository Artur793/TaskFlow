// vite.config.ts

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    watch: {
      usePolling: true,
      interval: 1000,
    },
    proxy: {
      '/api': {
        target: 'http://server:5000', 
        changeOrigin: true,
        // Fügen Sie diese rewrite-Regel hinzu
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})