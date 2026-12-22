import { test, expect } from '@playwright/test';
import { injectHooks, setSeat } from './helpers';

test.describe('home, profile and settings', () => {
  test('profile name and character persist across reloads', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Ronin Mahjong' })).toBeVisible();
    await page.getByTestId('open-profile').click();
    await page.getByTestId('name-input').fill('Musashi');
    await page.getByTestId('avatar-rin').click();
    await expect(page.getByTestId('avatar-rin')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('profile-done').click();
    await expect(page.getByTestId('profile-name')).toHaveText('Musashi');
    await page.reload();
    await expect(page.getByTestId('profile-name')).toHaveText('Musashi');
    await page.getByTestId('open-profile').click();
    await expect(page.getByTestId('name-input')).toHaveValue('Musashi');
    await expect(page.getByTestId('avatar-rin')).toHaveAttribute('aria-checked', 'true');
  });

  test('settings dialog stores AI keys and reports LanguageModel availability', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-ai-tab').click();
    await expect(page.getByTestId('lm-status')).toContainText(/LanguageModel \/ Prompt API\): (not supported by this browser|not available on this device|not downloaded yet|downloading|ready)/);
    await page.getByTestId('anthropic-key').fill('sk-ant-test');
    await page.getByTestId('settings-save').click();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ronin-settings-v1') ?? '{}'));
    expect(stored.ai.anthropicKey).toBe('sk-ant-test');
    expect(stored.ai.anthropicModel).toBe('claude-opus-5-5');
  });

  test('local lobby: change seats and rules, then start', async ({ page }) => {
    await injectHooks(page, {});
    await page.goto('/#/local?test=1');
    await expect(page.getByTestId('seat-name-0')).not.toHaveText('Open seat');
    for (const i of [1, 2, 3]) await expect(page.getByTestId(`seat-card-${i}`)).toContainText('Bot');
    // one control sets every bot; a single seat can still differ
    await page.getByTestId('bot-level-easy').click();
    for (const i of [1, 2, 3]) await expect(page.getByTestId(`seat-card-${i}`)).toContainText('Bot · easy');
    await setSeat(page, 2, 'bot', 'hard');
    await expect(page.getByTestId('seat-card-2')).toContainText('Bot · hard');
    await expect(page.getByTestId('seat-card-1')).toContainText('Bot · easy');
    await setSeat(page, 3, 'ai');
    await expect(page.getByTestId('seat-card-3')).toContainText('AI · Built-in');
    // optional rules live in a dialog
    await expect(page.getByRole('switch')).toHaveCount(0);
    await page.getByTestId('open-rules').click();
    await page.getByRole('switch', { name: 'Red fives' }).click();
    await expect.poll(() => page.evaluate(() => window.__ronin!.state.rules.redFives)).toBe(false);
    await page.getByTestId('rules-reset').click();
    await expect.poll(() => page.evaluate(() => window.__ronin!.state.rules.redFives)).toBe(true);
    await page.getByTestId('rules-done').click();
    await expect(page.getByTestId('rules-summary')).toHaveText('Standard');
    // east-only
    await page.getByTestId('rule-length-east').click();
    await expect.poll(() => page.evaluate(() => window.__ronin!.state.rules.length)).toBe('east');
    await page.getByTestId('lobby-start').click();
    await expect(page.getByTestId('table')).toBeVisible();
    await expect(page.getByTestId('round-label')).toHaveText('East 1');
  });

  test('join a room by code or by pasted invite link', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-join').click();
    await expect(page.getByTestId('join-room')).toBeDisabled();
    await page.getByTestId('room-code').fill('https://example.com/ronin/#/room/abc234');
    await page.getByTestId('room-code').press('Enter');
    await expect(page).toHaveURL(/#\/room\/abc234$/);
    // connecting can be cancelled
    await page.getByTestId('connecting-back').click();
    await expect(page.getByTestId('play-local')).toBeVisible();
    await page.getByTestId('open-join').click();
    await page.getByTestId('room-code').fill('XYZ-789');
    await page.getByTestId('join-room').click();
    await expect(page).toHaveURL(/#\/room\/xyz789$/);
  });
});
