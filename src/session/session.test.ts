import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameSession } from './session';
import { DEFAULT_SETTINGS, botPace, loadSettings, readSettings, saveSettings, Settings } from './settings';
import { HumanDecider } from './human';
import { defaultTurnAction, sanitizeCall, sanitizeTurn } from './decider';
import { waitFor } from '../test-support/sim';
import { MemStorage } from '../test-support/storage';
import { buildDeck } from '../test-support/rig';
import { applyEvent, createMatch } from '../game/reducer';
import type { CallOptions, TurnOptions } from '../game/actions';

const settings = (p: Partial<Settings> = {}): Settings => ({
  ...DEFAULT_SETTINGS,
  botDelayMs: 0,
  ...p,
  rules: { ...DEFAULT_SETTINGS.rules, sraBits: 32, turnSeconds: 0, callSeconds: 0, ...p.rules },
});

describe('settings', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemStorage()));
  afterEach(() => vi.unstubAllGlobals());
  it('round-trips and merges with defaults', () => {
    expect(loadSettings().avatar).toBe('sakura');
    saveSettings({ ...DEFAULT_SETTINGS, name: 'Rin', ai: { ...DEFAULT_SETTINGS.ai, anthropicKey: 'k' } });
    const s = loadSettings();
    expect(s.name).toBe('Rin');
    expect(s.ai.anthropicKey).toBe('k');
    expect(s.ai.anthropicModel).toBe('claude-opus-5-5');
    localStorage.setItem('ronin-settings-v1', '{broken');
    expect(loadSettings().name).toBe('');
  });

  it('reads the settings of earlier versions', () => {
    // a slider for the delay of the bots became three speeds
    expect(readSettings({ botDelayMs: 200 }).botSpeed).toBe('fast');
    expect(readSettings({ botDelayMs: 900 }).botSpeed).toBe('normal');
    expect(readSettings({ botDelayMs: 2000 }).botSpeed).toBe('slow');
    expect(readSettings({ botDelayMs: 200, botSpeed: 'slow' })).toMatchObject({ botSpeed: 'slow' });
    expect(readSettings({ botDelayMs: 200 }).botDelayMs).toBeUndefined();
    const s = readSettings({ rules: { redFives: false } as never });
    expect(s.rules).toEqual({ ...DEFAULT_SETTINGS.rules, redFives: false });
    expect(s.calculatorRules).toEqual(DEFAULT_SETTINGS.rules);
    expect(botPace({ ...s, botSpeed: 'fast' })).toBeLessThan(botPace({ ...s, botSpeed: 'slow' }));
    expect(botPace({ ...s, botDelayMs: 0 })).toBe(0);
  });
});

