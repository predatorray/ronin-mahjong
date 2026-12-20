import { test, expect } from '@playwright/test';
import { autoPlay, startLocal } from './helpers';

test.describe('single player vs real bots', () => {
  test('a full east-only game reaches the final standings', async ({ page }) => {
    test.setTimeout(420_000);
    await startLocal(page, { rules: { length: 'east' } });
    await autoPlay(
      page,
      async () => {
        if (await page.getByTestId('final-dialog').isVisible()) return true;
        const ok = page.getByTestId('result-ok');
        if (await ok.isVisible()) await ok.click().catch(() => {});
        return false;
      },
      400_000,
    );
    await expect(page.getByTestId('final-rank-1')).toBeVisible();
    const sum = await page.evaluate(() => window.__ronin!.state.final!.reduce((a, f) => a + f.points, 0));
    expect(Math.abs(sum)).toBeLessThan(0.05);
    const rejected = await page.evaluate(() => window.__ronin!.state.rejected.map((r) => r.reason));
    expect(rejected.filter((r) => /bad|no yaku|invalid|audit/.test(r))).toEqual([]);
    await page.getByTestId('final-home').click();
    await expect(page.getByTestId('play-local')).toBeVisible();
  });
});
