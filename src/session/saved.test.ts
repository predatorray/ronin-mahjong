import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameSession } from './session';
import { DEFAULT_SETTINGS, Settings } from './settings';
import { forgetRoom, loadGame, rememberRoom, savedGame, savedRoom } from './saved';
import { waitFor } from '../test-support/sim';
import { MemStorage } from '../test-support/storage';

const settings: Settings = {
  ...DEFAULT_SETTINGS,
  name: 'Me',
  botDelayMs: 0,
  rules: { ...DEFAULT_SETTINGS.rules, sraBits: 32, turnSeconds: 0, callSeconds: 0 },
};

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemStorage());
  vi.stubGlobal('sessionStorage', new MemStorage());
});
afterEach(() => vi.unstubAllGlobals());

/** Discards drawn tiles and passes until the condition holds. */
async function play(s: GameSession, until: () => boolean) {
  await waitFor(() => {
    if (until()) return true;
    const p = s.humans.get(0)?.prompt;
    if (p?.kind === 'turn') p.resolve({ type: 'discard', index: p.options.discards[p.options.discards.length - 1] });
    if (p?.kind === 'call') p.resolve({ type: 'pass' });
    return false;
  }, 30_000);
}

describe('a stored game', () => {
  it('continues in the same position, with the same tiles', async () => {
    const first = GameSession.local(settings, undefined, true);
    await waitFor(() => first.canStart());
    expect(savedGame()).toBeNull();
    await first.start();
    await play(first, () => first.state.hand?.step === 'turn' && first.state.hand.turn === 0 && first.state.hand.discardCount[0] >= 2 && !!first.humans.get(0)?.prompt);
    const hand = (s: GameSession) => s.humans.get(0)!.prompt!.options.hand.map((x) => x.tile);
    const tiles = hand(first);
    first.close();
    expect(savedGame()).toEqual({ mode: 'local' });

    const second = GameSession.resume(settings, loadGame()!);
    await waitFor(() => !!second.humans.get(0)?.prompt, 20_000);
    expect(hand(second)).toEqual(tiles);
    expect(second.state.hand!.discards).toEqual(first.state.hand!.discards);
    expect(second.state.seats).toEqual(first.state.seats);
    // nothing of the past is announced again
    expect(second.bubbles).toEqual([]);

    // and it goes on from there
    const before = second.state.hand!.discardCount[0];
    await play(second, () => second.state.hand!.step === 'result' || second.state.hand!.discardCount[0] > before);
    expect(second.state.rejected).toEqual([]);

    // leaving it for good
    await second.leave();
    second.close();
    expect(savedGame()).toBeNull();
  }, 60_000);

  it('is not kept without `save`, and broken ones are ignored', async () => {
    const s = GameSession.local(settings);
    await waitFor(() => s.canStart());
    await s.start();
    await waitFor(() => s.state.phase === 'playing');
    s.close();
    expect(loadGame()).toBeNull();
    localStorage.setItem('ronin-game-v1', '{"v":1,"base":');
    expect(loadGame()).toBeNull();
    localStorage.setItem('ronin-game-v1', '{"v":2}');
    expect(loadGame()).toBeNull();
  });
});

describe('the room of this tab', () => {
  it('is remembered until the game ends', () => {
    expect(savedRoom()).toBeNull();
    rememberRoom('abc234', true);
    expect(savedRoom()).toEqual({ room: 'abc234', host: true });
    expect(savedGame()).toEqual({ mode: 'online', room: 'abc234', host: true });
    forgetRoom();
    expect(savedGame()).toBeNull();
  });
});
