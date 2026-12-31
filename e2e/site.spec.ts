/** The pages around the game (site/): what search engines and visitors get at each address. */
import { expect, test } from '@playwright/test';

const PATHS = ['', 'calculator/', 'how-to-play/', 'yaku/', 'scoring/', 'rules/'];
const FOLDERS = { en: '', ja: 'ja/', 'zh-Hans': 'zh-hans/', 'zh-Hant': 'zh-hant/' };

test('every page has its own title and address, and nothing on it is missing', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', (r) => r.status() >= 400 && missing.push(r.url()));
  page.on('pageerror', (e) => missing.push(e.message));
  const titles = new Set<string>();
  for (const [lang, folder] of Object.entries(FOLDERS)) {
    for (const path of PATHS) {
      await page.goto(`/${folder}${path}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`^https://.*/${folder}${path}$`));
      await expect(page.locator('link[hreflang]').and(page.locator('head link'))).toHaveCount(5);
      titles.add(await page.title());
    }
  }
  expect(titles.size).toBe(24);
  expect(missing).toEqual([]);
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the home page shows the logo, the text and links to the guides', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#shell-logo')).toBeVisible();
    await expect(page.getByText('Free riichi mahjong in your browser', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ronin Mahjong: free riichi mahjong in your browser');
    await page.getByRole('navigation', { name: 'Guides' }).getByRole('link', { name: 'Yaku list' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Riichi mahjong yaku list');
    await expect(page.locator('#kokushi')).toContainText('国士無双');
  });
});

test('a guide leads to the game, in its language', async ({ page }) => {
  await page.goto('/ja/yaku/');
  const tile = page.locator('#tanyao .hand img').first();
  await tile.scrollIntoViewIfNeeded();
  await expect.poll(() => tile.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.locator('.invitation .play').click();
  await expect(page).toHaveURL(/\/ja\/$/);
  await expect(page.getByTestId('play-local')).toContainText('ボットと対局');
});

test('the text is below the game, and gone while a game is open', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('play-local')).toBeVisible();
  const heading = page.locator('#about h1');
  await expect(heading).not.toBeInViewport();
  await page.getByTestId('open-guides').click();
  await expect(heading).toBeInViewport();
  await page.evaluate(() => (location.hash = '#/local'));
  await expect(page.getByTestId('lobby-start')).toBeVisible();
  await expect(heading).toBeHidden();
  await expect(page).toHaveTitle('Ronin Mahjong');
  expect(await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
});

test('the text follows the language of the game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ronin-settings-v1', JSON.stringify({ language: 'ja' })));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('浪人麻雀');
  await expect(page).toHaveTitle(/^無料ブラウザ麻雀/);
});

test('a link to another language changes the language of the game', async ({ page }) => {
  await page.goto('/ja/');
  await expect(page.getByTestId('play-local')).toContainText('ボットと対局');
  await page.locator('#about').getByRole('link', { name: 'English' }).click();
  await expect(page.getByTestId('play-local')).toContainText('Play vs bots');
  // also where the page is in another language
  await page.goto('/ja/');
  await expect(page.getByTestId('play-local')).toContainText('Play vs bots');
});

test('the calculator page scores a hand and leads to the game', async ({ page }) => {
  await page.goto('/calculator/');
  const calculator = page.getByTestId('calculator-page');
  await expect(calculator).toBeVisible();
  for (const tile of ['2m', '3m', '4m', '5m', '6m', '7m', '3p', '4p', '5p', '8s', '8s', '6s', '7s', '8s']) await calculator.getByTestId(`calc-key-${tile}`).click();
  await calculator.getByTestId('calc-seat-1').click();
  await calculator.getByTestId('calc-riichi-single').click();
  // the first example of the scoring guide
  await expect(calculator.getByTestId('calc-verdict')).toContainText('3,900');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Riichi mahjong score calculator');
  await calculator.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('play-local')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
});
