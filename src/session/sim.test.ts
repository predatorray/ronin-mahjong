import { describe, expect, it } from 'vitest';
import { createSim, waitFor } from '../test-support/sim';

const BAD_REASONS = /bad reveal|no yaku|bad share|kuikae|tile not in hand|not a sequence|invalid ron|audit/;

describe('headless full match (4 peers, bots, fair-deal protocol)', () => {
  it('plays an east-only game to the end with identical state on every peer', async () => {
    const sim = createSim({ rules: { length: 'east' }, seed: 3 });
    await sim.start();
    await waitFor(() => sim.clients.every((c) => c.state.phase === 'ended'), 120_000);
    const [a, ...rest] = sim.clients.map((c) => c.state);
    for (const s of rest) {
      expect(s.scores).toEqual(a.scores);
      expect(s.history.length).toBe(a.history.length);
      expect(s.final).toEqual(a.final);
    }
    // conservation of points: starting total, riichi sticks are handed to the winner at the end
    expect(a.scores.reduce((x, y) => x + y, 0)).toBe(100_000);
    // the deal is genuinely random: an east-only game has at least 4 hands unless someone busts
    expect(a.history.length).toBeGreaterThanOrEqual(1);
    if (a.history.length < 4) expect(Math.min(...a.scores)).toBeLessThan(0);
    for (const r of a.history) {
      expect(r.deltas.reduce((x, y) => x + y, 0) % 1000).toBe(0);
    }
    const bad = sim.clients.flatMap((c) => c.state.rejected).filter((r) => BAD_REASONS.test(r.reason));
    expect(bad).toEqual([]);
    sim.close();
  }, 180_000);
});
