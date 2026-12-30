import { Page, expect } from '@playwright/test';
import { buildDeck, WallSpec } from '../src/test-support/rig';
import type { Settings } from '../src/session/settings';

export const LOCAL_PEER_NETWORK = { peerHost: 'localhost', peerPort: 9000, peerPath: '/', peerSecure: false, stun: false };

export interface LocalOptions {
  wall?: WallSpec;
  walls?: Record<number, WallSpec>;
  bots?: 'tsumogiri';
  settings?: Partial<Settings>;
  rules?: Partial<Settings['rules']>;
  start?: boolean;
}

/** Inject test hooks before the app loads. */
export async function injectHooks(page: Page, o: LocalOptions) {
  const rig: Record<number, number[]> = {};
  if (o.wall) rig[1] = buildDeck(o.wall);
  for (const [k, w] of Object.entries(o.walls ?? {})) rig[Number(k)] = buildDeck(w);
  const settings = { botDelayMs: 0, quickDiscard: true, music: false, effects: false, ...o.settings, rules: { turnSeconds: 0, callSeconds: 0, sraBits: 48, ...o.rules } };
  await page.addInitScript(
    ([rig, bots, settings]) => {
      const w = window as unknown as Record<string, unknown>;
      w.__roninRig = rig;
      w.__roninTestBots = bots;
      w.__roninSettings = settings;
    },
    [rig, o.bots ?? null, settings] as const,
  );
}

export async function startLocal(page: Page, o: LocalOptions = {}) {
  await injectHooks(page, o);
  await page.goto('/#/local?test=1&botDelay=0');
  await expect(page.getByTestId('lobby')).toBeVisible();
  if (o.start !== false) {
    await page.getByTestId('lobby-start').click();
    await expect(page.getByTestId('table')).toBeVisible();
  }
}

/** Host: choose who sits in a seat, through the panel of the seat. */
export async function setSeat(page: Page, seat: number, kind: 'bot' | 'ai' | 'open', option?: string) {
  // the QR code in the middle of an open seat is a button of its own
  await page.getByTestId(`seat-edit-${seat}`).click({ position: { x: 20, y: 60 } });
  const kindButton = page.getByTestId(`seat-kind-${kind}`);
  await kindButton.click();
  await expect(kindButton).toHaveAttribute('aria-checked', 'true');
  if (option) {
    const b = page.getByTestId(`${kind === 'ai' ? 'seat-provider' : 'seat-level'}-${option}`);
    await b.click();
    await expect(b).toHaveAttribute('aria-checked', 'true');
  }
  await page.getByTestId('seat-done').click();
  await expect(page.getByTestId('seat-panel')).toHaveCount(0);
}

export const turnBar = (page: Page) => page.locator('[data-testid=action-bar][data-kind=turn]');
export const callBar = (page: Page) => page.locator('[data-testid=action-bar][data-kind=call]');

/** Discard the drawn tile (or the right-most tile after a call). */
export async function tsumogiri(page: Page) {
  await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
  const drawn = page.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]');
  if (await drawn.count()) await drawn.click();
  else await page.locator('[data-testid=my-hand] [data-testid=hand-tile]').last().click();
}

export async function discardTile(page: Page, label: string) {
  await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
  await page.locator(`[data-testid=my-hand] [data-testid=hand-tile][data-tile="${label}"]`).first().click();
}

/** Keep discarding drawn tiles and passing calls until `done` resolves true. */
export async function autoPlay(page: Page, done: () => Promise<boolean>, timeoutMs = 240_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await done()) return;
    if (await turnBar(page).isVisible()) {
      const drawn = page.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]');
      if (await drawn.count()) await drawn.click({ timeout: 2000 }).catch(() => {});
      else await page.locator('[data-testid=my-hand] [data-testid=hand-tile]').last().click({ timeout: 2000 }).catch(() => {});
    } else if (await callBar(page).isVisible()) {
      await page.getByTestId('action-pass').click({ timeout: 2000 }).catch(() => {});
    } else {
      await page.waitForTimeout(50);
    }
  }
  throw new Error('autoPlay: condition not reached');
}

export async function gameState<T>(page: Page, fn: string): Promise<T> {
  return page.evaluate(`(() => { const s = window.__ronin.state; return (${fn})(s); })()`) as Promise<T>;
}
