
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function injectPwaBuildId() {
  let serviceWorkerPath

  return {
    name: 'autodash-pwa-build-id',
    apply: 'build',
    configResolved(config) {
      serviceWorkerPath = resolve(config.root, config.build.outDir, 'sw.js')
    },
    writeBundle(_outputOptions, bundle) {
      const buildId = createHash('sha256')
        .update(Object.keys(bundle).sort().join('\n'))
        .digest('hex')
        .slice(0, 12)
      const serviceWorker = readFileSync(serviceWorkerPath, 'utf8')
      const marker = '__AUTODASH_BUILD_ID__'

      if (!serviceWorker.includes(marker)) {
        throw new Error('No se encontró el marcador de versión del Service Worker.')
      }

      writeFileSync(serviceWorkerPath, serviceWorker.replace(marker, buildId))
    },
  }
}

export default defineConfig({
  base: '/PAECAutoDashWebKACB301/',

  plugins: [react(), injectPwaBuildId()],

  server: {
    host: '0.0.0.0',
    port: 5178,
    strictPort: false,
  },

  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
})
