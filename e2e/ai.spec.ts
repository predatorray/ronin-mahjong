import { test, expect } from '@playwright/test';
import { autoPlay, injectHooks, setSeat } from './helpers';

async function setupAiSeat(page: import('@playwright/test').Page, provider: 'openai' | 'anthropic') {
  await page.goto('/#/local?test=1&botDelay=0');
  await setSeat(page, 1, 'ai', provider);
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
    await setupAiSeat(page, 'anthropic');
    await expect(page.getByTestId('seat-card-1')).toContainText('AI · Anthropic');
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
    await setupAiSeat(page, 'openai');
    await page.getByTestId('lobby-start').click();
    await autoPlay(page, async () => calls > 0 && (await page.getByText(/AI seat 2/).isVisible()), 120_000);
    // the hand keeps going on the fallback bot
    await autoPlay(page, () => page.getByTestId('result-dialog').isVisible(), 200_000);
  });

  test('built-in model: the download is offered, shows its progress and a bot plays until it is ready', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>;
      const target = new EventTarget();
      let availability = 'downloadable';
      let ready = () => {};
      w.__lmCalls = 0;
      w.__lmProgress = (loaded: number) => target.dispatchEvent(new ProgressEvent('downloadprogress', { loaded, total: 1 }));
      w.__lmReady = () => ready();
      const session = {
        prompt: async () => {
          w.__lmCalls = (w.__lmCalls as number) + 1;
          return JSON.stringify({ choice: 1, comment: 'I am thinking about tiles' });
        },
        destroy() {},
      };
      w.LanguageModel = {
        availability: async () => availability,
        create: (o: { monitor?: (m: EventTarget) => void }) => {
          if (availability === 'available') return Promise.resolve(session);
          if (!navigator.userActivation.isActive) return Promise.reject(new DOMException('user gesture required', 'NotAllowedError'));
          o.monitor?.(target);
          return new Promise((resolve) => {
            ready = () => {
              availability = 'available';
              resolve(session);
            };
          });
        },
      };
      // record every speech bubble
      const said: string[] = [];
      w.__said = said;
      new MutationObserver(() => {
        document.querySelectorAll('[data-testid^=bubble-]').forEach((b) => said.push(b.textContent ?? ''));
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    const call = (fn: string, arg?: number) => page.evaluate(([f, a]) => (window as never as Record<string, (x?: unknown) => void>)[f as string](a), [fn, arg] as const);
    const lmCalls = () => page.evaluate(() => (window as unknown as { __lmCalls: number }).__lmCalls);
    const model = page.getByTestId('model-download');

    await injectHooks(page, {});
    await page.goto('/#/local?test=1&botDelay=0');
    await setSeat(page, 1, 'ai', 'languageModel');
    await expect(model).toContainText("isn't on this device yet");
    await page.screenshot({ path: 'test-results/screens/model-offer.png' });

    // starting the game starts the download too
    await page.getByTestId('lobby-start').click();
    await expect(page.getByTestId('table')).toBeVisible();
    await expect(model).toHaveAttribute('data-status', 'downloading');
    await call('__lmProgress', 0.42);
    await expect(model).toContainText('42%');
    await expect(model.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42');
    await page.screenshot({ path: 'test-results/screens/model-progress.png' });
    // the bot plays the AI seat meanwhile
    const discards = () => page.evaluate(() => window.__ronin!.state.hand!.discards[1].length);
    await autoPlay(page, async () => (await discards()) >= 2, 60_000);
    expect(await lmCalls()).toBe(0);

    await call('__lmProgress', 1);
    await expect(model).toContainText('Getting the AI model ready');
    await call('__lmReady');
    await expect(model).toHaveCount(0);
    await autoPlay(page, async () => (await lmCalls()) > 0 || (await page.getByTestId('result-dialog').isVisible()), 60_000);
    await autoPlay(page, () => page.getByTestId('result-dialog').isVisible(), 200_000);
    expect(await lmCalls()).toBeGreaterThan(0);
    const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said);
    expect(said.join()).not.toContain('thinking');
  });
});
