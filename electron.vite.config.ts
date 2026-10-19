import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        external: ['sitemapper']
      }
    }
  },
  // BrowserWindow uses webPreferences.sandbox: true (src/main/index.ts), so the
  // preload script runs in Electron's sandboxed loader, which can only require()
  // Electron/Node builtins — not npm packages. Bundle @electron-toolkit/preload
  // in instead of externalizing it, or window.electron/api/arix never attach and
  // every ipcRenderer.invoke() call silently no-ops via optional chaining.
  preload: {
    plugins: [externalizeDepsPlugin({ exclude: ['@electron-toolkit/preload'] })]
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()],
    // Pre-bundle ALL renderer dependencies on first Vite start so it never
    // triggers a mid-session "optimized dependencies changed -> reloading" blank screen.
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
    },
    build: {
      rollupOptions: {
        plugins: [
          visualizer({
            filename: 'dist/stats.html',
            open: false,
            gzipSize: true,
            brotliSize: true
          })
        ]
      }
    }
  }
})
