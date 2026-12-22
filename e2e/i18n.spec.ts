import { test, expect } from '@playwright/test';
import { startLocal } from './helpers';

const J1 = '13579m13579p135s';
const J2 = '2468m2468p2468s1z';
const J3 = '13579s11223344z';

test.describe('Chinese and Japanese UI', () => {
  test('switching the language on the home screen persists', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('play-local-title')).toHaveText('Play vs bots');
    await page.getByTestId('language-select').locator('..').getByRole('combobox').click();
    await page.getByRole('option', { name: '日本語' }).click();
    await expect(page.getByTestId('play-local-title')).toHaveText('ボットと対局');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await page.reload();
    await expect(page.getByTestId('play-local-title')).toHaveText('ボットと対局');
    await page.getByTestId('language-select').locator('..').getByRole('combobox').click();
    await page.getByRole('option', { name: '中文（简体）' }).click();
    await expect(page.getByTestId('play-local-title')).toHaveText('与机器人对局');
    await expect(page.getByTestId('host-room-title')).toHaveText('创建房间');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
  });

  test('the browser language is used when set to auto', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'ja-JP' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByTestId('play-local-title')).toHaveText('ボットと対局');
    await ctx.close();
  });

  test('Japanese: lobby, table buttons and result use Japanese terms', async ({ page }) => {
    await startLocal(page, {
      bots: 'tsumogiri',
      settings: { language: 'ja' },
      wall: { hands: ['234m567m234p678s5s', J1, J2, J3], live: '5s' },
      start: false,
    });
    await expect(page.getByTestId('seat-card-1')).toContainText('ボット · 中級');
    await expect(page.getByTestId('seat-name-1')).toHaveText('ユキ');
    await expect(page.getByTestId('lobby-start')).toHaveText('対局開始');
    await page.getByTestId('lobby-start').click();
    await expect(page.getByTestId('action-tsumo')).toHaveText('ツモ！', { timeout: 30_000 });
    await expect(page.getByTestId('action-hint')).toContainText('あなたの番です');
    await page.getByTestId('action-tsumo').click();
    await expect(page.getByTestId('result-title')).toContainText('ツモ');
    await expect(page.getByTestId('yaku-list')).toContainText('天和');
    await expect(page.getByTestId('yaku-list')).toContainText('役満');
    await expect(page.getByTestId('result-points')).toContainText('48,000 点');
    await expect(page.getByTestId('result-ok')).toHaveText('OK');
  });

  test('Chinese: riichi and ron with Chinese yaku names', async ({ page }) => {
    await startLocal(page, {
      bots: 'tsumogiri',
      settings: { language: 'zh' },
      wall: { hands: ['123m456m789m23p55s', J1, J2, J3], live: '7z9s9s4p', dora: '7s' },
    });
    await expect(page.getByTestId('action-riichi')).toHaveText('立直', { timeout: 30_000 });
    await page.getByTestId('action-riichi').click();
    await expect(page.getByTestId('action-hint')).toHaveText('请选择立直宣言牌');
    await page.locator('[data-testid=my-hand] [data-drawn=true] [data-testid=hand-tile]').click();
    await expect(page.getByTestId('action-ron')).toHaveText('荣和！', { timeout: 30_000 });
    await expect(page.getByTestId('action-pass')).toHaveText('跳过');
    await page.getByTestId('action-ron').click();
    await expect(page.getByTestId('result-title')).toContainText('荣和');
    const yaku = page.getByTestId('yaku-list');
    for (const name of ['两立直', '一发', '平和', '一气通贯']) await expect(yaku).toContainText(name);
    await expect(page.getByTestId('result-dialog')).toContainText('东1局 · 0本场');
  });
});
