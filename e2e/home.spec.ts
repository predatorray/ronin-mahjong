import { test, expect } from '@playwright/test';
import { injectHooks } from './helpers';

test.describe('home, profile and settings', () => {
  test('profile name and character persist across reloads', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Ronin Mahjong' })).toBeVisible();
    await page.getByTestId('name-input').fill('Musashi');
    await page.getByTestId('avatar-rin').click();
    await expect(page.getByTestId('avatar-rin')).toHaveAttribute('aria-checked', 'true');
    await page.reload();
    await expect(page.getByTestId('name-input')).toHaveValue('Musashi');
    await expect(page.getByTestId('avatar-rin')).toHaveAttribute('aria-checked', 'true');
  });

  test('settings dialog stores AI keys and reports LanguageModel availability', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-ai-tab').click();
    await expect(page.getByTestId('lm-status')).toContainText(/LanguageModel \/ Prompt API\): (unsupported|unavailable|downloadable|downloading|available)/);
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
    // make seat 2 a hard bot and seat 3 an AI
    await page.getByTestId('seat-card-2').getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'Bot · hard' }).click();
    await expect(page.getByTestId('seat-card-2')).toContainText('Bot · hard');
    await page.getByTestId('seat-card-3').getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'AI · built-in browser model' }).click();
    await expect(page.getByTestId('seat-card-3')).toContainText('AI · languageModel');
    // rules: east-only
    await page.getByTestId('rule-length-control').getByRole('combobox').click();
    await page.getByRole('option', { name: /East only/ }).click();
    await expect.poll(() => page.evaluate(() => window.__ronin!.state.rules.length)).toBe('east');
    await page.getByTestId('lobby-start').click();
    await expect(page.getByTestId('table')).toBeVisible();
    await expect(page.getByTestId('round-label')).toHaveText('East 1');
  });
});
