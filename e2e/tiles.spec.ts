import { test, expect, Page } from '@playwright/test';
import { discardTile, startLocal } from './helpers';

/** every <img> under the selector has loaded with real pixels */
async function allLoaded(page: Page, selector: string) {
  return page.locator(`${selector} img`).evaluateAll((imgs) =>
    imgs.length > 0 && imgs.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0),
  );
}

test.describe('tile artwork (FluffyStuff, CC0)', () => {
  test('hand, dora and backs render from the vendored SVGs with the right faces', async ({ page }) => {
    await startLocal(page, {
      bots: 'tsumogiri',
      wall: { hands: ['0m55p123s1234567z', '13579m13579p135s', '2468m2468p2468s1z', '13579s11223344z'], live: '9m', dora: '9s' },
    });
    await expect(page.getByTestId('action-bar')).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => allLoaded(page, '[data-testid=my-hand]')).toBe(true);
    await expect.poll(() => allLoaded(page, '[data-testid=dora]')).toBe(true);
    await expect.poll(() => allLoaded(page, '[data-testid=hand-2]')).toBe(true);

    const faces = await page
      .locator('[data-testid=my-hand] [data-face]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-face')));
    expect(faces).toEqual(
      expect.arrayContaining(['Man5-Dora', 'Pin5', 'Sou1', 'Ton', 'Nan', 'Shaa', 'Pei', 'Haku', 'Hatsu', 'Chun', 'Man9']),
    );
    // opponents' concealed tiles show the back, never a face
    const opp = await page.locator('[data-testid=hand-2] [data-face]').evaluateAll((els) => els.map((e) => e.getAttribute('data-face')));
    expect(opp.length).toBe(13);
    expect(new Set(opp)).toEqual(new Set(['Back']));
    await expect(page.locator('[data-testid=hand-2] img').first()).toHaveAttribute('src', /tile_back/);
  });

  test('dora tiles shine; the indicators and red fives that are not dora do not', async ({ page }) => {
    await startLocal(page, {
      bots: 'tsumogiri',
      wall: { hands: ['0m0p55p123s123467z', '13579m13579p135s', '2468m2468p2468s1z', '13579s11223344z'], live: '9m', dora: '4p' },
    });
    await expect(page.getByTestId('action-bar')).toBeVisible({ timeout: 30_000 });
    const shining = await page
      .locator('[data-testid=my-hand] [data-dora]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-face')));
    expect(shining.sort()).toEqual(['Pin5', 'Pin5', 'Pin5-Dora']);
    await expect(page.locator('[data-testid=dora] [data-dora]')).toHaveCount(0);

    // discards on the table keep the shine
    await discardTile(page, '0p');
    await expect(page.locator('[data-testid=pond-0] [data-face="Pin5-Dora"]')).toHaveAttribute('data-dora', 'true');
  });

  test('the black tile style can be chosen in Settings', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-settings').click();
    await page.getByTestId('tile-style-black').click();
    await expect(page.getByTestId('tile-style-black')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('panel-close').click();
    await startLocal(page, { bots: 'tsumogiri' });
    await expect(page.getByTestId('action-bar')).toBeVisible({ timeout: 30_000 });
    const tile = page.locator('[data-testid=my-hand] [data-tile-style]').first();
    await expect(tile).toHaveAttribute('data-tile-style', 'black');
    await expect(tile.locator('img').first()).toHaveAttribute('src', /black/);
    await expect.poll(() => allLoaded(page, '[data-testid=my-hand]')).toBe(true);
  });
});
