import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiDecider } from './agent';
import { buildCallPrompt, buildTurnPrompt, parseDecision } from './prompt';
import { AnthropicProvider, LanguageModelProvider, LlmProvider, OpenAIProvider } from './providers';
import { createSim, waitFor } from '../test-support/sim';
import { getSeatOptions } from '../game/actions';

class FakeProvider implements LlmProvider {
  id = 'fake';
  calls: { system: string; user: string }[] = [];
  constructor(private reply: (user: string) => string | Promise<string>) {}
  async complete(req: { system: string; user: string }) {
    this.calls.push(req);
    return this.reply(req.user);
  }
}

describe('parseDecision', () => {
  it('accepts strict JSON, JSON inside prose, and bare numbers', () => {
    expect(parseDecision('{"choice":2,"comment":"hi"}', 3)).toEqual({ index: 1, comment: 'hi' });
    expect(parseDecision('Sure! {"choice": 3, "comment": "go"} done', 3)).toEqual({ index: 2, comment: 'go' });
    expect(parseDecision('I pick 1', 3)).toEqual({ index: 0, comment: '' });
  });
  it('rejects out-of-range and garbage', () => {
    expect(parseDecision('{"choice":0}', 3)).toBeNull();
    expect(parseDecision('{"choice":4}', 3)).toBeNull();
    expect(parseDecision('no idea', 3)).toBeNull();
    expect(parseDecision('{"choice":"two"}', 3)).toBeNull();
  });
});

describe('prompts and the AI decider in a real game', () => {
  it('AI seats choosing randomly among legal options finish a game; prompts list every legal choice', async () => {
    let seed = 5;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const fake = new FakeProvider((user) => {
      const n = (user.match(/^\d+\. /gm) ?? []).length;
      return JSON.stringify({ choice: 1 + Math.floor(rand() * n), comment: 'ok' });
    });
    const comments: string[] = [];
    const sim = createSim({
      rules: { length: 'east' },
      deciders: (seat) => (seat % 2 === 0 ? new AiDecider(fake, 'test persona', { comment: (_s, t) => comments.push(t) }) : undefined),
    });
    await sim.start();
    await waitFor(() => sim.host.state.phase === 'ended', 150_000);
    expect(fake.calls.length).toBeGreaterThan(20);
    expect(fake.calls[0].system).toContain('test persona');
    expect(fake.calls.some((c) => /Discard \dm|Discard \dp|Discard \ds|Discard \dz/.test(c.user))).toBe(true);
    expect(comments.length).toBeGreaterThan(0);
    const bad = sim.host.state.rejected.filter((r) => /bad|no yaku|invalid|kuikae/.test(r.reason));
    expect(bad).toEqual([]);
    sim.close();
  }, 200_000);

  it('falls back to the bot on provider errors and unparseable replies', async () => {
    const failing = new FakeProvider(() => {
      throw new Error('network down');
    });
    const garbage = new FakeProvider(() => 'I like turtles');
    const errors: unknown[] = [];
    const a = new AiDecider(failing, 'p', { error: (_s, e) => errors.push(e) });
    const b = new AiDecider(garbage, 'p');
    const sim = createSim({ rules: { length: 'east' }, deciders: (seat) => (seat === 0 ? a : seat === 1 ? b : undefined) });
    await sim.start();
    await waitFor(() => sim.host.state.history.length >= 1, 60_000);
    expect(a.stats.failures).toBeGreaterThan(0);
    expect(b.stats.failures).toBe(b.stats.calls);
    expect(errors.length).toBe(a.stats.failures);
    sim.close();
  }, 90_000);

  it('builds turn and call prompts with an engine suggestion', async () => {
    const sim = createSim({ seatKind: 'human', deciders: () => ({ decideTurn: () => new Promise(() => {}), decideCall: () => new Promise(() => {}) }) });
    await sim.start();
    await waitFor(() => sim.host.state.hand?.step === 'turn' && getSeatOptions(sim.host.state, 0, sim.clients[0].facesFor(0)).kind === 'turn');
    const st = sim.host.state;
    const o = getSeatOptions(st, 0, sim.clients[0].facesFor(0));
    if (o.kind !== 'turn') throw new Error('expected turn');
    const p = buildTurnPrompt(st, 0, o, 'Sakura');
    expect(p.choices.length).toBeGreaterThanOrEqual(1);
    expect(p.user).toContain('Your hand:');
    expect(p.user).toContain('Dora indicators');
    expect(p.user).toMatch(/An efficiency engine would pick \d+/);
    expect(p.suggested).toBeGreaterThanOrEqual(0);
    const call = buildCallPrompt(st, 1, { kind: 'call', hand: o.hand, tile: o.hand[0].tile, from: 0, windowKind: 'discard', ron: false, pon: [], chi: [], kan: [] }, 'Yuki');
    expect(call.choices[0].label).toBe('Pass');
    sim.close();
  });
});

