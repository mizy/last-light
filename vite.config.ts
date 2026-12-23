import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'LAST_LIGHT_')
  return {
    base: mode === 'production' ? '/last-light/' : '/',
    cacheDir: env.LAST_LIGHT_CACHE || 'node_modules/.vite-last-light',
    build: { outDir: env.LAST_LIGHT_OUTPUT || 'dist' },
    plugins: [react(), {
      name: 'last-light-offline',
      apply: 'build',
      generateBundle(_, bundle) {
        const files = Object.keys(bundle).filter(file => /\.(js|css)$/.test(file))
        this.emitFile({ type: 'asset', fileName: 'precache.js', source: `self.gameFiles = ${JSON.stringify(files)}` })
      },
    }],
  }
})
