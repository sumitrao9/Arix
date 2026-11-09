import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Standalone web preview config for the renderer (no Electron)
export default defineConfig({
  root: 'src/renderer',
  plugins: [react()],
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src')
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    strictPort: true,
    allowedHosts: 'all'
  },
  build: {
    outDir: resolve('dist/web'),
    emptyOutDir: true
  },
  define: {
    // Stub electron-specific globals for browser preview
    'process.env.NODE_ENV': JSON.stringify('development')
  },
  optimizeDeps: {
    exclude: ['better-sqlite3', 'node-pty', 'electron', 'electron-log', 'electron-store']
  }
})
