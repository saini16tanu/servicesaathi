import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Any request to /api goes to our Express server on port 5001.
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
})
