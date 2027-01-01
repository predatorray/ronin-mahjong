/** The build for itch.io, in a frame from another site as there. */
import { execFileSync } from 'node:child_process';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from '@playwright/test';
import express from 'express';
import { LOCAL_PEER_NETWORK, injectHooks } from './helpers';

const SITE = 'https://example.com/ronin/';

const servers: Server[] = [];
const serve = async (app: express.Express) => {
  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  servers.push(server);
  return (server.address() as AddressInfo).port;
};
let url: string;

// one worker, so that it is built only once
test.describe.configure({ mode: 'default' });

test.beforeAll(async ({}, info) => {
  const dir = info.outputPath('itch');
  execFileSync('npx', ['vite', 'build', '--mode', 'itch', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error'], { env: { ...process.env, SITE_URL: SITE } });
  // a file host: it knows files, but no folders
  const files = await serve(express().use('/html/123', express.static(dir, { index: false, redirect: false })));
  const frame = `<body style="margin:0"><iframe src="http://127.0.0.1:${files}/html/123/index.html" allow="autoplay; fullscreen" style="border:0;width:100vw;height:100vh"></iframe>`;
  url = `http://localhost:${await serve(express().get('/', (_req, res) => void res.send(frame)))}/`;
});
test.afterAll(() => {
  for (const s of servers) {
    s.close();
    s.closeAllConnections();
  }
});

test('it is the game alone, and nothing it asks for is missing', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', (r) => r.status() >= 400 && missing.push(r.url()));
  page.on('pageerror', (e) => missing.push(e.message));
  await page.goto(url);
  const game = page.frameLocator('iframe');
  await expect(game.getByTestId('play-local')).toContainText('Play vs bots');
  await expect(game.locator('#about')).toHaveCount(0);
  await game.getByTestId('language-select').click();
  await game.getByRole('menuitemradio', { name: '日本語' }).click();
  await expect(game.getByTestId('play-local')).toContainText('ボットと対局');
  // the guides are on the site
  await page.context().route(`${SITE}**`, (route) => route.fulfill({ body: 'guide' }));
  const guide = page.waitForEvent('popup');
  await game.getByTestId('open-guides').click();
  await expect(await guide).toHaveURL(`${SITE}ja/how-to-play/`);
  await game.getByTestId('play-local').click();
  await game.getByTestId('lobby-start').click();
  await expect(game.getByTestId('table')).toBeVisible();
  expect(await page.frames()[1].evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  expect(missing).toEqual([]);
});

test('invitations lead to the site', async ({ page }) => {
  await injectHooks(page, { settings: { network: LOCAL_PEER_NETWORK } });
  await page.goto(url);
  const game = page.frameLocator('iframe');
  await game.getByTestId('host-room').click();
  await game.getByTestId('seat-qr').first().click({ timeout: 60_000 });
  await expect(game.getByTestId('invite-panel').locator('[data-qr]')).toHaveAttribute('data-qr', new RegExp(`^${SITE}#/room/[a-z0-9]{6}$`));
});

test.describe('on a phone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' });

  test('it does not offer to be installed', async ({ page }) => {
    await page.goto(url);
    const game = page.frameLocator('iframe');
    await expect(game.getByTestId('play-local')).toBeVisible();
    await expect(game.getByTestId('open-install')).toHaveCount(0);
  });
});
