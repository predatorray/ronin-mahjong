import { test, expect } from '@playwright/test';
import { autoPlay, injectHooks } from './helpers';

async function setupAiSeat(page: import('@playwright/test').Page, option: string) {
  await page.goto('/#/local?test=1&botDelay=0');
  await page.getByTestId('seat-card-1').getByRole('combobox').first().click();
  await page.getByRole('option', { name: option }).click();
}

test.describe('AI agents in the browser', () => {
  test('Anthropic seat: requests go to the Messages API with the user key and drive the game', async ({ page }) => {
    const bodies: Record<string, unknown>[] = [];
    const headers: Record<string, string>[] = [];
    await page.route('https://api.anthropic.com/**', async (route) => {
      bodies.push(route.request().postDataJSON());
      headers.push(route.request().headers());
      const user = JSON.stringify(bodies[bodies.length - 1]);
      const n = (user.match(/\\n\d+\. /g) ?? []).length || 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({
          id: 'msg_test',
          type: 'message',
          role: 'assistant',
          model: 'claude-opus-5-5',
          content: [{ type: 'text', text: JSON.stringify({ choice: n, comment: 'Calculated.' }) }],
          stop_reason: 'end_turn',
          usage: { input_tokens: 100, output_tokens: 10 },
        }),
      });
    });
    await injectHooks(page, { settings: { ai: { anthropicKey: 'sk-ant-e2e' } as never } });
    await setupAiSeat(page, 'AI · Anthropic');
    await expect(page.getByTestId('seat-card-1')).toContainText('AI · anthropic');
    await page.getByTestId('lobby-start').click();
    await autoPlay(page, () => page.getByTestId('result-dialog').isVisible(), 200_000);
    expect(bodies.length).toBeGreaterThan(0);
    expect(bodies[0].model).toBe('claude-opus-5-5');
    expect(bodies[0].output_config).toMatchObject({ format: { type: 'json_schema' } });
    expect(headers[0]['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(JSON.stringify(headers[0])).toContain('sk-ant-e2e');
    const rejected = await page.evaluate(() => window.__ronin!.state.rejected.map((r) => r.reason));
    expect(rejected.filter((r) => /bad|no yaku|invalid/.test(r))).toEqual([]);
  });

  test('OpenAI seat with a failing API falls back to the bot and reports the error', async ({ page }) => {
    let calls = 0;
    await page.route('https://api.openai.com/**', async (route) => {
      calls++;
      await route.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { message: 'Incorrect API key provided' } }) });
    });
    await injectHooks(page, { settings: { ai: { openaiKey: 'sk-bad', openaiModel: 'gpt-5-mini' } as never } });
    await setupAiSeat(page, 'AI · OpenAI');
    await page.getByTestId('lobby-start').click();
    await autoPlay(page, async () => calls > 0 && (await page.getByText(/AI seat 2/).isVisible()), 120_000);
    // the hand keeps going on the fallback bot
    await autoPlay(page, () => page.getByTestId('result-dialog').isVisible(), 200_000);
  });
});
