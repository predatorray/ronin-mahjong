import { describe, expect, it } from 'vitest';
import { kindOf, parseKinds } from '../engine/tiles';
import { HandResult, MatchState, Seat } from './types';
import { createSim, waitFor } from '../test-support/sim';
import {
  CallScript,
  ScriptDecider,
  TurnScript,
  WallSpec,
  always,
  buildDeck,
  discard,
  rigOverride,
} from '../test-support/rig';
import { applyEvent } from './reducer';

const J1 = '13579m13579p135s';
const J2 = '2468m2468p2468s1z';
const J3 = '13579s11223344z';

interface ScenarioOpts {
  wall: WallSpec;
  turn?: Partial<Record<Seat, TurnScript>>;
  call?: Partial<Record<Seat, CallScript>>;
  rules?: Partial<import('../engine/rules').RuleConfig>;
  multiPeer?: boolean;
}

async function runScenario(o: ScenarioOpts): Promise<{ state: MatchState; result: HandResult; deciders: ScriptDecider[] }> {
  const deciders = [0, 1, 2, 3].map((s) => new ScriptDecider(o.turn?.[s as Seat], o.call?.[s as Seat]));
  const sim = createSim({
    rules: o.rules,
    multiPeer: o.multiPeer ?? false,
    seatKind: 'human',
    deciders: (seat) => deciders[seat],
    shuffleOverride: rigOverride({ 1: buildDeck(o.wall) }),
  });
  await sim.start();
  await waitFor(() => sim.host.state.hand?.step === 'result', 30_000);
  const state = sim.host.state;
  sim.close();
  return { state, result: state.hand!.result!, deciders };
}

const k = (n: string) => parseKinds(n)[0];

describe('scenarios on a rigged wall (real protocol)', () => {
  it('tenhou: dealer wins on the first draw (yakuman, everyone pays 16000)', async () => {
    const { result } = await runScenario({
      wall: { hands: ['234m567m234p678s5s', J1, J2, J3], live: '5s' },
      turn: { 0: always.tsumo },
    });
    expect(result.type).toBe('win');
    expect(result.wins[0].score.yaku.map((y) => y.id)).toContain('tenhou');
    expect(result.deltas).toEqual([48000, -16000, -16000, -16000]);
  });

  it('riichi, ippatsu ron with ura dora; riichi stick returns to the winner', async () => {
    const { result, state } = await runScenario({
      wall: { hands: ['234m567m234p678s5s', J1, J2, J3], live: '1z5s', dora: '9s', ura: '4s' },
      turn: { 0: (o) => (o.riichi.length && o.discards.includes(o.drawn!) ? { type: 'discard', index: o.drawn!, riichi: true } : undefined) },
      call: { 0: always.ron },
    });
    const w = result.wins[0];
    expect(w.seat).toBe(0);
    expect(w.from).toBe(1);
    // riichi on the very first discard is a double riichi
    expect(w.score.yaku.map((y) => y.id).sort()).toEqual(['doubleRiichi', 'ippatsu', 'tanyao']);
    expect(w.score.ura).toBe(2);
    expect(w.score.limit).toBe('haneman');
    expect(result.deltas).toEqual([19000, -18000, 0, 0]);
    expect(state.scores).toEqual([43000, 7000, 25000, 25000]);
    expect(state.riichiSticks).toBe(0);
  });

  it('temporary furiten blocks ron until the next own discard', async () => {
    const seen: boolean[] = [];
    const { result } = await runScenario({
      wall: { hands: ['123m456m789m23p55s', J1, J2, J3], live: '7z1p4p6z1z2z1p', dora: '7s' },
      call: {
        0: (o) => {
          if (kindOf(o.tile) === k('1p') || kindOf(o.tile) === k('4p')) {
            seen.push(o.ron);
            if (seen.length >= 3 && o.ron) return { type: 'ron' };
          }
          return { type: 'pass' };
        },
      },
    });
    // 1st chance passed, 2nd (other wait) is furiten, 3rd after own discard is allowed
    expect(seen.slice(0, 3)).toEqual([true, false, true]);
    expect(result.wins[0].score.yaku.map((y) => y.id).sort()).toEqual(['ittsu', 'pinfu']);
    expect(result.deltas[0]).toBe(5800);
  });

  it('permanent furiten: a wait in your own discards forbids ron', async () => {
    const seen: boolean[] = [];
    await runScenario({
      // seat 0 draws 4p and discards it (tsumogiri) while waiting on 1p/4p
      wall: { hands: ['123m456m789m23p55s', J1, J2, J3], live: '4p1p' },
      call: { 0: (o) => (seen.push(o.ron), { type: 'pass' }) },
      turn: { 1: () => undefined },
    }).catch(() => undefined);
    expect(seen[0]).toBe(false);
  }, 60_000);

  it('pon forbids swap-calling (kuikae) and passes the turn on', async () => {
    let afterPon: number[] | null = null;
    const { state } = await runScenario({
      wall: { hands: ['5z123m456p789s11p2s', '555z13579m1357p9s', J2, J3], live: '9z'.replace('9z', '6z') },
      turn: {
        0: (o) => (o.drawn !== null && o.hand.some((t) => kindOf(t.tile) === k('5z')) ? discard(o, '5z') : undefined),
        1: (o, ctx) => {
          if (ctx.state.hand!.melds[1].length === 1 && afterPon === null) {
            afterPon = o.discards.map((i) => kindOf(o.hand.find((t) => t.index === i)!.tile));
          }
          return undefined;
        },
      },
      call: { 1: (o) => (o.pon.length && kindOf(o.tile) === k('5z') ? { type: 'pon', indices: o.pon[0] } : undefined) },
    }).catch(() => ({ state: null as unknown as MatchState }));
    expect(afterPon).not.toBeNull();
    expect(afterPon!).not.toContain(k('5z'));
    void state;
  }, 60_000);
});

