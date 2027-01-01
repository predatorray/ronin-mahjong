import { Page, devices, expect, test } from '@playwright/test';

/** Without the name of the browser, which a group of tests cannot change */
function phone(name: string) {
  const { defaultBrowserType: _, ...device } = devices[name];
  return device;
}

const button = (page: Page) => page.getByTestId('open-install');
const panel = (page: Page) => page.getByTestId('install-panel');

async function openHome(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('play-local')).toBeVisible();
}

/** What Chrome does when the game can be installed */
async function offerInstall(page: Page, outcome: 'accepted' | 'dismissed') {
  await page.evaluate((outcome) => {
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {
        (window as unknown as { prompted: boolean }).prompted = true;
        if (outcome === 'accepted') window.dispatchEvent(new Event('appinstalled'));
      },
      userChoice: Promise.resolve({ outcome }),
    });
    window.dispatchEvent(e);
  }, outcome);
}

test('a computer is not asked to install', async ({ page }) => {
  await openHome(page);
  await page.reload();
  await expect(page.getByTestId('play-local')).toBeVisible();
  await page.waitForTimeout(2000);
  await expect(button(page)).toHaveCount(0);
  await expect(panel(page)).toHaveCount(0);
});

test.describe('iPhone', () => {
  test.use(phone('iPhone 15'));

  test('shows the steps, and suggests them once on the second visit', async ({ page }) => {
    await openHome(page);
    await page.waitForTimeout(2000);
    await expect(panel(page)).toHaveCount(0);
    await button(page).click();
    await expect(page.getByTestId('install-steps-ios').getByRole('listitem')).toHaveCount(3);
    await expect(page.getByTestId('install-now')).toHaveCount(0);
    await page.getByTestId('install-later').click();

    await page.reload();
    await expect(panel(page)).toBeVisible();
    await page.getByTestId('install-later').click();
    await expect(panel(page)).toHaveCount(0);

    await page.reload();
    await expect(button(page)).toBeVisible();
    await page.waitForTimeout(2000);
    await expect(panel(page)).toHaveCount(0);
  });

  test('says nothing when it runs from the home screen', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await openHome(page);
    await expect(button(page)).toHaveCount(0);
  });

  test('the game can be played without installing', async ({ page }) => {
    await openHome(page);
    await page.getByTestId('play-local').click();
    await page.getByTestId('lobby-start').click();
    await expect(page.getByTestId('table')).toBeVisible();
    await expect(button(page)).toHaveCount(0);
  });
});

test.describe('inside another app', () => {
  test.use({ ...phone('iPhone 15'), userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50' });

  test('sends the player to a real browser', async ({ page }) => {
    await openHome(page);
    await button(page).click();
    await expect(page.getByTestId('install-in-app')).toContainText('Safari');
  });
});

test.describe('Android', () => {
  test.use(phone('Pixel 7'));

  test('opens the dialog of the browser', async ({ page }) => {
    await openHome(page);
    await offerInstall(page, 'dismissed');
    await button(page).click();
    await page.getByTestId('install-now').click();
    await expect(panel(page)).toHaveCount(0);
    await expect(button(page)).toBeVisible();

    await offerInstall(page, 'accepted');
    await button(page).click();
    await page.getByTestId('install-now').click();
    await expect(button(page)).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { prompted: boolean }).prompted)).toBe(true);
    await page.reload();
    await expect(page.getByTestId('play-local')).toBeVisible();
    await expect(button(page)).toHaveCount(0);
  });

  test('explains the menu if the browser has no dialog', async ({ page }) => {
    await openHome(page);
    await button(page).click();
    await expect(page.getByTestId('install-steps-android').getByRole('listitem')).toHaveCount(2);
  });
});
