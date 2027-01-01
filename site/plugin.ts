/**
 * Makes the site around the game: index.html for each language, the calculator, the guides and the
 * sitemap. In development the pages are written when they are asked for.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { Site, sitePage, sitemap, upFrom } from './html';
import { LANGS, PAGES, isApp, pagePath } from './pages';

const TILES = 'src/assets/tiles/regular';

interface Options {
  /** where the site is, with a slash at the end */
  url: string;
  /** no pages around the game and no text below it, for a build that is not the site */
  gameOnly?: boolean;
}

export function site({ url, gameOnly }: Options): Plugin {
  let root = '';
  let outDir = '';
  if (!url.endsWith('/')) throw new Error(`the address of the site has to end with a slash: ${url}`);

  /** `path` is where the page is, because the CSS in it needs an address that starts there */
  const siteFor = (path: string, index: string, tile: Site['tile']): Site => {
    const app = PAGES.some((page) => isApp(page) && LANGS.some((lang) => pagePath(page, lang) === path));
    const css = readFileSync(join(import.meta.dirname, 'site.css'), 'utf8').replace(/\/\*[^]*?\*\//g, '').replace(/\s*\n\s*/g, '');
    const analytics = /<!-- Google Tag Manager -->[^]*<!-- End Google Tag Manager -->/.exec(index);
    if (!analytics) throw new Error('index.html has no tag manager');
    // the pages with the game have a <base>
    return { url, css: css.replace('%FRONT%', (app ? './' : upFrom(path)) + tile('Front')), analytics: analytics[0], tile, gameOnly };
  };
  const all = PAGES.flatMap((page) => LANGS.map((lang) => ({ page, lang, path: pagePath(page, lang) }))).filter((p) => !gameOnly || !p.path);

  return {
    name: 'ronin-site',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },

    configureServer(server) {
      const tile = (name: string) => `${TILES}/${name}.svg`;
      server.middlewares.use((req, res, next) => {
        const path = decodeURI((req.url ?? '/').split(/[?#]/)[0]).slice(1).replace(/^index\.html$/, '');
        const found = all.find((p) => p.path === path);
        if (!found) return next();
        const index = readFileSync(join(root, 'index.html'), 'utf8');
        const html = sitePage(siteFor(path, index, tile), index, found.page, found.lang);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        if (!isApp(found.page)) return void res.end(html);
        server.transformIndexHtml(`/${path}`, html).then((page) => res.end(page), next);
      });
    },

    // the other files are written by now, except for those from public/ and the service worker
    writeBundle(_, bundle) {
      const files = new Map<string, string>();
      for (const file of Object.values(bundle)) {
        if (file.type === 'asset') for (const name of file.originalFileNames) files.set(name, file.fileName);
      }
      const tile = (name: string) => {
        const file = files.get(`${TILES}/${name}.svg`);
        if (!file) throw new Error(`no picture of the tile ${name}`);
        return file;
      };
      const index = readFileSync(join(outDir, 'index.html'), 'utf8');
      for (const { page, lang, path } of all) {
        const file = join(outDir, path, 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, sitePage(siteFor(path, index, tile), index, page, lang));
      }
      if (!gameOnly) writeFileSync(join(outDir, 'sitemap.xml'), sitemap(siteFor('', index, tile)));
    },
  };
}
