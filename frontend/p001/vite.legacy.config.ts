import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

/** Build Vue island for simulated legacy SSR page → Spring static. */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env': JSON.stringify({ NODE_ENV: 'production' }),
    // F-029: never default operator credentials into the legacy island bundle.
    'import.meta.env.VITE_API_USER': JSON.stringify(process.env.VITE_API_USER || ''),
    'import.meta.env.VITE_API_PASS': JSON.stringify(process.env.VITE_API_PASS || ''),
  },
  build: {
    emptyOutDir: false,
    outDir: fileURLToPath(new URL('../../backend/src/main/resources/static', import.meta.url)),
    lib: {
      entry: fileURLToPath(new URL('./src/legacy-island.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'legacy-island',
    },
    rollupOptions: {
      output: {
        entryFileNames: 'legacy-island.js',
        inlineDynamicImports: true,
      },
    },
  },
})
