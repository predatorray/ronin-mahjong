import { test, expect } from '@playwright/test';
import { startLocal, injectHooks } from './helpers';

// Visual smoke checks; screenshots go to test-results/ for manual review.
test('screens: lobby, win result, phone layout', async ({ page, browser }) => {
  await injectHooks(page, {});
  await page.goto('/#/local?test=1');
  await expect(page.getByTestId('lobby')).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/lobby.png', fullPage: true });

  const p2 = await browser.newPage();
  await startLocal(p2, {
    bots: 'tsumogiri',
    wall: { hands: ['123m456m789m23p55s', '13579m13579p135s', '2468m2468p2468s1z', '13579s11223344z'], live: '7z9s9s4p', dora: '3p', ura: '4s' },
  });
  await p2.getByTestId('action-riichi').click();
  await p2.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]').click();
  await p2.getByTestId('action-ron').click({ timeout: 30_000 });
  await expect(p2.getByTestId('result-dialog')).toBeVisible();
  await p2.waitForTimeout(600);
  await p2.screenshot({ path: 'test-results/screens/result.png' });

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await startLocal(phone, { bots: 'tsumogiri' });
  await expect(phone.getByTestId('action-bar')).toBeVisible({ timeout: 30_000 });
  await phone.screenshot({ path: 'test-results/screens/phone.png' });
  const box = await phone.getByTestId('table').boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390);
});
