import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))
const narinoSrc = path.resolve(root, 'src/shop/narino/store')

/** Hosts válidos detrás de Nginx (prod) o en LAN (dev). */
const allowedHosts = [
  'localhost',
  '127.0.0.1',
  'vos-ia.com',
  'www.vos-ia.com',
  '.vos-ia.com',
  'vos-ai.arandano.shop',
  '.arandano.shop',
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@narino': narinoSrc,
      react: path.resolve(root, 'node_modules/react'),
      'react-dom': path.resolve(root, 'node_modules/react-dom'),
      'react-router-dom': path.resolve(root, 'node_modules/react-router-dom'),
    },
    dedupe: ['react', 'react-dom', 'react-router-dom'],
  },
  server: {
    /** Permite abrir el dev server por IP de red (ej. http://192.168.x.x:5173). */
    host: true,
    port: 5173,
    strictPort: true,
    /** HMR estable en localhost (evita origin_mismatch / WS rotos en Safari). */
    hmr: {
      host: 'localhost',
      protocol: 'ws',
      clientPort: 5173,
    },
    allowedHosts,
    /**
     * Mismo origen que el front: evita CORS al usar IP LAN en lugar de localhost.
     * getApiBase() en dev usa `${origin}/dev-api` si no hay VITE_API_URL.
     */
    proxy: {
      '/dev-api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/dev-api/, ''),
      },
      /** Callback de Google OAuth: mismo origen que el login (localhost:5173). */
      '/auth/google': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    allowedHosts,
  },
})
