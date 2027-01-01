/** Writes the service worker (sw.js) with the list of all files of the build. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Only the browser, the phone or other sites read these; the game does not need them. The guides
 * (site/) are for reading in the browser.
 */
const NOT_STORED = /^(sw\.js|manifest\.webmanifest|sitemap\.xml|social-preview\.png|apple-touch-icon\.png|icons\/.*|(.*\/)?(how-to-play|yaku|scoring|rules)\/index\.html)$/;

export function serviceWorker(): Plugin {
  let outDir = '';
  return {
    name: 'ronin-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    // after everything is written, the files from public/ included
    closeBundle() {
      const core: Record<string, string> = {};
      const music: Record<string, string> = {};
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => relative(outDir, join(f.parentPath, f.name)).split(sep).join('/'))
        .filter((path) => !NOT_STORED.test(path))
        .sort();
      for (const path of files) {
        const hash = createHash('sha256').update(readFileSync(join(outDir, path))).digest('hex').slice(0, 12);
        if (path.startsWith('music/')) music[path] = hash;
        else core[path.replace(/(^|\/)index\.html$/, '$1')] = hash;
      }
      const source = readFileSync(join(import.meta.dirname, 'sw.js'), 'utf8');
      writeFileSync(join(outDir, 'sw.js'), source.replace('= __FILES__;', () => `= ${JSON.stringify({ core, music })};`));
    },
  };
}
