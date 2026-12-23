import { defineConfig, loadEnv } from 'vite'
import { version } from './package.json'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'LAST_LIGHT_')
  return {
    base: mode === 'production' ? '/last-light/' : '/',
    cacheDir: env.LAST_LIGHT_CACHE || 'node_modules/.vite-last-light',
    build: {
      outDir: env.LAST_LIGHT_OUTPUT || 'dist',
      copyPublicDir: false,
      rollupOptions: { output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
        }
      } }
    },
    plugins: [react(), {
      name: 'last-light-offline',
      apply: 'build',
      async generateBundle(_, bundle) {
        for (const fileName of ['manifest.webmanifest','offline.html','pwa-icon.svg','sw.js']) {
          this.emitFile({ type:'asset', fileName, source:await this.fs.readFile('public/'+fileName) })
        }
        const files = Object.keys(bundle).filter(file => /\.(js|css)$/.test(file))
        this.emitFile({ type: 'asset', fileName: 'precache.js', source: `self.gameVersion = ${JSON.stringify(version)}; self.gameFiles = ${JSON.stringify(files)}` })
      },
    }],
  }
})
