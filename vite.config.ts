import { defineConfig } from 'vitest/config';
import { serviceWorker } from './tools/service-worker-plugin.ts';

export default defineConfig({
  // Absolute base: deep routes such as /space must still find /assets/*.
  base: '/',
  plugins: [serviceWorker()],
  build: {
    // Hashed file names are what make long-lived caching safe.
    assetsInlineLimit: 0,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
