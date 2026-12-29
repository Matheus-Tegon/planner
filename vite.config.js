import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const pkg = JSON.parse(readFileSync('package.json'))
export default defineConfig({
  plugins: [vue()],
  base: './',
  build: { target: ['safari17', 'chrome123'] },
  define: {
    __APP_VERSION__: JSON.stringify(process.env.APP_VERSION || pkg.version),
    // No GitHub Actions vem preenchido sozinho: "usuario/repositorio".
    __REPO__: JSON.stringify(process.env.GITHUB_REPOSITORY || '')
  }
})
