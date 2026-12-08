import { createHash } from 'node:crypto'
import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { gateMaterial } from './src/internalPath.js'

function internalGate(mode) {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const raw = String(process.env.INTERNAL_PATH || fileEnv.INTERNAL_PATH || '').trim()
  const material = gateMaterial(raw)
  if (raw && !material) {
    console.warn('[internal] INTERNAL_PATH diabaikan. Gunakan satu segmen, 16–64 karakter, huruf kecil dan angka, dan wajib mengandung huruf serta angka.')
  }
  if (!material) return ''
  return createHash('sha256').update(material, 'utf8').digest('hex')
}

export default defineConfig(({ command, mode }) => ({
  base: command === 'build' ? '/MCI-Peduli-Kendal/' : '/',
  define: {
    __INTERNAL_GATE__: JSON.stringify(internalGate(mode)),
  },
  plugins: [
    vue(),
    tailwindcss(),
    {
      name: 'github-pages-spa-fallback',
      closeBundle() {
        const dist = resolve('dist')
        copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
      },
    },
  ],
}))
