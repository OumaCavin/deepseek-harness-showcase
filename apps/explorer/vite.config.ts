import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * The explorer is a static single page application.
 *
 * The base path is relative so the same build works on GitHub Pages, on a
 * preview server and behind any reverse proxy.
 */
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@dsh-showcase/cordis-lite': fileURLToPath(new URL('../../packages/cordis-lite/src/index.ts', import.meta.url)),
      '@dsh-showcase/dsh-runtime-sim': fileURLToPath(new URL('../../packages/dsh-runtime-sim/src/index.ts', import.meta.url)),
      '@dsh-showcase/dsh-plugin-inspector': fileURLToPath(new URL('../../packages/dsh-plugin-inspector/src/index.ts', import.meta.url)),
    },
  },
  server: {
    fs: {
      allow: ['../..'],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
})