describe('providers send the right requests', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('Anthropic: Messages API with JSON schema output, low effort and server-side fallbacks', async () => {
    const seen: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];
    vi.stubGlobal('fetch', async (url: string | URL | Request, init?: RequestInit) => {
      const headers: Record<string, string> = {};
      const h = init?.headers as Headers | Record<string, string> | undefined;
      if (h && typeof (h as Headers).forEach === 'function') (h as Headers).forEach((v, k) => (headers[k.toLowerCase()] = v));
      else Object.entries(h ?? {}).forEach(([k, v]) => (headers[k.toLowerCase()] = String(v)));
      seen.push({ url: String(url), headers, body: JSON.parse(String(init?.body)) });
      return new Response(
        JSON.stringify({
          id: 'msg_1',
          type: 'message',
          role: 'assistant',
          model: 'claude-opus-5-5',
          content: [{ type: 'text', text: '{"choice":2,"comment":"Ron incoming"}' }],
          stop_reason: 'end_turn',
          usage: { input_tokens: 10, output_tokens: 5 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    const p = new AnthropicProvider('sk-ant-test');
    const out = await p.complete({ system: 'sys', user: 'pick' });
    expect(out).toContain('"choice":2');
    const req = seen[0];
    expect(req.url).toContain('/v1/messages');
    // the SDK sends the key either as x-api-key or as a bearer token depending on version
    expect(req.headers['x-api-key'] === 'sk-ant-test' || req.headers['authorization'] === 'Bearer sk-ant-test').toBe(true);
    expect(req.headers['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(req.headers['anthropic-beta']).toContain('server-side-fallback-2026-07-01');
    expect(req.body.model).toBe('claude-opus-5-5');
    expect(req.body.fallbacks).toBe('default');
    expect(req.body.output_config).toMatchObject({ effort: 'low', format: { type: 'json_schema' } });
  });

  it('Anthropic: a refusal raises so the bot fallback plays', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(
        JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: 'refusal', usage: { input_tokens: 1, output_tokens: 0 } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    await expect(new AnthropicProvider('k').complete({ system: 's', user: 'u' })).rejects.toThrow(/declined/);
  });

  it('OpenAI: chat completions with a strict JSON schema', async () => {
    let body: Record<string, unknown> = {};
    let auth = '';
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      body = JSON.parse(String(init?.body));
      auth = new Headers(init?.headers).get('authorization') ?? '';
      return new Response(
        JSON.stringify({ id: 'c', object: 'chat.completion', created: 0, model: 'gpt-5-mini', choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: '{"choice":1,"comment":"hi"}' } }] }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    const out = await new OpenAIProvider('sk-openai', 'gpt-5-mini').complete({ system: 's', user: 'u' });
    expect(out).toBe('{"choice":1,"comment":"hi"}');
    expect(auth).toBe('Bearer sk-openai');
    expect(body.model).toBe('gpt-5-mini');
    expect(body.response_format).toMatchObject({ type: 'json_schema', json_schema: { strict: true } });
  });

  it('LanguageModel: uses the Prompt API with a response constraint, cloning a base session', async () => {
    const prompts: { text: string; opts: unknown }[] = [];
    let created = 0;
    const session = {
      prompt: async (text: string, opts: unknown) => (prompts.push({ text, opts }), '{"choice":1,"comment":"x"}'),
      clone: async () => session,
      destroy: () => {},
    };
    vi.stubGlobal('LanguageModel', { availability: async () => 'available', create: async () => (created++, session) });
    const p = new LanguageModelProvider();
    await p.complete({ system: 's', user: 'one' });
    await p.complete({ system: 's', user: 'two' });
    expect(created).toBe(1);
    expect(prompts.map((x) => x.text)).toEqual(['one', 'two']);
    expect(prompts[0].opts).toMatchObject({ responseConstraint: { type: 'object' } });
  });

  it('LanguageModel: missing API rejects', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    await expect(new LanguageModelProvider().complete({ system: 's', user: 'u' })).rejects.toThrow(/not available/);
  });
});
