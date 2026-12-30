import { describe, expect, it } from 'vitest';
import { kindOf, kindToString } from '../engine/tiles';
import { buildDeck } from '../test-support/rig';
import { DORA_START, HandState } from './types';
import { countedWaits } from './waits';

const deck = buildDeck({ hands: ['123m456m789m23p55s', '1p4p13579m1357p13s', '2468m2468p2468s1z', '13579s11223344z'], dora: '1p' });
const hand = deck.slice(0, 13);

function table(p: Partial<HandState> = {}): HandState {
  return { deck: [], faces: { [DORA_START]: deck[DORA_START] }, doraFlipped: 1, discards: [[], [], [], []], melds: [[], [], [], []], ...p } as unknown as HandState;
}
const waits = (h: HandState, tiles = hand, seen = tiles) => countedWaits(h, tiles, 0, seen).map((w) => [kindToString(w.kind), w.left]);

describe('counted waits', () => {
  it('leaves out what the player has seen', () => {
    // one 1p is the dora indicator
    expect(waits(table())).toEqual([['1p', 3], ['4p', 4]]);
    const [p1, p4] = [deck[13], deck[14]];
    expect([p1, p4].map((t) => kindToString(kindOf(t)))).toEqual(['1p', '4p']);
    const pond = [[], [{ tile: p4 }, { tile: p1, calledBy: 2 }], [], []] as unknown as HandState['discards'];
    const melds = [[], [], [{ type: 'chi', tiles: [p1, hand[9], hand[10]] }], []] as unknown as HandState['melds'];
    expect(waits(table({ discards: pond, melds }))).toEqual([['1p', 2], ['4p', 3]]);
  });

  it('counts the tile that is about to be discarded', () => {
    expect(waits(table(), hand, [...hand, deck[14]])).toEqual([['1p', 3], ['4p', 3]]);
  });

  it('is empty for a hand that is not ready', () => {
    expect(waits(table(), deck.slice(26, 39))).toEqual([]);
  });
});
