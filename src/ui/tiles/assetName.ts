import { TileId, isRed, kindOf, numberOf, suitOf } from '../../engine/tiles';

const HONOR_FILES = ['Ton', 'Nan', 'Shaa', 'Pei', 'Haku', 'Hatsu', 'Chun'];
const SUIT_FILES: Record<string, string> = { m: 'Man', p: 'Pin', s: 'Sou' };

/** Artwork file name for a tile, e.g. "Man3", "Pin5-Dora", "Chun" */
export function tileAssetName(tile: TileId): string {
  const kind = kindOf(tile);
  if (kind >= 27) return HONOR_FILES[kind - 27];
  const base = `${SUIT_FILES[suitOf(kind)]}${numberOf(kind)}`;
  return isRed(tile) ? `${base}-Dora` : base;
}
