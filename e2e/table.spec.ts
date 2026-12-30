import { test, expect, Page } from '@playwright/test';
import { callBar, gameState, injectHooks, startLocal, tsumogiri, turnBar } from './helpers';

const J1 = '13579m13579p135s';
const J2 = '2468m2468p2468s1z';
const J3 = '13579s11223344z';
const READY = '123m456m789m23p55s';

const drawn = (page: Page) => page.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]');
const discards = (page: Page) => gameState<number>(page, '(s) => s.hand.discards[0].length');

test.describe('controls of the table', () => {
  test('the first tap lifts a tile, the second one discards it', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', settings: { quickDiscard: false }, wall: { hands: [READY, J1, J2, J3], live: '7z', dora: '7s' } });
    await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
    const chun = drawn(page);
    await chun.click();
    await expect(chun).toHaveAttribute('data-lifted', 'true');
    await expect(page.getByTestId('action-hint')).toContainText('again');
    expect(await discards(page)).toBe(0);
    // another tile takes its place, and is put down by a click on it only after it was lifted
    const first = page.locator('[data-testid=my-hand] [data-testid=hand-tile]').first();
    await first.click();
    await expect(first).toHaveAttribute('data-lifted', 'true');
    await expect(chun).not.toHaveAttribute('data-lifted', 'true');
    await chun.click();
    await chun.click();
    await expect.poll(() => discards(page)).toBe(1);
    await expect(page.locator('[data-testid=pond-0] [data-face=Chun]')).toHaveCount(1);
  });

  test('swiping a tile up discards it, a short swipe does not', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', settings: { quickDiscard: false }, wall: { hands: [READY, J1, J2, J3], live: '7z', dora: '7s' } });
    await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
    const swipe = async (by: number) => {
      const box = (await drawn(page).boundingBox())!;
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - by, { steps: 5 });
      await page.mouse.up();
    };
    await swipe(25);
    await expect(drawn(page)).toBeVisible();
    await expect(drawn(page)).not.toHaveAttribute('data-lifted', 'true');
    expect(await discards(page)).toBe(0);
    await swipe(140);
    await expect.poll(() => discards(page)).toBe(1);
  });

  test('the keyboard can play', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', settings: { quickDiscard: false }, wall: { hands: [READY, J1, J2, J3], live: '7z', dora: '7s' } });
    await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
    await page.locator('[data-testid=my-hand] [data-testid=hand-tile]').nth(12).focus();
    await page.keyboard.press('ArrowRight');
    await expect(drawn(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => discards(page)).toBe(1);
  });

  test('shows what the hand waits for, and how many are left', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', wall: { hands: [READY, J1, J2, J3], live: '3p', dora: '1p' } });
    await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
    // the drawn tile is what would go; one 1p is the dora indicator
    await expect(page.getByTestId('wait')).toHaveCount(2);
    const left = () => page.getByTestId('wait').evaluateAll((els) => els.map((e) => [e.querySelector('[data-face]')!.getAttribute('data-face'), e.getAttribute('data-left')].join(' ')));
    expect(await left()).toEqual(['Pin1 3', 'Pin4 4']);
    // pointing at a tile shows the hand without it
    await page.locator('[data-testid=my-hand] [data-tile="5s"]').first().hover();
    await expect(page.getByTestId('waits')).toHaveCount(0);
    await page.locator('[data-testid=my-hand] [data-tile="2p"]').hover();
    await expect.poll(left).toEqual(['Pin3 2', 'Sou5 2']);
  });

  test('several ways to call chi are laid out to choose from', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', wall: { hands: ['3467m99p4499s123z', '1234p5678p1234s9s', '11p56789s23456z7z', '1122m3344p5566s7z'], live: '8p1p1s5m' } });
    await tsumogiri(page);
    await expect(callBar(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('action-chi-0')).toHaveCount(0);
    await page.getByTestId('action-chi').click();
    await expect(page.locator('[data-testid^=action-chi-]')).toHaveCount(3);
    await page.getByTestId('action-chi-1').click();
    await expect(page.locator('[data-testid=melds-0] [data-meld=chi]')).toHaveCount(1);
    const faces = await page.locator('[data-testid=melds-0] [data-face]').evaluateAll((els) => els.map((e) => e.getAttribute('data-face')));
    expect(faces.sort()).toEqual(['Man4', 'Man5', 'Man6']);
  });

  test('"No calls" passes on everything but a win', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', wall: { hands: ['55z123m456p789s12p', J1, J2, J3], live: '9m1s5z' } });
    await expect(turnBar(page)).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('aid-noCalls').click();
    await expect(page.getByTestId('aid-noCalls')).toHaveAttribute('aria-checked', 'true');
    await tsumogiri(page);
    // the haku from across could be called, but the next turn comes without a question
    await expect.poll(() => gameState<string>(page, '(s) => [s.hand.step, s.hand.turn, s.hand.discards[2].length].join()'), { timeout: 30_000 }).toBe('turn,0,1');
    await expect(page.locator('[data-testid=melds-0] [data-meld]')).toHaveCount(0);
  });

  test('two players win on the same discard: a page for each', async ({ page }) => {
    await startLocal(page, {
      wall: { hands: ['19m19p19s1234z556z', READY, '234m567m678s23p66s', J3], live: '1p', dora: '9s' },
      settings: { quickDiscard: true },
    });
    await tsumogiri(page);
    await expect(page.getByTestId('result-dialog')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('result-page')).toHaveText('1/2');
    const first = await page.getByTestId('result-title').textContent();
    await expect(page.getByTestId('result-ok')).toHaveText('Next winner');
    await page.getByTestId('result-ok').click();
    await expect(page.getByTestId('result-page')).toHaveText('2/2');
    expect(await page.getByTestId('result-title').textContent()).not.toBe(first);
    await page.getByTestId('result-ok').click();
    await expect(page.getByTestId('table')).toHaveAttribute('data-hand', '2');
  });

  test('the last hand leads to the standings', async ({ page }) => {
    await startLocal(page, { bots: 'tsumogiri', wall: { hands: ['234m567m234p678s5s', J1, J2, J3], live: '5s' }, rules: { startingPoints: 15000 } });
    await page.getByTestId('action-tsumo').click({ timeout: 30_000 });
    // everybody else is below zero
    await expect(page.getByTestId('result-ok')).toHaveText('Final result');
    await page.getByTestId('result-ok').click();
    await expect(page.getByTestId('final-rank-1')).toContainText('63,000');
    await page.getByTestId('final-home').click();
    await expect(page.getByTestId('home')).toBeVisible();
  });
});

