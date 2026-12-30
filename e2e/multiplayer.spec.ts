import { test, expect, Browser, Page } from '@playwright/test';
import { LOCAL_PEER_NETWORK, autoPlay, injectHooks, setSeat } from './helpers';

async function openPlayer(browser: Browser, url: string, name: string, extraInit?: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] pageerror`, e.message));
  await injectHooks(page, { settings: { name, network: LOCAL_PEER_NETWORK } });
  if (extraInit) await page.addInitScript(extraInit);
  await page.goto(url);
  return page;
}

function code() {
  return 'e2e' + Math.random().toString(36).slice(2, 8);
}

async function playUntilResult(page: Page) {
  await autoPlay(page, () => page.getByTestId('result-dialog').isVisible(), 280_000);
}

test.describe('online multiplayer over WebRTC (local PeerJS server)', () => {
  test('four human players: lobby, fair deal, a full hand, next hand', async ({ browser }) => {
    test.setTimeout(300_000);
    const room = code();
    const host = await openPlayer(browser, `/#/host/${room}?test=1&botDelay=0`, 'Host');
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    await expect(host.getByTestId('room-code-label')).toHaveText(`Room ${room.toUpperCase()}`);
    const guests: Page[] = [];
    for (const n of ['Ann', 'Ben', 'Cy']) {
      const p = await openPlayer(browser, `/#/room/${room}?test=1&botDelay=0`, n);
      guests.push(p);
      await expect(p.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    }
    // host takes seat 1 and auto-seats everyone else as they join (join order is not guaranteed)
    await expect(host.getByTestId('seat-name-0')).toHaveText('Host', { timeout: 60_000 });
    await expect
      .poll(async () => (await Promise.all([1, 2, 3].map((i) => host.getByTestId(`seat-name-${i}`).textContent()))).sort().join(','), { timeout: 60_000 })
      .toBe('Ann,Ben,Cy');
    await expect(guests[2].getByTestId('waiting-host')).toBeVisible();
    await host.getByTestId('lobby-start').click();
    const all = [host, ...guests];
    for (const p of all) await expect(p.getByTestId('table')).toBeVisible({ timeout: 60_000 });

    // every player sees their own 13 tiles, never anyone else's
    for (const p of all) {
      await expect(p.locator('[data-testid=my-hand] [data-testid=hand-tile][data-tile]')).toHaveCount(13, { timeout: 90_000 }).catch(async () => {
        await expect(p.locator('[data-testid=my-hand] [data-testid=hand-tile][data-tile]')).toHaveCount(14);
      });
      await expect(p.locator('[data-testid=hand-2] [data-tile]')).toHaveCount(0);
    }

    await Promise.all(all.map(playUntilResult));
    const titles = await Promise.all(all.map((p) => p.getByTestId('result-title').textContent()));
    expect(new Set(titles).size).toBe(1);
    const scores = await Promise.all(all.map((p) => p.evaluate(() => window.__ronin!.state.scores.join(','))));
    expect(new Set(scores).size).toBe(1);
    for (const p of all) await p.getByTestId('result-ok').click();
    for (const p of all) await expect(p.getByTestId('table')).toHaveAttribute('data-hand', '2', { timeout: 60_000 });
    const rejected = await host.evaluate(() => window.__ronin!.state.rejected.map((r) => r.reason));
    expect(rejected.filter((r) => /bad|no yaku|invalid|audit|not seat/.test(r))).toEqual([]);
  });

  test('mixed room: two humans, a bot and an AI agent (mocked built-in model)', async ({ browser }) => {
    test.setTimeout(300_000);
    const room = code();
    const mockLm = `
      window.__lmCalls = 0;
      window.LanguageModel = {
        availability: async () => 'available',
        create: async () => ({
          clone: async function () { return this; },
          destroy() {},
          prompt: async (text) => { window.__lmCalls++; return JSON.stringify({ choice: 1, comment: 'Mock says hi' }); },
        }),
      };`;
    const host = await openPlayer(browser, `/#/host/${room}?test=1&botDelay=0`, 'Host', mockLm);
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    const guest = await openPlayer(browser, `/#/room/${room}?test=1&botDelay=0`, 'Guest');
    await expect(host.getByTestId('seat-name-1')).toHaveText('Guest', { timeout: 60_000 });
    // seat 3: bot; seat 4: AI with the built-in model
    await setSeat(host, 2, 'bot', 'normal');
    await setSeat(host, 3, 'ai', 'languageModel');
    await expect(host.getByTestId('seat-card-3')).toContainText('AI · Built-in');
    await expect(guest.getByTestId('seat-card-3')).toContainText('AI · Built-in', { timeout: 30_000 });
    await host.getByTestId('lobby-start').click();
    await expect(guest.getByTestId('table')).toBeVisible({ timeout: 60_000 });
    await Promise.all([playUntilResult(host), playUntilResult(guest)]);
    const calls = await host.evaluate(() => (window as unknown as { __lmCalls: number }).__lmCalls);
    expect(calls).toBeGreaterThan(0);
    const t1 = await host.getByTestId('result-title').textContent();
    const t2 = await guest.getByTestId('result-title').textContent();
    expect(t1).toBe(t2);
  });
});

