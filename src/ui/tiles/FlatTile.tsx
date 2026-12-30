/** Tiles drawn flat, as in results and menus, and rows of them. Sizes are widths of a tile. */
import { CSSProperties, ReactNode, memo } from 'react';
import { TileId, compareTiles } from '../../engine/tiles';
import type { MeldType } from '../../engine/hand';
import { ROSE } from '../kit/colors';
import { TileFace, tileLabel } from './TileFace';

/** height of a tile, relative to its width */
export const TILE_HEIGHT = 4 / 3;
/** melds are a little smaller than the hand, and stand a little apart from it */
const MELD = 0.86;
const GAP = 0.3;

const times = (w: number | string, n: number) => (typeof w === 'number' ? w * n : `calc(${w} * ${n})`);

export const FlatTile = memo(function FlatTile({
  tile,
  w,
  back,
  sideways,
  label,
  outlined,
  style,
}: {
  tile?: TileId;
  /** px, or a CSS length */
  w: number | string;
  back?: boolean;
  sideways?: boolean;
  label?: boolean;
  /** the tile that won, or the one that is called */
  outlined?: boolean;
  style?: CSSProperties;
}) {
  const shown = tile !== undefined && !back;
  const h = times(w, TILE_HEIGHT);
  const face = (
    <span
      style={{
        display: 'block',
        width: w,
        height: h,
        borderRadius: times(w, 0.12),
        boxShadow: outlined ? `inset 0 0 0 ${times(w, 0.07)} ${ROSE}` : undefined,
        filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.22))',
        ...(sideways ? { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%) rotate(-90deg)' } : {}),
      }}
    >
      <TileFace tile={tile} back={!shown} showLabel={label} />
      {outlined && (
        <span style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', border: `solid ${ROSE}`, borderWidth: times(w, 0.07), pointerEvents: 'none' }} />
      )}
    </span>
  );
  return (
    <span
      data-tile={shown ? tileLabel(tile) : undefined}
      style={{ position: 'relative', display: 'block', flexShrink: 0, width: sideways ? h : w, height: sideways ? w : h, ...style }}
    >
      {face}
    </span>
  );
});

export interface LaidMeld {
  type: MeldType;
  tiles: readonly TileId[];
  calledTile?: TileId;
  addedTile?: TileId;
  from?: number;
}

export interface LaidTile {
  tile: TileId;
  back?: boolean;
  sideways?: boolean;
  /** the tile that lies above it, added to a pon */
  above?: TileId;
}

/** How a meld of a seat lies on the table: the called tile is turned, on the side of the player it came from. */
export function layMeld(m: LaidMeld, seat: number): LaidTile[] {
  if (m.type === 'ankan') {
    // the outer tiles lie face down, so a red five goes inside
    const tiles = [...m.tiles].sort((a, b) => a - b);
    return [tiles[1], tiles[0], tiles[2], tiles[3]].map((tile, i) => ({ tile, back: i === 0 || i === 3 }));
  }
  const from = m.from === undefined ? 3 : (m.from - seat + 4) % 4;
  const called = m.calledTile ?? m.tiles[0];
  const laid: LaidTile[] = m.tiles.filter((t) => t !== called && t !== m.addedTile).map((tile) => ({ tile }));
  laid.splice(from === 3 ? 0 : from === 2 ? 1 : laid.length, 0, { tile: called, sideways: true, above: m.addedTile });
  return laid;
}

/** The width of a meld in tiles */
export function meldWidth(m: LaidMeld): number {
  return m.type === 'ankan' ? 4 : m.tiles.length - (m.addedTile === undefined ? 0 : 1) - 1 + TILE_HEIGHT;
}

/** The tiles of a call, with the called tile lying sideways. */
export function MeldRow({ meld, seat = 0, w, label }: { meld: LaidMeld; seat?: number; w: number | string; label?: boolean }) {
  return (
    <span data-meld={meld.type} style={{ display: 'flex', alignItems: 'flex-end', flexShrink: 0 }}>
      {layMeld(meld, seat).map((t) => (
        <span key={t.tile}>
          {t.above !== undefined && <FlatTile tile={t.above} w={w} sideways label={label} />}
          <FlatTile tile={t.tile} w={w} back={t.back} sideways={t.sideways} label={label} />
        </span>
      ))}
    </span>
  );
}

/** Makes a row of so many tiles as large as it fits, up to `max` px. Inside, `var(--tile)` is the width of a tile. */
export function FittedRow({ units, max, children, justify }: { units: number; max: number; children: ReactNode; justify?: string }) {
  return (
    <span style={{ display: 'block', width: '100%', containerType: 'inline-size' }}>
      <span style={{ ['--tile' as string]: `min(${max}px, 100cqw / ${units.toFixed(3)})`, display: 'flex', alignItems: 'flex-end', justifyContent: justify }}>{children}</span>
    </span>
  );
}

/** How many tiles wide a hand with its melds is */
export function handUnits(tiles: number, win: boolean, melds: readonly LaidMeld[]): number {
  return tiles + (win ? 1 + GAP : 0) + melds.reduce((sum, m) => sum + GAP + meldWidth(m) * MELD, 0);
}

export const afterGap = { marginLeft: `calc(var(--tile) * ${GAP})` } as const;
export const MELD_TILE = `calc(var(--tile) * ${MELD})`;

/** A hand as in results: closed tiles, the winning tile, then the melds. */
export function HandRow({ hand, win, melds, seat = 0, max }: { hand: readonly TileId[]; win?: TileId; melds: readonly LaidMeld[]; seat?: number; max: number }) {
  const closed = hand.filter((t) => t !== win).sort(compareTiles);
  return (
    <FittedRow units={handUnits(closed.length, win !== undefined, melds)} max={max}>
      {closed.map((t) => (
        <FlatTile key={t} tile={t} w="var(--tile)" />
      ))}
      {win !== undefined && <FlatTile tile={win} w="var(--tile)" outlined style={afterGap} />}
      {melds.map((m) => (
        <span key={m.tiles[0]} style={afterGap}>
          <MeldRow meld={m} seat={seat} w={MELD_TILE} />
        </span>
      ))}
    </FittedRow>
  );
}
