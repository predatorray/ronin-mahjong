/**
 * Turns a decision point into a compact text prompt with numbered legal choices, so any language
 * model (even a small on-device one) only has to pick a number.
 */
import { CallAction, CallOptions, FaceLookup, TurnAction, TurnOptions } from '../game/actions';
import { knownDoraIndicators, liveRemaining, roundWindKind, seatWindKind } from '../game/helpers';
import { MatchState, SEATS, Seat } from '../game/types';
import { evaluateDiscards } from '../bots/bot';
import { BotDecider } from '../bots/bot';
import { TileId, isRed, kindName, kindOf, tileToString } from '../engine/tiles';

export interface Choice<A> {
  label: string;
  action: A;
}

export interface DecisionPrompt<A> {
  system: string;
  user: string;
  choices: Choice<A>[];
  /** index the rule-based engine would pick */
  suggested: number;
}

const WIND = ['East', 'South', 'West', 'North'];

function tileText(t: TileId): string {
  return `${tileToString(t)}${isRed(t) ? '(red five)' : ''}`;
}

function relSeat(me: Seat, other: Seat): string {
  return ['you', 'right (shimocha)', 'across (toimen)', 'left (kamicha)'][(other - me + 4) % 4];
}

export function systemPrompt(persona: string): string {
  return [
    'You are playing Japanese Riichi Mahjong (4 players, Tenhou-style rules) as an AI opponent.',
    `Your persona: ${persona}.`,
    'Tile notation: 1m-9m = characters (man), 1p-9p = circles (pin), 1s-9s = bamboo (sou),',
    '1z East, 2z South, 3z West, 4z North, 5z White, 6z Green, 7z Red dragon; 0m/0p/0s = red five (bonus dora).',
    'You will receive the visible game state and a numbered list of LEGAL choices.',
    'Pick exactly one choice by its number. Prefer winning when possible, keep your hand efficient,',
    'and play defensively (discard safe tiles) when an opponent has declared riichi and your hand is far from ready.',
    'Reply with JSON: {"choice": <number>, "comment": "<a very short in-character line, max 8 words>"}.',
  ].join('\n');
}

function describeState(state: MatchState, seat: Seat, hand: TileId[]): string {
  const h = state.hand!;
  const lines: string[] = [];
  lines.push(
    `Round: ${WIND[state.roundWind]} ${state.kyoku}, honba ${state.honba}, riichi sticks ${state.riichiSticks}, tiles left in wall ${liveRemaining(h)}.`,
  );
  lines.push(
    `Your seat wind: ${kindName(seatWindKind(h.dealer, seat))}; round wind: ${kindName(roundWindKind(state))}; dealer: ${relSeat(seat, h.dealer)}.`,
  );
  lines.push(`Dora indicators: ${knownDoraIndicators(h).map(tileText).join(' ') || '-'}`);
  lines.push(`Scores: ${SEATS.map((s) => `${relSeat(seat, s)} ${state.scores[s]}`).join(', ')}`);
  lines.push(`Your hand: ${[...hand].sort((a, b) => a - b).map(tileText).join(' ')}`);
  for (const s of SEATS) {
    const melds = h.melds[s].map((m) => `${m.type}[${m.tiles.map(tileText).join(' ')}]`).join(' ');
    const discards = h.discards[s].map((d) => tileText(d.tile) + (d.riichi ? '*' : '')).join(' ');
    const riichi = h.riichi[s]?.accepted ? ' RIICHI' : '';
    lines.push(`${relSeat(seat, s)}${riichi}: melds ${melds || '-'}; discards ${discards || '-'}`);
  }
  return lines.join('\n');
}

