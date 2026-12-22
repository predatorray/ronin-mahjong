import { BotDecider } from '../bots/bot';
import type { CallAction, CallOptions, TurnAction, TurnOptions } from '../game/actions';
import { Decider, DecisionContext, hasCallChoice } from '../session/decider';
import { buildCallPrompt, buildTurnPrompt, parseDecision } from './prompt';
import type { LlmProvider } from './providers';

export interface AiEvents {
  /** the provider failed; the bot fallback was used */
  error?: (seat: number, err: unknown) => void;
}

/**
 * Decider backed by a language model. Every decision is a numbered multiple choice over legal actions;
 * invalid replies, timeouts and provider errors fall back to the rule-based bot, which also plays while
 * the model is still being downloaded.
 */
export class AiDecider implements Decider {
  private readonly fallback: BotDecider;
  private controller: AbortController | null = null;
  stats = { calls: 0, failures: 0 };

  constructor(
    private readonly provider: LlmProvider,
    private readonly persona: string,
    private readonly events: AiEvents = {},
    private readonly timeoutMs = 25_000,
  ) {
    this.fallback = new BotDecider('hard');
  }

  cancel() {
    this.controller?.abort();
  }

  private async ask(system: string, user: string, count: number) {
    this.controller = new AbortController();
    const timer = setTimeout(() => this.controller?.abort(), this.timeoutMs);
    this.stats.calls++;
    try {
      const text = await this.provider.complete({ system, user, signal: this.controller.signal });
      const index = parseDecision(text, count);
      // errors are shown to the player, so keep the model's own words out of them
      if (index === null) throw new Error('The model did not pick a valid choice');
      return index;
    } finally {
      clearTimeout(timer);
    }
  }

  async decideTurn(ctx: DecisionContext, o: TurnOptions): Promise<TurnAction> {
    // trivial decisions do not need the model
    if (o.discards.length === 1 && !o.tsumo && o.ankan.length === 0 && o.riichi.length === 0) {
      return { type: 'discard', index: o.discards[0] };
    }
    if (await this.provider.preparing?.()) return this.fallback.chooseTurn(ctx, o);
    const p = buildTurnPrompt(ctx.state, ctx.seat, o, this.persona);
    try {
      const index = await this.ask(p.system, p.user, p.choices.length);
      return p.choices[index].action;
    } catch (e) {
      this.stats.failures++;
      this.events.error?.(ctx.seat, e);
      return this.fallback.chooseTurn(ctx, o);
    }
  }

  async decideCall(ctx: DecisionContext, o: CallOptions): Promise<CallAction> {
    if (!hasCallChoice(o)) return { type: 'pass' };
    if (o.ron) return { type: 'ron' }; // never miss a win
    if (await this.provider.preparing?.()) return this.fallback.chooseCall(ctx, o);
    const p = buildCallPrompt(ctx.state, ctx.seat, o, this.persona);
    try {
      const index = await this.ask(p.system, p.user, p.choices.length);
      return p.choices[index].action;
    } catch (e) {
      this.stats.failures++;
      this.events.error?.(ctx.seat, e);
      return this.fallback.chooseCall(ctx, o);
    }
  }
}
