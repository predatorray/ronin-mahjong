/**
 * LLM providers. All run in the browser:
 *  - languageModel: Chrome's built-in Prompt API (`LanguageModel` global, on-device, free)
 *  - openai / anthropic: user-supplied API key, sent directly from the browser
 */
import { DECISION_SCHEMA } from './prompt';

export interface LlmRequest {
  system: string;
  user: string;
  signal?: AbortSignal;
}

export interface LlmProvider {
  readonly id: string;
  complete(req: LlmRequest): Promise<string>;
}

// --- Chrome Prompt API ------------------------------------------------------

interface LanguageModelSession {
  prompt(input: string, opts?: { responseConstraint?: unknown; signal?: AbortSignal }): Promise<string>;
  clone?(opts?: { signal?: AbortSignal }): Promise<LanguageModelSession>;
  destroy?(): void;
}

interface LanguageModelStatic {
  availability(opts?: unknown): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available' | string>;
  create(opts?: {
    initialPrompts?: { role: 'system' | 'user' | 'assistant'; content: string }[];
    expectedInputs?: { type: string; languages?: string[] }[];
    expectedOutputs?: { type: string; languages?: string[] }[];
    monitor?: (m: EventTarget) => void;
    signal?: AbortSignal;
  }): Promise<LanguageModelSession>;
}

export function getLanguageModel(): LanguageModelStatic | null {
  const g = globalThis as unknown as { LanguageModel?: LanguageModelStatic };
  return g.LanguageModel ?? null;
}

export async function languageModelAvailability(): Promise<string> {
  const lm = getLanguageModel();
  if (!lm) return 'unsupported';
  try {
    return await lm.availability({ expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });
  } catch {
    return 'unavailable';
  }
}

export class LanguageModelProvider implements LlmProvider {
  readonly id = 'languageModel';
  private base: Promise<LanguageModelSession> | null = null;
  private system = '';

  async complete(req: LlmRequest): Promise<string> {
    const lm = getLanguageModel();
    if (!lm) throw new Error('LanguageModel API is not available in this browser');
    if (!this.base || this.system !== req.system) {
      this.system = req.system;
      this.base = lm.create({
        initialPrompts: [{ role: 'system', content: req.system }],
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      });
    }
    const base = await this.base;
    const session = base.clone ? await base.clone({ signal: req.signal }) : base;
    try {
      return await session.prompt(req.user, { responseConstraint: DECISION_SCHEMA, signal: req.signal });
    } finally {
      if (session !== base) session.destroy?.();
    }
  }
}

// --- OpenAI -----------------------------------------------------------------

export const OPENAI_MODELS = ['gpt-5', 'gpt-5-mini', 'gpt-5-nano', 'gpt-4.1', 'gpt-4.1-mini', 'gpt-4o-mini'];

export class OpenAIProvider implements LlmProvider {
  readonly id = 'openai';
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly baseURL?: string,
  ) {}

  async complete(req: LlmRequest): Promise<string> {
    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({ apiKey: this.apiKey, baseURL: this.baseURL || 'https://api.openai.com/v1', dangerouslyAllowBrowser: true });
    const res = await client.chat.completions.create(
      {
        model: this.model,
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.user },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'mahjong_decision', schema: DECISION_SCHEMA as unknown as Record<string, unknown>, strict: true },
        },
      },
      { signal: req.signal },
    );
    return res.choices[0]?.message?.content ?? '';
  }
}

// --- Anthropic --------------------------------------------------------------

export const ANTHROPIC_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-2'];
export const DEFAULT_ANTHROPIC_MODEL = 'claude-opus-5-5';

export class AnthropicProvider implements LlmProvider {
  readonly id = 'anthropic';
  constructor(
    private readonly apiKey: string,
    private readonly model: string = DEFAULT_ANTHROPIC_MODEL,
    private readonly baseURL?: string,
  ) {}

  async complete(req: LlmRequest): Promise<string> {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({
      apiKey: this.apiKey,
      authToken: null,
      baseURL: this.baseURL || 'https://api.anthropic.com',
      dangerouslyAllowBrowser: true,
    });
    // Server-side fallbacks keep a game moving if a request is declined by a safety classifier.
    const supportsFallbacks = /^claude-(opus-5|sonnet-5-5|fable-5)/.test(this.model);
    const res = await client.beta.messages.create(
      {
        model: this.model,
        max_tokens: 2048,
        system: req.system,
        messages: [{ role: 'user', content: req.user }],
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: DECISION_SCHEMA as unknown as Record<string, unknown> },
        },
        ...(supportsFallbacks ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      },
      { signal: req.signal },
    );
    if (res.stop_reason === 'refusal') throw new Error('The model declined this request');
    return res.content
      .filter((b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text')
      .map((b) => b.text)
      .join('');
  }
}