test.describe('leaving and coming back', () => {
  test('a game against bots continues where it was left, also after a reload', async ({ page }) => {
    await injectHooks(page, {});
    await page.goto('/#/local');
    await page.getByTestId('lobby-start').click();
    await tsumogiri(page);
    await expect(page.locator('[data-testid=pond-0] [data-tile]')).toHaveCount(1, { timeout: 30_000 });
    const hand = (sel: string) => page.locator(`[data-testid=${sel}] [data-face]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-face')));
    const before = await hand('pond-0');
    // the bots play on until this player is asked again
    await expect(page.getByTestId('action-bar')).toBeVisible({ timeout: 30_000 });
    const mine = await hand('my-hand');

    await page.getByTestId('open-menu').click();
    await page.getByTestId('menu-pause').click();
    await expect(page.getByTestId('home')).toBeVisible();
    await page.reload();
    await page.getByTestId('continue-game').click();
    await expect(page.getByTestId('table')).toBeVisible();
    await expect(page.getByTestId('action-bar')).toBeVisible({ timeout: 30_000 });
    expect(await hand('pond-0')).toEqual(before);
    expect(await hand('my-hand')).toEqual(mine);

    // starting another game instead asks first
    await page.getByTestId('open-menu').click();
    await page.getByTestId('menu-pause').click();
    await page.getByTestId('play-local').click();
    await expect(page.getByTestId('replace-question')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByTestId('continue-game').click();

    // ending it takes it off the home page
    await page.getByTestId('open-menu').click();
    await page.getByTestId('menu-end').click();
    await page.getByTestId('end-yes').click();
    await expect(page.getByTestId('play-local')).toBeVisible();
    await expect(page.getByTestId('continue-game')).toHaveCount(0);
  });
});