describe('GameSession (local)', () => {
  it('fills empty seats with distinct bots and changes the strength of all bots', async () => {
    const s = GameSession.local(settings({ avatar: 'rin' }));
    await waitFor(() => s.canStart());
    await s.setSeat(1, null);
    await s.setSeat(2, s.aiSeat('mei', 'openai', 'm'));
    await s.setSeat(3, null);
    await waitFor(() => s.state.lobbySeats.filter(Boolean).length === 2);
    await s.fillWithBots('hard');
    await waitFor(() => s.canStart());
    const seats = s.state.lobbySeats.map((x) => x!);
    expect(seats.map((x) => x.kind)).toEqual(['human', 'bot', 'ai', 'bot']);
    expect(seats[1].botLevel).toBe('hard');
    expect(new Set(seats.map((x) => x.avatar)).size).toBe(4);
    await s.setBotLevel('easy');
    await waitFor(() => s.state.lobbySeats[3]!.botLevel === 'easy');
    expect(s.state.lobbySeats.map((x) => x!.botLevel)).toEqual([undefined, 'easy', undefined, 'easy']);
    s.close();
  });

  it('seats the player with three bots, starts, prompts the human and finishes a hand', async () => {
    const wall = buildDeck({ hands: ['123m456m789m23p55s', '13579m13579p135s', '2468m2468p2468s1z', '13579s11223344z'], live: '7z', dora: '7s' });
    const s = GameSession.local(settings({ name: 'Me', avatar: 'rin' }), { rig: { 1: wall }, bots: 'tsumogiri' });
    await waitFor(() => s.state.lobbySeats.every(Boolean));
    expect(s.state.lobbySeats[0]).toMatchObject({ kind: 'human', name: 'Me', avatar: 'rin' });
    expect(new Set(s.state.lobbySeats.map((x) => x!.avatar)).size).toBe(4);
    expect(s.canStart()).toBe(true);
    s.setSeat(3, s.aiSeat(s.unusedAvatar(), 'languageModel'));
    await waitFor(() => s.state.lobbySeats[3]?.kind === 'ai');
    s.setSeat(3, s.botSeat('aoi', 'easy'));
    await waitFor(() => s.state.lobbySeats[3]?.kind === 'bot');
    await s.start();
    await waitFor(() => s.state.phase === 'playing');
    expect(s.mySeats()).toEqual([0]);
    expect(s.viewSeat()).toBe(0);
    // riichi through the human prompt
    const human = s.humans.get(0)!;
    await waitFor(() => human.prompt?.kind === 'turn', 20_000);
    const p = human.prompt!;
    if (p.kind !== 'turn') throw new Error('turn expected');
    expect(p.options.riichi).toContain(p.options.drawn);
    p.resolve({ type: 'discard', index: p.options.drawn!, riichi: true });
    await waitFor(() => s.bubbles.some((b) => b.seat === 0), 10_000);
    expect(s.bubbles[0].text).toMatch(/Riichi/);
    // in riichi the human auto-discards; play on until the exhaustive draw
    await waitFor(() => {
      const pr = human.prompt;
      if (pr?.kind === 'call') pr.resolve({ type: 'pass' });
      // drawing a winning tile in riichi offers tsumo, so no auto-discard: decline and discard it
      if (pr?.kind === 'turn') pr.resolve({ type: 'discard', index: pr.options.discards[0] });
      return s.state.hand?.step === 'result';
    }, 60_000);
    expect(s.state.hand!.result!.draw).toBe('exhaustive');
    expect(s.state.hand!.result!.tenpai).toContain(0);
    s.ready(0);
    await waitFor(() => s.state.hand?.seq === 2, 10_000);
    s.close();
  }, 90_000);

  it('host replaces a seat with a bot (aborts the running hand)', async () => {
    const s = GameSession.local(settings(), { bots: 'tsumogiri' });
    await waitFor(() => s.canStart());
    await s.start();
    await waitFor(() => s.state.hand?.step === 'turn');
    await s.replaceWithBot(2);
    await waitFor(() => s.state.hand?.step === 'result');
    expect(s.state.hand!.result!.draw).toBe('aborted');
    expect(s.state.seats[2]).toMatchObject({ kind: 'bot', name: 'Rin', controller: 'local' });
    s.close();
  });
});

describe('HumanDecider', () => {
  const turnOpts = (): TurnOptions => ({
    kind: 'turn',
    hand: [
      { index: 1, tile: 0 },
      { index: 2, tile: 4 },
    ],
    drawn: 2,
    discards: [1, 2],
    riichi: [],
    tsumo: false,
    ankan: [],
    kakan: [],
    kyuushu: false,
  });
  const callOpts = (o: Partial<CallOptions> = {}): CallOptions => ({
    kind: 'call',
    hand: [],
    tile: 8,
    from: 1,
    windowKind: 'discard',
    ron: false,
    pon: [[1, 2]],
    chi: [],
    kan: [],
    ...o,
  });
  const ctx = {} as never;

  it('times out to tsumogiri / pass', async () => {
    const h = new HumanDecider(() => ({ turn: 0.05, call: 0.05, autoRiichiDiscard: true }));
    const changes: number[] = [];
    h.subscribe(() => changes.push(1));
    expect(await h.decideTurn(ctx, turnOpts())).toEqual({ type: 'discard', index: 2 });
    expect(await h.decideCall(ctx, callOpts())).toEqual({ type: 'pass' });
    expect(changes.length).toBeGreaterThan(0);
    expect(h.prompt).toBeNull();
  });

  it('auto-passes calls without choices and auto-discards in riichi', async () => {
    const h = new HumanDecider(() => ({ turn: 0, call: 0, autoRiichiDiscard: true }));
    expect(await h.decideCall(ctx, callOpts({ pon: [] }))).toEqual({ type: 'pass' });
    const o = { ...turnOpts(), discards: [2] };
    expect(await h.decideTurn(ctx, o)).toEqual({ type: 'discard', index: 2 });
  });

  it('wins by itself and leaves the tiles of others alone when it is told to', async () => {
    const aids = { autoWin: true, noCalls: true };
    const h = new HumanDecider(() => ({ turn: 0, call: 0, autoRiichiDiscard: true, ...aids }));
    expect(await h.decideTurn(ctx, { ...turnOpts(), tsumo: true })).toEqual({ type: 'tsumo' });
    expect(await h.decideCall(ctx, callOpts({ ron: true }))).toEqual({ type: 'ron' });
    expect(await h.decideCall(ctx, callOpts())).toEqual({ type: 'pass' });
    // without "auto win", a win is still offered
    aids.autoWin = false;
    void h.decideCall(ctx, callOpts({ ron: true }));
    expect(h.prompt?.kind).toBe('call');
    h.cancel();
  });

  it('withdraws calls that have lost to those of others', async () => {
    const h = new HumanDecider(() => ({ turn: 0, call: 0, autoRiichiDiscard: true }));
    const o = callOpts({ chi: [[3, 4]] });
    const pending = h.decideCall(ctx, o);
    h.update({ ...o, chi: [] });
    expect(h.prompt!.options).toMatchObject({ chi: [], pon: [[1, 2]] });
    h.update({ ...o, chi: [], pon: [] });
    expect(await pending).toEqual({ type: 'pass' });
    expect(h.prompt).toBeNull();
  });

  it('resolves from the UI and ignores stale resolves after cancel', async () => {
    const h = new HumanDecider(() => ({ turn: 0, call: 0, autoRiichiDiscard: false }));
    const pending = h.decideTurn(ctx, turnOpts());
    const p = h.prompt!;
    p.resolve({ type: 'discard', index: 1 } as never);
    expect(await pending).toEqual({ type: 'discard', index: 1 });
    void h.decideCall(ctx, callOpts());
    const stale = h.prompt!;
    h.cancel();
    expect(h.prompt).toBeNull();
    stale.resolve({ type: 'pass' } as never); // no throw, no effect
  });
});

