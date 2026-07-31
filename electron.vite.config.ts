import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        external: ['sitemapper']
      }
    }
  },
  preload: {},
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()],
    // Pre-bundle ALL renderer dependencies on first Vite start so it never
    // triggers a mid-session "optimized dependencies changed → reloading" blank screen.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react-hot-toast',
        'zustand',
        'zustand/middleware',
        'lucide-react',
        'react-colorful',
        'dockview-react'
      ]
    }
  }
})
