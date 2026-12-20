import { Meld, MeldType } from '../engine/hand';
import { parseTileIds, TileId, kindOf, EAST, SOUTH } from '../engine/tiles';
import { WinContext } from '../engine/yaku';

/**
 * Build a WinContext from notation.
 *   hand: concealed tiles including the winning tile, e.g. "123m456p789s11z"
 *   win:  the winning tile, e.g. "1z" (must also be present in `hand`)
 *   melds: e.g. ["pon:555z", "chi:123m", "ankan:1111p", "daiminkan:2222s", "kakan:3333m"]
 */
export function winCtx(
  opts: {
    hand: string;
    win: string;
    melds?: string[];
    tsumo?: boolean;
    seatWind?: number;
    roundWind?: number;
    dealer?: boolean;
    dora?: string;
    ura?: string;
  } & Partial<Omit<WinContext, 'concealed' | 'melds' | 'winTile' | 'doraIndicators' | 'uraIndicators'>>,
): WinContext {
  const used = new Set<TileId>();
  const melds: Meld[] = (opts.melds ?? []).map((m) => {
    const [type, notation] = m.split(':');
    const tiles = parseTileIds(notation, used);
    return {
      type: type as MeldType,
      tiles,
      calledTile: type === 'ankan' ? undefined : tiles[0],
      from: type === 'ankan' ? undefined : 0,
    };
  });
  const concealed = parseTileIds(opts.hand, used);
  const winKind = kindOf(parseTileIds(opts.win, new Set())[0]);
  const winTile = concealed.find((t) => kindOf(t) === winKind);
  if (winTile === undefined) throw new Error(`win tile ${opts.win} not in hand ${opts.hand}`);
  const { hand: _h, win: _w, melds: _m, tsumo, seatWind, roundWind, dealer, dora, ura, ...rest } = opts;
  return {
    concealed,
    melds,
    winTile,
    isTsumo: !!tsumo,
    seatWind: seatWind ?? SOUTH,
    roundWind: roundWind ?? EAST,
    isDealer: !!dealer,
    doraIndicators: dora ? parseTileIds(dora, new Set()).map(kindOf) : [],
    uraIndicators: ura ? parseTileIds(ura, new Set()).map(kindOf) : [],
    ...rest,
  };
}
