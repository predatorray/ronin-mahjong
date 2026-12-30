/** The service worker, with the real build under a sub-path as on GitHub Pages. */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { Page, expect, test as base } from '@playwright/test';
import express from 'express';

interface Site {
  url: string;
  /** the served files, which a test may change */
  dir: string;
  /** paths that were asked for */
  requests: string[];
  /** take requests, but never answer */
  hang: boolean;
  stop(): Promise<void>;
}

const test = base.extend<{ site: Site }, { build: string }>({
  build: [
    async ({}, use, info) => {
      const dir = join(info.project.outputDir, `site-${info.workerIndex}`);
      execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error']);
      await use(dir);
    },
    { scope: 'worker' },
  ],
  site: async ({ build }, use, info) => {
    const dir = info.outputPath('site');
    cpSync(build, dir, { recursive: true });
    const site: Site = { url: '', dir, requests: [], hang: false, stop: async () => {} };
    const app = express();
    app.use('/ronin-mahjong', (req, _res, next) => (site.requests.push(req.path), site.hang || next()), express.static(dir));
    const server = await new Promise<Server>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    site.url = `http://localhost:${(server.address() as AddressInfo).port}/ronin-mahjong/`;
    site.stop = () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    await use(site);
    if (server.listening) await site.stop();
  },
});

// one worker, so that the site is built only once
test.describe.configure({ mode: 'default' });

const home = (page: Page) => expect(page.getByTestId('play-local')).toBeVisible();
const storedFiles = (page: Page) =>
  page.evaluate(async () => {
    const names = await caches.keys();
    const lists = await Promise.all(names.map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)));
    return lists.flat();
  });
/** everything, the music included */
async function saved(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(async () => (await storedFiles(page)).filter((u) => u.includes('/music/')).length).toBe(5);
}

test('after one visit, the whole game works without a network', async ({ page, site }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(site.url);
  await home(page);
  await saved(page);
  const files = await storedFiles(page);
  expect(files.some((u) => u.includes('social-preview'))).toBe(false);
  await site.stop();

  await page.reload();
  await home(page);
  await page.getByTestId('open-about').click();
  await expect(page.getByTestId('offline-ready')).toBeVisible();
  await page.getByTestId('panel-close').click();
  await page.getByTestId('play-local').click();
  await page.getByTestId('lobby-start').click();
  await expect(page.getByTestId('table')).toBeVisible();
  await expect(page.getByTestId('my-hand').getByTestId('hand-tile').first()).toBeVisible({ timeout: 30_000 });
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src));
  expect(broken).toEqual([]);
  // the game goes on after it was closed
  await page.goto('about:blank');
  await page.goto(site.url);
  await expect(page.getByTestId('continue-game')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the pages in other languages and the calculator work offline as well', async ({ page, site }) => {
  await page.goto(`${site.url}ja/`);
  await home(page);
  await saved(page);
  const files = await storedFiles(page);
  expect(files.some((u) => u.includes('/yaku/'))).toBe(false);
  await site.stop();
  await page.reload();
  await expect(page.getByTestId('play-local')).toContainText('ボットと対局');
  await page.goto(`${site.url}calculator/`);
  await expect(page.getByTestId('calculator-page')).toBeVisible();
});

test('a network that does not answer does not keep the player waiting', async ({ page, site }) => {
  await page.goto(site.url);
  await home(page);
  await saved(page);
  site.hang = true;
  await page.reload();
  await home(page);
});

test('audio is served in parts, as Safari wants it', async ({ page, site }) => {
  await page.goto(site.url);
  await home(page);
  await saved(page);
  await site.stop();
  const get = (range?: string) =>
    page.evaluate(async (range) => {
      const r = await fetch('./music/dojo.m4a', { headers: range ? { range } : {} });
      return { status: r.status, range: r.headers.get('content-range'), type: r.headers.get('content-type'), bytes: [...new Uint8Array(await r.arrayBuffer())] };
    }, range);
  const file = [...readFileSync(join(site.dir, 'music/dojo.m4a'))];
  const size = file.length;
  const whole = await get();
  expect(whole.status).toBe(200);
  expect(whole.bytes.length).toBe(size);
  expect(await get('bytes=0-1')).toMatchObject({ status: 206, range: `bytes 0-1/${size}`, type: expect.stringContaining('audio/'), bytes: file.slice(0, 2) });
  expect(await get('bytes=-3')).toMatchObject({ status: 206, range: `bytes ${size - 3}-${size - 1}/${size}`, bytes: file.slice(-3) });
  expect((await get(`bytes=${size - 4}-`)).bytes).toEqual(file.slice(-4));
  expect((await get(`bytes=${size}-`)).status).toBe(416);
});

test('an update shows at once, downloads only what changed, and tidies up later', async ({ page, site, context }) => {
  await page.goto(site.url);
  await home(page);
  await saved(page);
  const before = await storedFiles(page);

  // deploy: another page, and one other file
  const html = join(site.dir, 'index.html');
  writeFileSync(html, readFileSync(html, 'utf8').replace('<html lang="en">', '<html lang="en" data-version="2">'));
  const sw = join(site.dir, 'sw.js');
  const files = JSON.parse(/= (\{.*\});/.exec(readFileSync(sw, 'utf8'))![1]) as { core: Record<string, string> };
  let code = readFileSync(sw, 'utf8');
  for (const path of ['', 'sounds/tap.wav']) code = code.replace(`"${path}":"${files.core[path]}"`, `"${path}":"changed00000"`);
  writeFileSync(sw, code);

  site.requests.length = 0;
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-version', '2');
  await expect.poll(async () => (await storedFiles(page)).filter((u) => u.endsWith('changed00000')).length).toBe(2);
  // the old version keeps its files as long as it is open
  expect(await storedFiles(page)).toEqual(expect.arrayContaining(before));
  expect([...new Set(site.requests)].sort()).toEqual(['/', '/sounds/tap.wav', '/sw.js']);

  await page.close();
  const next = await context.newPage();
  await next.goto(site.url);
  await home(next);
  await expect.poll(async () => (await storedFiles(next)).length).toBe(before.length);
});

test('a browser without service workers plays as before', async ({ page, site }) => {
  await page.addInitScript(() => delete (Navigator.prototype as { serviceWorker?: unknown }).serviceWorker);
  await page.goto(site.url);
  await home(page);
  expect(await page.evaluate(() => 'serviceWorker' in navigator)).toBe(false);
  await page.getByTestId('play-local').click();
  await page.getByTestId('lobby-start').click();
  await expect(page.getByTestId('table')).toBeVisible();
});