describe('reducer validation', () => {
  it('rejects events from the wrong peer, wrong turn, or with forged keys', async () => {
    const sim = createSim({ multiPeer: true, seatKind: 'human', deciders: () => new ScriptDecider(() => new Promise(() => {}) as never) });
    await sim.start();
    await waitFor(() => sim.host.state.hand?.step === 'turn');
    const st = sim.host.state;
    const h = st.hand!;
    const before = st.rejected.length;
    // seat 1 tries to discard on seat 0's turn
    applyEvent(st, { t: 'discard', h: h.seq, seat: 1, tile: { i: h.hands[1][0], k: [] } }, 'p1');
    // p2 pretends to be seat 0
    applyEvent(st, { t: 'discard', h: h.seq, seat: 0, tile: { i: h.hands[0][0], k: [] } }, 'p2');
    // seat 0 discards with forged shares
    const fake = { i: h.hands[0][0], d: 'abc', s: '00' };
    applyEvent(st, { t: 'discard', h: h.seq, seat: 0, tile: { i: h.hands[0][0], k: [fake, fake, fake, fake] } }, 'p0');
    // stale hand number
    applyEvent(st, { t: 'ready', h: h.seq + 5, seat: 0 }, 'p0');
    // non-host tries to change seats
    applyEvent(st, { t: 'replace', peer: 'p1', seat: 0, info: st.seats[0] }, 'p1');
    const reasons = st.rejected.slice(before).map((r) => r.reason);
    expect(reasons).toEqual(['not your turn', 'not seat controller', 'bad reveal', 'stale hand', 'host only']);
    sim.close();
  });
});