describe('decider helpers', () => {
  it('sanitizes illegal actions', () => {
    const o: TurnOptions = { kind: 'turn', hand: [], drawn: 5, discards: [5, 6], riichi: [6], tsumo: false, ankan: [[1, 2, 3, 4]], kakan: [9], kyuushu: false };
    expect(sanitizeTurn(o, { type: 'discard', index: 7 })).toBeNull();
    expect(sanitizeTurn(o, { type: 'discard', index: 5, riichi: true })).toBeNull();
    expect(sanitizeTurn(o, { type: 'discard', index: 6, riichi: true })).not.toBeNull();
    expect(sanitizeTurn(o, { type: 'tsumo' })).toBeNull();
    expect(sanitizeTurn(o, { type: 'kyuushu' })).toBeNull();
    expect(sanitizeTurn(o, { type: 'ankan', indices: [4, 3, 2, 1] })).not.toBeNull();
    expect(sanitizeTurn(o, { type: 'kakan', index: 9 })).not.toBeNull();
    expect(sanitizeTurn(o, null)).toBeNull();
    expect(defaultTurnAction({ ...o, drawn: null })).toEqual({ type: 'discard', index: 6 });
    const c: CallOptions = { kind: 'call', hand: [], tile: 0, from: 0, windowKind: 'discard', ron: false, pon: [[1, 2]], chi: [[3, 4]], kan: [] };
    expect(sanitizeCall(c, { type: 'ron' })).toBeNull();
    expect(sanitizeCall(c, { type: 'pon', indices: [2, 1] })).not.toBeNull();
    expect(sanitizeCall(c, { type: 'chi', indices: [3, 5] })).toBeNull();
    expect(sanitizeCall(c, { type: 'kan', indices: [1, 2, 3] })).toBeNull();
    expect(sanitizeCall(c, { type: 'pass' })).toEqual({ type: 'pass' });
  });
});

describe('lobby events', () => {
  it('validates joins, seats, rules and start', () => {
    const st = createMatch('host');
    applyEvent(st, { t: 'join', peer: 'a', name: 'A very long name that will be cut off', avatar: 'yuki' }, 'a');
    expect(st.peers.a.name.length).toBeLessThanOrEqual(24);
    applyEvent(st, { t: 'join', peer: 'b', name: 'B', avatar: 'x' }, 'a'); // spoofed
    applyEvent(st, { t: 'seats', peer: 'a', seats: [null, null, null, null] }, 'a'); // not host
    applyEvent(st, { t: 'seats', peer: 'host', seats: [null, null] as never }, 'host'); // malformed
    applyEvent(st, { t: 'start', peer: 'host', seats: [null, null, null, null] as never, rules: st.rules }, 'host');
    applyEvent(st, { t: 'rules', peer: 'host', rules: { ...st.rules, length: 'east' } }, 'host');
    expect(st.rules.length).toBe('east');
    const seat = { controller: 'a', name: 'A', avatar: 'yuki', kind: 'human' as const };
    applyEvent(st, { t: 'seats', peer: 'host', seats: [seat, null, null, null] }, 'host');
    applyEvent(st, { t: 'leave', peer: 'a' }, 'a');
    expect(st.peers.a.present).toBe(false);
    expect(st.lobbySeats[0]).toBeNull();
    expect(st.rejected.map((r) => r.reason)).toEqual(['peer mismatch', 'host only', 'bad seats', 'need 4 seats']);
    applyEvent(st, { t: 'replace', peer: 'host', seat: 0, info: seat }, 'host');
    expect(st.rejected[st.rejected.length - 1].reason).toBe('not playing');
  });
});
