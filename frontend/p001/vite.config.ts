import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')
  const apiProxy = env.VITE_API_PROXY || process.env.VITE_API_PROXY || 'http://127.0.0.1:8084'
  // F-029: production builds never bake credentials — even if .env.local exists.
  // Local `vite` (mode=development) may use .env.local. Product doors use nginx auth_basic.
  const isProd = mode === 'production'
  const apiUser = isProd ? '' : env.VITE_API_USER || process.env.VITE_API_USER || ''
  const apiPass = isProd ? '' : env.VITE_API_PASS || process.env.VITE_API_PASS || ''
  const mtxUser = isProd ? '' : env.VITE_MEDIAMTX_USER || process.env.VITE_MEDIAMTX_USER || ''
  const mtxPass = isProd ? '' : env.VITE_MEDIAMTX_PASS || process.env.VITE_MEDIAMTX_PASS || ''

  return {
    plugins: [vue()],
    define: {
      'import.meta.env.VITE_API_USER': JSON.stringify(apiUser),
      'import.meta.env.VITE_API_PASS': JSON.stringify(apiPass),
      'import.meta.env.VITE_MEDIAMTX_BASE': JSON.stringify(
        env.VITE_MEDIAMTX_BASE || process.env.VITE_MEDIAMTX_BASE || '/mtx',
      ),
      'import.meta.env.VITE_MEDIAMTX_USER': JSON.stringify(mtxUser),
      'import.meta.env.VITE_MEDIAMTX_PASS': JSON.stringify(mtxPass),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      proxy: {
        // Default demo API :8084 (sch_p005_demo). Override: VITE_API_PROXY=http://127.0.0.1:8082
        '/api': {
          target: apiProxy,
          changeOrigin: true,
        },
        '/legacy': {
          target: apiProxy,
          changeOrigin: true,
        },
        '/legacy-island.js': {
          target: apiProxy,
          changeOrigin: true,
        },
        // Same-origin WHEP to avoid mixed-content / self-signed TLS from the Vite page.
        '/mtx': {
          target: 'https://127.0.0.1:8443',
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/mtx/, ''),
        },
      },
    },
  }
})
