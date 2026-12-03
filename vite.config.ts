import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// BE khi chạy dev; chỉ dùng cho proxy của dev server, không vào bản build
const devBackend = process.env.VITE_DEV_BACKEND || 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // Khi VITE_API_BASE_URL/VITE_WS_URL để rỗng, FE gọi cùng origin -> chuyển /api và /ws sang BE
    proxy: {
      '/api': { target: devBackend, changeOrigin: true },
      '/ws': { target: devBackend, changeOrigin: true, ws: true },
    },
  },
})
