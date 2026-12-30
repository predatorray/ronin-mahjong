import { NUM_KINDS, TileId, TileKind, kindOf } from '../engine/tiles';
import { handWaits, knownDoraIndicators } from './helpers';
import type { HandState } from './types';

export interface Wait {
  kind: TileKind;
  /** how many of them the player has not seen yet */
  left: number;
}

/**
 * The kinds that complete a hand of 13 tiles (fewer with melds), with the number of tiles that may still
 * come. `seen` are the concealed tiles the player knows, which can be one more than the hand.
 */
export function countedWaits(h: HandState, concealed: TileId[], meldCount: number, seen: TileId[] = concealed): Wait[] {
  const kinds = handWaits(concealed, meldCount);
  if (kinds.length === 0) return [];
  const gone = new Array<number>(NUM_KINDS).fill(0);
  const count = (t: TileId) => gone[kindOf(t)]++;
  seen.forEach(count);
  knownDoraIndicators(h).forEach(count);
  // a called discard is in the meld already
  for (const pond of h.discards) for (const d of pond) if (d.calledBy === undefined) count(d.tile);
  for (const melds of h.melds) for (const m of melds) m.tiles.forEach(count);
  return kinds.map((kind) => ({ kind, left: Math.max(0, 4 - gone[kind]) }));
}