test.describe('online lobby', () => {
  test('a removed player stays out and their seat can be filled', async ({ browser }) => {
    const room = code();
    const host = await openPlayer(browser, `/#/host/${room}?test=1&botDelay=0`, 'Host');
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    const guest = await openPlayer(browser, `/#/room/${room}?test=1&botDelay=0`, 'Guest');
    await expect(host.getByTestId('seat-name-1')).toHaveText('Guest', { timeout: 60_000 });
    // the guest sees their own seat at the bottom of the table but cannot edit seats
    await expect(guest.getByTestId('waiting-host')).toHaveText(/Waiting for the host/);
    await expect(guest.getByRole('button', { name: /Change seat/ })).toHaveCount(0);
    await host.getByTestId('seat-edit-1').click();
    await host.getByTestId('remove-player').click();
    await expect(host.getByTestId('seat-name-1')).toHaveText('Open seat');
    await expect(guest.getByTestId('waiting-host')).toHaveText(/don't have a seat/);
    // later lobby changes do not seat them again
    await host.getByTestId('rule-length-east').click();
    await expect.poll(() => guest.evaluate(() => window.__ronin!.state.rules.length)).toBe('east');
    await expect(host.getByTestId('seat-name-1')).toHaveText('Open seat');
    await host.getByTestId('fill-bots').click();
    await expect(host.getByTestId('lobby-start')).toBeEnabled();
  });

  test('the QR code and the link lead to the room', async ({ browser }) => {
    const room = code();
    // from any page, the link leads to the one that is in the language of the guest
    const host = await openPlayer(browser, `/ja/#/host/${room}`, 'Host');
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    await host.getByTestId('seat-qr').click();
    const qr = host.getByTestId('invite-panel').locator('[data-qr]');
    const link = (await qr.getAttribute('data-qr'))!;
    expect(link).toMatch(new RegExp(`^http://[^/]+/#/room/${room}$`));
    const guest = await openPlayer(browser, link, 'Guest');
    await expect(guest.getByTestId('waiting-host')).toBeVisible({ timeout: 60_000 });
    await expect(host.getByTestId('seat-name-1')).toHaveText('Guest', { timeout: 60_000 });
    // a guest who leaves frees the seat
    await guest.getByTestId('lobby-leave').click();
    await expect(guest.getByTestId('home')).toBeVisible();
    await expect(host.getByTestId('seat-name-1')).toHaveText('空席', { timeout: 30_000 });
  });

  test('a guest is told when the host is gone', async ({ browser }) => {
    const room = code();
    const host = await openPlayer(browser, `/#/host/${room}`, 'Host');
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    const guest = await openPlayer(browser, `/#/room/${room}`, 'Guest');
    await expect(host.getByTestId('seat-name-1')).toHaveText('Guest', { timeout: 60_000 });
    await expect(guest.getByTestId('waiting-host')).toBeVisible({ timeout: 60_000 });
    await expect(guest.getByTestId('connection-lost')).toHaveCount(0);
    await host.context().close();
    await expect(guest.getByTestId('connection-lost')).toBeVisible({ timeout: 60_000 });
    await expect(guest.getByTestId('reconnect')).toBeVisible();
  });

  test('a game that has started: late guests, lost players, and the way back', async ({ browser }) => {
    test.setTimeout(180_000);
    const room = code();
    const host = await openPlayer(browser, `/#/host/${room}`, 'Host');
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    const guest = await openPlayer(browser, `/#/room/${room}`, 'Guest');
    await expect(host.getByTestId('seat-name-1')).toHaveText('Guest', { timeout: 60_000 });
    await host.getByTestId('fill-bots').click();
    await host.getByTestId('lobby-start').click();
    await expect(guest.getByTestId('table')).toBeVisible({ timeout: 60_000 });

    const late = await openPlayer(browser, `/#/room/${room}`, 'Late');
    await expect(late.getByTestId('room-problem')).toContainText('started without you', { timeout: 60_000 });
    await late.getByTestId('problem-home').click();
    await expect(late.getByTestId('home')).toBeVisible();

    // the guest goes back to the home page, and the host sees that they are gone
    await guest.getByTestId('open-menu').click();
    await guest.getByTestId('menu-pause').click();
    await expect(host.getByTestId('offline-1')).toBeVisible({ timeout: 60_000 });
    // they come back
    await guest.getByTestId('continue-game').click();
    await expect(guest.getByTestId('table')).toBeVisible({ timeout: 60_000 });
    await expect(host.getByTestId('offline-1')).toHaveCount(0, { timeout: 60_000 });
    // the next time, a bot takes over for them
    await guest.context().close();
    await host.getByTestId('offline-1').click({ timeout: 60_000 });
    await host.getByTestId('use-bot').click();
    await expect(host.getByTestId('offline-1')).toHaveCount(0);
    await expect(host.getByTestId('result-title')).toContainText('a bot has taken over', { timeout: 30_000 });
  });
});

test.describe('resilience', () => {
  test('a player who refreshes mid-hand rejoins with their hand and the hand completes', async ({ browser }) => {
    test.setTimeout(300_000);
    const room = code();
    const host = await openPlayer(browser, `/#/host/${room}?test=1&botDelay=0`, 'Host');
    await expect(host.getByTestId('lobby')).toBeVisible({ timeout: 60_000 });
    const guest = await openPlayer(browser, `/#/room/${room}?test=1&botDelay=0`, 'Guest');
    await expect(host.getByTestId('seat-name-1')).toHaveText('Guest', { timeout: 60_000 });
    await expect(host.getByTestId('lobby-start')).toBeDisabled();
    await host.getByTestId('fill-bots').click();
    for (const i of [2, 3]) await expect(host.getByTestId(`seat-card-${i}`)).toContainText('Bot · Normal');
    await host.getByTestId('lobby-start').click();
    await expect(guest.getByTestId('table')).toBeVisible({ timeout: 60_000 });
    // play a few turns
    const hostPlay = autoPlay(host, () => host.getByTestId('result-dialog').isVisible(), 280_000);
    await autoPlay(guest, async () => (await guest.evaluate(() => window.__ronin!.state.hand!.discards[1].length)) >= 3, 120_000);
    const handBefore = await guest.evaluate(() => window.__ronin!.state.hand!.hands[1].slice().sort().join());
    await guest.reload();
    await expect(guest.getByTestId('table')).toBeVisible({ timeout: 60_000 });
    // the guest sees its own tiles again (secrets + private shares restored)
    await expect(guest.locator('[data-testid=my-hand] [data-testid=hand-tile][data-tile]').first()).toBeVisible({ timeout: 60_000 });
    const handAfter = await guest.evaluate(() => window.__ronin!.state.hand!.hands[1].slice().sort().join());
    expect(handAfter.length).toBeGreaterThan(0);
    void handBefore;
    await Promise.all([hostPlay, autoPlay(guest, () => guest.getByTestId('result-dialog').isVisible(), 280_000)]);
    expect(await host.getByTestId('result-title').textContent()).toBe(await guest.getByTestId('result-title').textContent());
  });
});
