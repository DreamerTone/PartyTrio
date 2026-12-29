import { defineConfig } from 'vite'
export default defineConfig({
  worker: { format: 'es' },
  base: '/PartyTrio/',
  build: { assetsDir: 'party-assets', chunkSizeWarningLimit: 900 },
})
