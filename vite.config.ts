/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { serviceWorker } from './pwa/plugin.ts';

// GitHub Pages serves the app from /<repo>/; override with BASE_PATH for other hosts.
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  plugins: [react(), serviceWorker()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    // keep tile artwork as separate, cacheable files instead of data: URIs in the JS bundle
    assetsInlineLimit: (file: string) => (file.includes('/assets/tiles/') ? false : undefined),
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    testTimeout: 60_000,
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/game/**', 'src/protocol/**', 'src/net/**', 'src/session/**', 'src/bots/**', 'src/ai/**'],
      // mesh.ts needs real WebRTC and is covered by the Playwright multiplayer tests
      exclude: ['**/*.test.ts', 'src/net/mesh.ts'],
      reporter: ['text-summary', 'html'],
    },
  },
});
