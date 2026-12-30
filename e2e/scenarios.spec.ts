import { test, expect } from '@playwright/test';
import { autoPlay, callBar, gameState, startLocal, tsumogiri, turnBar, discardTile } from './helpers';
import type { WallSpec } from '../src/test-support/rig';

// Opponent hands with no overlap with the scenario hands below
const B1 = '1234p5678p1234s9s';
const B2 = '99p56789s23456z7z';
const B3 = '1122m3344p5566s7z';
const J1 = '13579m13579p135s';
const J2 = '2468m2468p2468s1z';
const J3 = '13579s11223344z';

const wall = (w: WallSpec) => ({ wall: w, bots: 'tsumogiri' as const });

test.describe('rule scenarios through the UI (rigged wall, real protocol)', () => {
  test('tenhou: Tsumo button on the very first draw', async ({ page }) => {
    await startLocal(page, wall({ hands: ['234m567m234p678s5s', J1, J2, J3], live: '5s' }));
    await expect(page.getByTestId('action-tsumo')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('action-tsumo').click();
    await expect(page.getByTestId('result-dialog')).toBeVisible();
    await expect(page.getByTestId('result-title')).toContainText('wins by self-draw');
    await expect(page.getByTestId('yaku-list')).toContainText('Tenhou');
    await expect(page.getByTestId('result-points')).toContainText('48,000');
  });

  test('riichi then ron with ippatsu', async ({ page }) => {
    await startLocal(page, wall({ hands: ['123m456m789m23p55s', J1, J2, J3], live: '7z9s9s4p', dora: '7s' }));
    await expect(page.getByTestId('action-riichi')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('action-riichi').click();
    await expect(page.getByTestId('action-hint')).toContainText('riichi');
    // only riichi-eligible tiles are clickable; the drawn chun keeps the hand tenpai
    await page.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]').click();
    await expect(page.getByTestId('action-ron')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('action-ron').click();
    await expect(page.getByTestId('result-title')).toContainText('wins off');
    const yaku = page.getByTestId('yaku-list');
    await expect(yaku).toContainText('Double Riichi');
    await expect(yaku).toContainText('Ippatsu');
    await expect(yaku).toContainText('Ittsu');
    await expect(yaku).toContainText('Pinfu');
  });

  test('pon from across, then discard', async ({ page }) => {
    await startLocal(page, wall({ hands: ['55z123m456p789s12p', J1, J2, J3], live: '9m1s5z' }));
    await tsumogiri(page);
    await expect(callBar(page)).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('action-pon-0').click();
    await expect(turnBar(page)).toBeVisible();
    await expect(page.locator('[data-testid=melds-0] [data-meld=pon]')).toHaveCount(1);
    // kuikae: the third copy of the called tile is not offered (we hold none, so every tile is playable)
    await page.locator('[data-testid=my-hand] [data-testid=hand-tile]').first().click();
    await expect.poll(() => gameState<number>(page, '(s) => s.hand.discards[0].length')).toBe(2);
  });

  test('chi from the left player only', async ({ page }) => {
    await startLocal(page, wall({ hands: ['3467899m555666z', B1, B2, B3], live: '8p1p1s2m' }));
    await tsumogiri(page);
    await expect(callBar(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('action-chi-0')).toBeVisible();
    await page.getByTestId('action-chi-0').click();
    await expect(page.locator('[data-testid=melds-0] [data-meld=chi]')).toHaveCount(1);
    await expect(turnBar(page)).toBeVisible();
  });

  test('closed kan draws a replacement tile and flips a new dora', async ({ page }) => {
    await startLocal(page, wall({ hands: ['123m456m789p2s111z', B1, B2, B3], live: '1z', rinshan: '5p', dora: '9s9m' }));
    await expect(page.getByTestId('action-ankan-0')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('action-ankan-0').click();
    await expect(page.locator('[data-testid=melds-0] [data-meld=ankan]')).toHaveCount(1);
    await expect.poll(() => gameState<number>(page, '(s) => s.hand.doraFlipped')).toBe(2);
    await expect(page.locator('[data-testid=dora] [data-tile]')).toHaveCount(2);
    await expect(page.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]')).toHaveAttribute('data-tile', '5p');
  });

  test('nine terminals: abort the hand', async ({ page }) => {
    await startLocal(page, wall({ hands: ['19m19p19s1234z23m5z', J1, J2, '13579s1122z3344p'.replace('3344p', '33z44z')], live: '6p' }));
    await expect(page.getByTestId('action-kyuushu')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('action-kyuushu').click();
    await expect(page.getByTestId('result-title')).toContainText('nine terminals');
  });

  test('furiten: no ron after discarding a winning tile', async ({ page }) => {
    await startLocal(page, wall({ hands: ['123m456m789m23p55s', J1, J2, J3], live: '1p4p9s', dora: '7s' }));
    await expect(page.getByTestId('action-tsumo')).toBeVisible({ timeout: 30_000 });
    await discardTile(page, '1p');
    await expect.poll(() => gameState<number>(page, '(s) => s.hand.discards[2].length'), { timeout: 30_000 }).toBe(1);
    await expect(page.getByTestId('action-ron')).toHaveCount(0);
    await expect.poll(() => gameState<number[]>(page, '(s) => s.hand.missed[0]')).toContain(12); // 4p passed
  });

  test('exhaustive draw, tenpai payments, next hand', async ({ page }) => {
    await startLocal(page, wall({ hands: ['123m456m789m23p55s', J1, J2, J3], dora: '7s' }));
    await autoPlay(page, () => page.getByTestId('result-dialog').isVisible());
    await expect(page.getByTestId('result-title')).toContainText('Exhaustive draw');
    await expect(page.getByTestId('score-changes')).toContainText('+3,000');
    await page.getByTestId('result-ok').click();
    await expect(page.getByTestId('table')).toHaveAttribute('data-hand', '2');
    await expect(page.getByTestId('honba')).toHaveText('1');
  });
});
