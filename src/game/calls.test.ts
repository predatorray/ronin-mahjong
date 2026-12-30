import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from '../engine/rules';
import { CallOptions, openCallOptions } from './actions';
import type { CallWindow } from './types';

const options: CallOptions = { kind: 'call', hand: [], tile: 0, from: 0, windowKind: 'discard', ron: true, pon: [[1, 2]], chi: [[3, 4]], kan: [[5, 6, 7]] };
/** seat 0 discarded; the answers of seats 1, 2 and 3 */
const window = (...answers: (string | null)[]) => ({ kind: 'discard', from: 0, index: 0, tile: 0, responses: [null, ...answers] }) as unknown as CallWindow;
const left = (w: CallWindow, seat: 1 | 2 | 3, rules = {}) => {
  const o = openCallOptions(options, w, seat, { ...DEFAULT_RULES, ...rules });
  return [o.ron && 'ron', o.pon.length && 'pon', o.kan.length && 'kan', o.chi.length && 'chi'].filter(Boolean).join(' ');
};

describe('what is left to call after others have answered', () => {
  it('everything while nobody claims the tile', () => {
    expect(left(window(null, null, null), 1)).toBe('ron pon kan chi');
    expect(left(window(null, 'pass', 'pass'), 1)).toBe('ron pon kan chi');
  });

  it('pon and kan go before chi, ron before all of them', () => {
    expect(left(window(null, 'pon', null), 1)).toBe('ron pon kan');
    expect(left(window(null, 'kan', null), 1)).toBe('ron pon kan');
    expect(left(window(null, 'ron', null), 1)).toBe('ron');
  });

  it('without double ron only the closest player wins, unless a third ron can abort the hand', () => {
    expect(left(window('ron', null, 'pass'), 2)).toBe('ron');
    expect(left(window('ron', null, 'pass'), 2, { doubleRon: false })).toBe('');
    expect(left(window(null, 'ron', 'pass'), 1, { doubleRon: false })).toBe('ron');
    expect(left(window('ron', null, 'ron'), 2, { doubleRon: false, tripleRonAbort: true })).toBe('ron');
  });
});