describe('more scenarios', () => {
  it('chi is only offered to the next seat, with every distinct shape', async () => {
    const chiOpts: Record<number, number> = {};
    await runScenario({
      wall: { hands: ['3m' + '19p19s1234567z9m', '1245m' + '13579p' + '1357s', '45m2468p2468s66z9s', '1379m1379p1379s5s'], live: '7s' },
      turn: { 0: (o) => (o.drawn !== null && o.hand.some((t) => kindOf(t.tile) === k('3m')) ? discard(o, '3m') : undefined) },
      call: {
        1: (o) => ((chiOpts[1] ??= o.chi.length), { type: 'pass' }),
        2: (o) => ((chiOpts[2] ??= o.chi.length), { type: 'pass' }),
      },
    });
    expect(chiOpts[1]).toBe(3); // 12m, 24m, 45m
    expect(chiOpts[2]).toBe(0);
  });

  it('daiminkan draws from the dead wall and flips kan dora after the discard', async () => {
    let doraAfter = -1;
    const { state } = await runScenario({
      wall: {
        hands: ['7z123m456p789s11p2s', '777z13579m1357p9s', J2, J3],
        live: '6z',
        rinshan: '8m',
        dora: '1s2s',
      },
      turn: {
        0: (o) => (o.hand.some((t) => kindOf(t.tile) === k('7z')) ? discard(o, '7z') : undefined),
        2: (_o, ctx) => {
          if (doraAfter < 0) doraAfter = ctx.state.hand!.doraFlipped;
          return undefined;
        },
      },
      call: { 1: (o) => (o.kan.length ? { type: 'kan', indices: o.kan[0] } : undefined) },
    });
    const h = state.hand!;
    expect(h.melds[1][0].type).toBe('daiminkan');
    expect(h.discards[1][0].tile >> 2).toBe(k('8m')); // rinshan tile discarded (tsumogiri)
    expect(doraAfter).toBe(2);
    expect(h.faces[127] >> 2).toBe(k('2s'));
  });

  it('chankan: robbing an added kan', async () => {
    const { result } = await runScenario({
      wall: {
        hands: ['3m19p19s123456z9m8p', '33m13579p1357s7z9s', '45m123p456p789s11z', '2468s6z5z8p8m2m9m7p3p4p'],
        live: '7z6z5z1s3m',
        dora: '8m',
      },
      turn: {
        0: (o) => (o.hand.some((t) => kindOf(t.tile) === k('3m')) ? discard(o, '3m') : undefined),
        1: (o) => (o.kakan.length ? { type: 'kakan', index: o.kakan[0] } : undefined),
      },
      call: { 1: (o) => (o.pon.length && kindOf(o.tile) === k('3m') ? { type: 'pon', indices: o.pon[0] } : undefined), 2: always.ron },
    });
    const w = result.wins[0];
    expect(w.seat).toBe(2);
    expect(w.from).toBe(1);
    expect(w.score.yaku.map((y) => y.id)).toEqual(['chankan']);
    expect(result.deltas[2]).toBe(1300);
  });

  it('double ron: both win, honba/sticks go to the closest winner', async () => {
    const { result } = await runScenario({
      wall: { hands: ['5p' + '19m19s1234567z9p', '234m678m345s67p55s', '234m678m345s46p88s', '1379m1379p1379s9s'], live: '1z', dora: '9p' },
      turn: { 0: (o) => (o.hand.some((t) => kindOf(t.tile) === k('5p')) ? discard(o, '5p') : undefined) },
      call: { 1: always.ron, 2: always.ron },
    });
    expect(result.wins.map((w) => w.seat)).toEqual([1, 2]);
    expect(result.deltas[0]).toBeLessThan(0);
    expect(result.deltas[0]).toBe(-(result.deltas[1] + result.deltas[2]));
  });

  it('triple ron is an abortive draw (sanchahou)', async () => {
    const { result } = await runScenario({
      wall: {
        hands: ['5p' + '19m19s1234567z9p', '234m678m345s67p55s', '234m678m345s46p88s', '234m234m77s34p999s'],
        live: '1z',
        dora: '9p',
      },
      turn: { 0: (o) => (o.hand.some((t) => kindOf(t.tile) === k('5p')) ? discard(o, '5p') : undefined) },
      call: { 1: always.ron, 2: always.ron, 3: always.ron },
    });
    expect(result.type).toBe('draw');
    expect(result.draw).toBe('sanchahou');
    expect(result.deltas).toEqual([0, 0, 0, 0]);
  });

  it('kyuushu kyuuhai aborts the hand; dealer keeps the seat', async () => {
    const { result } = await runScenario({
      wall: { hands: ['19m19p19s12345z23m', J1, J2, '13579s5566z77z23p'], live: '5m' },
      turn: { 0: (o) => (o.kyuushu ? { type: 'kyuushu' } : undefined) },
    });
    expect(result.draw).toBe('kyuushu');
  });

  it('suufon renda: four identical wind discards on the first go-around', async () => {
    const { result } = await runScenario({
      wall: { hands: ['1z123m456p789s11p2s', '1z13579m1357p9s9m8p', '1z2468m2468p246s8s', '1z13579s223344z9p'], live: '6z6z6z7z' },
      turn: {
        0: (o) => (o.hand.some((t) => kindOf(t.tile) === k('1z')) ? discard(o, '1z') : undefined),
        1: (o) => (o.hand.some((t) => kindOf(t.tile) === k('1z')) ? discard(o, '1z') : undefined),
        2: (o) => (o.hand.some((t) => kindOf(t.tile) === k('1z')) ? discard(o, '1z') : undefined),
        3: (o) => (o.hand.some((t) => kindOf(t.tile) === k('1z')) ? discard(o, '1z') : undefined),
      },
    });
    expect(result.draw).toBe('suufon');
  });

  it('exhaustive draw: noten payments and dealer renchan', async () => {
    const { result, state } = await runScenario({
      wall: { hands: ['123m456m789m23p55s', J1, J2, J3], dora: '7s', live: '7z' },
      rules: { nagashiMangan: false },
    });
    expect(result.draw).toBe('exhaustive');
    expect(result.tenpai).toContain(0);
    expect(result.deltas[0]).toBeGreaterThan(0);
    expect(result.deltas.reduce((a, b) => a + b, 0)).toBe(0);
    expect(state.hand!.liveNext).toBe(122);
  });

  it('pao: the player who fed the third dragon pays the whole daisangen tsumo', async () => {
    const { result } = await runScenario({
      wall: {
        hands: ['5z19m19p19s1234z8m2m', '55z66z77z123m44p9s9p', '6z2468m2468p246s8s', '7z13579s2234z3p5p6p'],
        live: '9m7p7p6s6s7m7m4m',
        dora: '9p',
      },
      turn: {
        0: (o) => (o.hand.some((t) => kindOf(t.tile) === k('5z')) ? discard(o, '5z') : undefined),
        1: (o, ctx) => {
          if (o.tsumo) return { type: 'tsumo' };
          if (o.drawn !== null) return undefined;
          for (const n of ['9s', '9p']) if (o.hand.some((t) => kindOf(t.tile) === k(n))) return discard(o, n);
          if (ctx.state.hand!.melds[1].length === 3) return discard(o, '1m');
          return undefined;
        },
        2: (o) => (o.hand.some((t) => kindOf(t.tile) === k('6z')) ? discard(o, '6z') : undefined),
        3: (o) => (o.hand.some((t) => kindOf(t.tile) === k('7z')) ? discard(o, '7z') : undefined),
      },
      call: { 1: (o) => (o.pon.length && kindOf(o.tile) >= k('5z') ? { type: 'pon', indices: o.pon[0] } : undefined) },
    });
    const w = result.wins[0];
    expect(w.seat).toBe(1);
    expect(w.score.yaku.map((y) => y.id)).toContain('daisangen');
    expect(w.pao).toBe(3);
    expect(result.deltas).toEqual([0, 32000, 0, -32000]);
  });
});
