import { defineConfig } from 'vitest/config'

/**
 * Unit tests cover the kernel, the runtime simulator and the plugin.
 * Browser behaviour is covered by the Playwright suite in 'e2e'.
 */
export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.spec.ts', 'apps/*/test/**/*.spec.ts'],
    environment: 'node',
    reporters: 'default',
  },
})
