import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { deploymentBase } from './src/lib/deployment-path.js'
import { webSourceBindingPlugin } from './scripts/web-source-binding.mjs'

export default defineConfig({
  base: deploymentBase(process.env.ALLMIIBO_BASE_PATH || '/'),
  plugins: [vue(), webSourceBindingPlugin(fileURLToPath(new URL('.', import.meta.url)))],
  publicDir: 'public',
  resolve: { alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: {
    __VUE_OPTIONS_API__: true,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_I18N_FULL_INSTALL__: true,
    __VUE_I18N_LEGACY_API__: false,
    __INTLIFY_PROD_DEVTOOLS__: false
  },
  build: { target: ['chrome111', 'edge111', 'safari17', 'ios17'], sourcemap: false },
  server: { host: '127.0.0.1', port: 8010, strictPort: true },
  preview: { host: '127.0.0.1', port: 8765, strictPort: true }
})

