import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Standalone Vite build & dev configuration for the separate UDYAMINI Super Admin Console
 * (deployed independently at admin.udyamini.in).
 */
function standaloneAdminHtmlPlugin() {
  return {
    name: 'udyamini-standalone-admin-html',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url && !req.url.includes('.') && !req.url.startsWith('/@') && !req.url.startsWith('/src')) {
          req.url = '/admin.html'
        }
        next()
      })
    },
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist-admin')
      const builtHtml = path.join(outDir, 'admin.html')
      const targetIndex = path.join(outDir, 'index.html')
      if (fs.existsSync(builtHtml)) {
        fs.copyFileSync(builtHtml, targetIndex)
        fs.unlinkSync(builtHtml)
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), standaloneAdminHtmlPlugin()],
  build: {
    outDir: 'dist-admin',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(process.cwd(), 'admin.html'),
    },
  },
  optimizeDeps: {
    entries: ['admin.html'],
  },
})
