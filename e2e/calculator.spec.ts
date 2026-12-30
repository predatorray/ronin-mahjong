import { test, expect, Page } from '@playwright/test';

const keys = async (page: Page, ...tiles: string[]) => {
  for (const t of tiles) await page.getByTestId(`calc-key-${t}`).click();
};

test.describe('score calculator', () => {
  test('scores a hand from a real table', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-calculator').click();
    const verdict = page.getByTestId('calc-verdict');
    await expect(verdict).toHaveAttribute('data-verdict', 'incomplete');
    // pinfu tanyao with a dora, by ron of a non-dealer
    await keys(page, '2m', '3m', '4m', '5m', '6m', '7m', '3p', '4p', '5p', '8s', '8s', '4s', '5s', '6s');
    await page.getByTestId('calc-place-dora').click();
    await keys(page, '7s');
    await page.getByTestId('calc-seat-1').click();
    await page.getByTestId('calc-riichi-single').click();
    await expect(verdict).toHaveAttribute('data-verdict', 'win');
    await expect(verdict).toContainText('8,000');

    // the details name the yaku and who pays
    await page.getByTestId('calc-details').click();
    await expect(page.getByTestId('yaku-list')).toContainText('Tanyao');
    await expect(page.getByTestId('yaku-list')).toContainText('Pinfu');
    await expect(page.getByTestId('calc-payment')).toContainText('8,000');
    await page.getByTestId('calc-back').click();

    // by tsumo the others share it
    await page.getByTestId('calc-win-tsumo').click();
    await page.getByTestId('calc-details').click();
    await expect(page.getByTestId('yaku-list')).toContainText('Menzen Tsumo');
    await expect(page.getByTestId('calc-payment')).toContainText('6,000 points from the dealer, 3,000');
  });

  test('a hand without yaku, and starting over', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-calculator').click();
    await page.getByTestId('calc-place-chi').click();
    await keys(page, '1m');
    await page.getByTestId('calc-place-hand').click();
    await keys(page, '4p', '5p', '6p', '7p', '8p', '9p', '1s', '1s', '2s', '3s', '4s');
    await expect(page.getByTestId('calc-verdict')).toHaveAttribute('data-verdict', 'noYaku');
    await page.getByTestId('calc-clear').click();
    await expect(page.getByTestId('calc-verdict')).toHaveAttribute('data-verdict', 'incomplete');
  });
});
