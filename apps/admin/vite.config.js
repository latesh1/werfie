import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from "path"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: 'localhost',
    port: 5174,
    allowedHosts: ['werfie.ai', 'localhost', '127.0.0.1', '.werfie.ai', '192.168.1.103'],
    proxy: {
       '/api': {
         target: 'http://127.0.0.1:3012',
         changeOrigin: true,
       }
    }
  },
})
