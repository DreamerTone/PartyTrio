import { defineConfig } from 'vite'
export default defineConfig({
  optimizeDeps: { include: ['three/addons/utils/BufferGeometryUtils.js'] },
  worker: { format: 'es' },
  base: '/PartyTrio/',
  build: { assetsDir: 'party-assets', chunkSizeWarningLimit: 900 },
})
