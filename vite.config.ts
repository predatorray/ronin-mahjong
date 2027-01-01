/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { serviceWorker } from './pwa/plugin.ts';
import { site } from './site/plugin.ts';

/** Where the site is: search engines and link previews need the whole address. */
const SITE_URL = process.env.SITE_URL ?? 'https://www.predatorray.me/ronin-mahjong/';

// GitHub Pages serves the app from /<repo>/; override with BASE_PATH for other hosts.
// The mode `itch` makes the game alone, for the frame on itch.io (src/embedded.ts).
export default defineConfig(({ mode }) => ({
  base: process.env.BASE_PATH ?? './',
  plugins: mode === 'itch' ? [react(), site({ url: SITE_URL, gameOnly: true })] : [react(), site({ url: SITE_URL }), serviceWorker()],
  define: mode === 'itch' ? { 'import.meta.env.VITE_SITE_URL': JSON.stringify(SITE_URL) } : {},
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    // keep tile artwork as separate, cacheable files instead of data: URIs in the JS bundle
    assetsInlineLimit: (file: string) => (file.includes('/assets/tiles/') ? false : undefined),
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'site/**/*.test.ts'],
    testTimeout: 60_000,
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/game/**', 'src/protocol/**', 'src/net/**', 'src/session/**', 'src/bots/**', 'src/ai/**'],
      // mesh.ts needs real WebRTC and is covered by the Playwright multiplayer tests
      exclude: ['**/*.test.ts', 'src/net/mesh.ts'],
      reporter: ['text-summary', 'html'],
    },
  },
}));