export function buildTurnPrompt(
  state: MatchState,
  seat: Seat,
  o: TurnOptions,
  persona: string,
): DecisionPrompt<TurnAction> {
  const choices: Choice<TurnAction>[] = [];
  if (o.tsumo) choices.push({ label: 'Declare TSUMO (win with the drawn tile)', action: { type: 'tsumo' } });
  const evals = evaluateDiscards(state, seat, o);
  const byIndex = new Map(evals.map((e) => [e.index, e]));
  for (const e of evals) {
    const t = o.hand.find((x) => x.index === e.index)!.tile;
    choices.push({
      label: `Discard ${tileText(t)} (after: ${e.shanten < 0 ? 'complete' : e.shanten === 0 ? 'ready/tenpai' : `${e.shanten}-away`}, ${e.ukeire} useful tiles${e.safety < 100 ? `, safety ${e.safety}/100` : ''})`,
      action: { type: 'discard', index: e.index },
    });
  }
  const riichiKinds = new Set<number>();
  for (const idx of o.riichi) {
    const t = o.hand.find((x) => x.index === idx)!.tile;
    const key = kindOf(t) * 2 + (isRed(t) ? 1 : 0);
    if (riichiKinds.has(key)) continue;
    riichiKinds.add(key);
    const e = byIndex.get(idx);
    choices.push({
      label: `Declare RIICHI and discard ${tileText(t)}${e ? ` (${e.ukeire} winning tiles left)` : ''}`,
      action: { type: 'discard', index: idx, riichi: true },
    });
  }
  for (const g of o.ankan) {
    const t = o.hand.find((x) => x.index === g[0])!.tile;
    choices.push({ label: `Closed KAN of ${tileText(t)}`, action: { type: 'ankan', indices: g } });
  }
  for (const idx of o.kakan) {
    const t = o.hand.find((x) => x.index === idx)!.tile;
    choices.push({ label: `Added KAN with ${tileText(t)}`, action: { type: 'kakan', index: idx } });
  }
  if (o.kyuushu) choices.push({ label: 'Abort the hand (kyuushu kyuuhai, 9 terminals)', action: { type: 'kyuushu' } });

  const bot = new BotDecider('hard', 1).chooseTurn({ state, seat, faces: () => undefined }, o);
  const suggested = Math.max(0, choices.findIndex((c) => sameTurn(c.action, bot)));
  const user = [
    describeState(state, seat, o.hand.map((t) => t.tile)),
    o.drawn !== null ? `You just drew: ${tileText(o.hand.find((t) => t.index === o.drawn)!.tile)}` : 'You just called a tile; now discard.',
    'Choices:',
    ...choices.map((c, i) => `${i + 1}. ${c.label}`),
    `(An efficiency engine would pick ${suggested + 1}.)`,
  ].join('\n');
  return { system: systemPrompt(persona), user, choices, suggested };
}

export function buildCallPrompt(
  state: MatchState,
  seat: Seat,
  o: CallOptions,
  persona: string,
): DecisionPrompt<CallAction> {
  const tileName = (i: number) => tileText(o.hand.find((t) => t.index === i)!.tile);
  const choices: Choice<CallAction>[] = [{ label: 'Pass', action: { type: 'pass' } }];
  if (o.ron) choices.push({ label: `Declare RON (win on ${tileText(o.tile)})`, action: { type: 'ron' } });
  for (const p of o.pon) choices.push({ label: `PON using ${p.map(tileName).join(' ')}`, action: { type: 'pon', indices: p } });
  for (const k of o.kan) choices.push({ label: `Open KAN using ${k.map(tileName).join(' ')}`, action: { type: 'kan', indices: k } });
  for (const c of o.chi) choices.push({ label: `CHI using ${c.map(tileName).join(' ')}`, action: { type: 'chi', indices: c } });
  const bot = new BotDecider('hard', 1).chooseCall({ state, seat, faces: () => undefined }, o);
  const suggested = Math.max(0, choices.findIndex((c) => sameCall(c.action, bot)));
  const user = [
    describeState(state, seat, o.hand.map((t) => t.tile)),
    `${relSeat(seat, o.from)} discarded ${tileText(o.tile)}${o.windowKind !== 'discard' ? ' (as a kan)' : ''}.`,
    'Choices:',
    ...choices.map((c, i) => `${i + 1}. ${c.label}`),
    `(An efficiency engine would pick ${suggested + 1}.)`,
  ].join('\n');
  return { system: systemPrompt(persona), user, choices, suggested };
}

function sameTurn(a: TurnAction, b: TurnAction): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'discard' && b.type === 'discard') return a.index === b.index && !!a.riichi === !!b.riichi;
  return true;
}

function sameCall(a: CallAction, b: CallAction): boolean {
  if (a.type !== b.type) return false;
  if ('indices' in a && 'indices' in b) return a.indices.join() === b.indices.join();
  return true;
}

export const DECISION_SCHEMA = {
  type: 'object',
  properties: {
    choice: { type: 'integer', description: 'the number of the chosen option' },
    comment: { type: 'string', description: 'a very short in-character line' },
  },
  required: ['choice', 'comment'],
  additionalProperties: false,
} as const;

/** Parse a model reply into a choice index (0-based) and comment; tolerant of extra text. */
export function parseDecision(text: string, count: number): { index: number; comment: string } | null {
  let obj: { choice?: unknown; comment?: unknown } | null = null;
  try {
    obj = JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        obj = JSON.parse(m[0]);
      } catch {
        obj = null;
      }
    }
    if (!obj) {
      const n = text.match(/\d+/);
      if (n) obj = { choice: Number(n[0]) };
    }
  }
  const choice = Number(obj?.choice);
  if (!Number.isInteger(choice) || choice < 1 || choice > count) return null;
  return { index: choice - 1, comment: typeof obj?.comment === 'string' ? obj.comment.slice(0, 80) : '' };
}

export type { FaceLookup };
