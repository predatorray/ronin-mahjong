import { describe, expect, it } from 'vitest';
import { doraFromIndicator, kindOf, parseTileIds } from '../../engine/tiles';
import { bonusOf } from './bonus';

const id = (s: string) => parseTileIds(s)[0];
const dora = (indicator: string) => new Set([doraFromIndicator(kindOf(id(indicator)))]);

describe('bonusOf', () => {
  it('marks dora, red fives and red fives that are also dora', () => {
    const tiles = { dora: dora('4m'), redFives: true };
    expect(bonusOf(id('5m'), tiles)).toBe('dora');
    expect(bonusOf(id('0m'), tiles)).toBe('red-dora');
    expect(bonusOf(id('0p'), tiles)).toBe('red');
    expect(bonusOf(id('5p'), tiles)).toBeUndefined();
    expect(bonusOf(id('4m'), tiles)).toBeUndefined();
  });

  it('treats red fives as ordinary tiles when the rule is off', () => {
    const tiles = { dora: dora('4m'), redFives: false };
    expect(bonusOf(id('0p'), tiles)).toBeUndefined();
    expect(bonusOf(id('0m'), tiles)).toBe('dora');
  });
});
