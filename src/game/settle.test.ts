import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from '../engine/rules';
import { createMatch, startHand } from './reducer';
import { advanceAfterResult, computeFinal, isLastHand, rankSeats } from './settle';
import { HandResult, MatchState, Seat } from './types';
import { createSim, waitFor } from '../test-support/sim';

function playing(scores: number[], roundWind = 0, kyoku = 1, honba = 0): MatchState {
  const st = createMatch('host');
  st.phase = 'playing';
  st.seats = [0, 1, 2, 3].map((s) => ({ controller: 'host', name: `P${s}`, avatar: 'a', kind: 'bot' as const }));
  st.scores = scores.slice();
  st.roundWind = roundWind;
  st.kyoku = kyoku;
  st.honba = honba;
  startHand(st);
  return st;
}

function finish(st: MatchState, r: Partial<HandResult>) {
  st.hand!.result = {
    seq: st.hand!.seq,
    roundWind: st.roundWind,
    kyoku: st.kyoku,
    honba: st.honba,
    type: 'draw',
    wins: [],
    tenpai: [],
    nagashi: [],
    deltas: [0, 0, 0, 0],
    scoresAfter: st.scores.slice(),
    doraIndicators: [],
    uraIndicators: [],
    hands: [[], [], [], []],
    ...r,
  } as HandResult;
  const last = isLastHand(st);
  advanceAfterResult(st);
  // what the result screen announces is what happens
  expect(st.phase).toBe(last ? 'ended' : 'playing');
}

const win = (seat: Seat) => ({ type: 'win' as const, wins: [{ seat } as HandResult['wins'][number]] });

describe('round progression', () => {
  it('non-dealer win rotates the dealer and resets honba', () => {
    const st = playing([25000, 25000, 25000, 25000], 0, 1, 2);
    finish(st, win(2));
    expect([st.kyoku, st.honba, st.hand!.dealer]).toEqual([2, 0, 1]);
  });

  it('dealer win is renchan with +1 honba', () => {
    const st = playing([25000, 25000, 25000, 25000]);
    finish(st, win(0));
    expect([st.kyoku, st.honba, st.hand!.dealer]).toEqual([1, 1, 0]);
  });

  it('exhaustive draw: dealer tenpai keeps, noten rotates; honba +1 either way', () => {
    const a = playing([25000, 25000, 25000, 25000]);
    finish(a, { draw: 'exhaustive', tenpai: [0] });
    expect([a.kyoku, a.honba]).toEqual([1, 1]);
    const b = playing([25000, 25000, 25000, 25000]);
    finish(b, { draw: 'exhaustive', tenpai: [1] });
    expect([b.kyoku, b.honba]).toEqual([2, 1]);
  });

  it('abortive draws keep the dealer', () => {
    const st = playing([25000, 25000, 25000, 25000], 0, 3);
    finish(st, { draw: 'kyuushu' });
    expect([st.kyoku, st.honba]).toEqual([3, 1]);
  });

  it('East 4 → South 1', () => {
    const st = playing([25000, 25000, 25000, 25000], 0, 4);
    finish(st, win(1));
    expect([st.roundWind, st.kyoku, st.hand!.dealer]).toEqual([1, 1, 0]);
  });

  it('South 4 ends when someone has 30000; otherwise West round', () => {
    const end = playing([31000, 24000, 23000, 22000], 1, 4);
    finish(end, win(0));
    expect(end.phase).toBe('ended');
    const west = playing([28000, 24000, 24000, 24000], 1, 4);
    finish(west, win(0));
    expect(west.phase).toBe('playing');
    expect([west.roundWind, west.kyoku]).toEqual([2, 1]);
  });

  it('West round is sudden death and West 4 is the hard limit', () => {
    const sd = playing([30000, 24000, 23000, 23000], 2, 1);
    finish(sd, win(2));
    expect(sd.phase).toBe('ended');
    const limit = playing([29000, 24000, 24000, 23000], 2, 4);
    finish(limit, win(0));
    expect(limit.phase).toBe('ended');
  });

  it('agari-yame: oorasu dealer in first place with 30000+ ends the game', () => {
    const st = playing([22000, 24000, 23000, 31000], 1, 4); // dealer of S4 is seat 3
    finish(st, win(3));
    expect(st.phase).toBe('ended');
    const notTop = playing([35000, 24000, 10000, 31000], 1, 4);
    finish(notTop, win(3));
    expect(notTop.phase).toBe('playing');
    const off = playing([22000, 24000, 23000, 31000], 1, 4);
    off.rules = { ...DEFAULT_RULES, agariYame: false };
    finish(off, win(3));
    expect(off.phase).toBe('playing');
  });

  it('bust ends the game immediately', () => {
    const st = playing([60000, 25000, 16000, -1000], 0, 1);
    finish(st, win(1));
    expect(st.phase).toBe('ended');
  });

  it('final standings: oka to first, uma, leftover sticks, seat-order tie break', () => {
    const st = playing([30000, 30000, 20000, 18000]);
    st.riichiSticks = 2;
    const f = computeFinal(st);
    expect(f.map((x) => x.seat)).toEqual([0, 1, 2, 3]);
    expect(f[0].score).toBe(32000);
    // (32000-30000)/1000 + 15 + 20 oka
    expect(f[0].points).toBe(37);
    expect(f[1].points).toBe(5);
    expect(f[2].points).toBe(-15);
    expect(f[3].points).toBe(-27);
    expect(f.reduce((a, x) => a + x.points, 0)).toBe(0);
    expect(rankSeats([1, 5, 5, 0])).toEqual([1, 2, 0, 3]);
  });
});

describe('soak: several full games with different seeds and bot levels', () => {
  for (const [seed, multi] of [
    [11, true],
    [12, false],
    [13, true],
  ] as const) {
    it(`hanchan seed=${seed} multiPeer=${multi}`, async () => {
      const sim = createSim({ seed, multiPeer: multi, levels: ['easy', 'normal', 'hard', 'normal'] });
      await sim.start();
      await waitFor(() => sim.clients.every((c) => c.state.phase === 'ended'), 150_000);
      const st = sim.host.state;
      expect(st.scores.reduce((a, b) => a + b, 0)).toBe(100_000);
      expect(st.final!.reduce((a, x) => a + x.points, 0)).toBeCloseTo(0, 5);
      for (const c of sim.clients) expect(c.state.scores).toEqual(st.scores);
      // every hand passed the audit (or was a win/draw with a full deck)
      expect(st.history.every((r) => r.note === undefined)).toBe(true);
      sim.close();
    }, 200_000);
  }
});
