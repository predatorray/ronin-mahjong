/**
 * The player's hand at the bottom of the screen, with the melds on the right. A tap lifts a tile and
 * another one discards it, or swipe it up. With `quickDiscard`, one tap is enough.
 */
import { KeyboardEvent, PointerEvent, memo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import type { TileId } from '../../engine/tiles';
import type { MeldState, Seat } from '../../game/types';
import { useT } from '../i18n';
import { ROSE } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { MeldRow, TILE_HEIGHT } from '../tiles/FlatTile';
import { TileFace, TileStyle, tileLabel, useTileStyle } from '../tiles/TileFace';
import { DRAWN_GAP, MELD_GAP, MELD_SCALE, THICKNESS, TableLayout, ownHandStart } from './geometry';

export interface HeldTile {
  /** position in the deck */
  index: number;
  /** undefined until its key shares have arrived */
  tile?: TileId;
}

export interface OwnHandProps {
  seat: Seat;
  /** the drawn tile comes last */
  tiles: HeldTile[];
  drawn: boolean;
  melds: MeldState[];
  layout: TableLayout;
  /** tiles that can be discarded now */
  allowed: readonly number[];
  /** choosing the tile to discard with riichi */
  riichi: boolean;
  lifted: number | null;
  setLifted: (index: number | null) => void;
  /** the tile under the mouse */
  setPointed: (index: number | null) => void;
  quick: boolean;
  labels: boolean;
  discard: (index: number) => void;
}

export function OwnHand({ seat, tiles, drawn, melds, layout, allowed, riichi, lifted, setLifted, setPointed, quick, labels, discard }: OwnHandProps) {
  const m = useMetrics();
  const { t } = useT();
  const w = layout.tile;
  const start = ownHandStart(m, w, melds);
  const [drag, setDrag] = useState<{ index: number; lift: number } | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  /** a movement ended, so the click that follows it is no tap */
  const moved = useRef(false);

  const down = (e: PointerEvent, index: number) => {
    from.current = { x: e.clientX, y: e.clientY };
    moved.current = false;
    if (allowed.includes(index)) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent, index: number) => {
    if (!from.current || !allowed.includes(index)) return;
    const lift = e.clientY - from.current.y;
    if (drag || Math.abs(lift) > 6) setDrag({ index, lift });
  };
  const up = (e: PointerEvent, index: number) => {
    const start = from.current;
    from.current = null;
    setDrag(null);
    if (!start) return;
    const lift = e.clientY - start.y;
    moved.current = Math.abs(lift) > 10 || Math.abs(e.clientX - start.x) > 14;
    if (allowed.includes(index) && lift < -w * 0.75) {
      setLifted(null);
      discard(index);
    }
  };
  const tap = (index: number, byKey: boolean) => {
    if (moved.current && !byKey) return;
    if (allowed.includes(index) && (quick || byKey || lifted === index)) {
      setLifted(null);
      discard(index);
    } else {
      setLifted(lifted === index ? null : index);
    }
  };

  return (
    <div data-testid="my-hand" onKeyDown={walk}>
      {tiles.map(({ index, tile }, n) => {
        if (tile === undefined) return null;
        const last = drawn && n === tiles.length - 1;
        const can = allowed.includes(index);
        const y = drag?.index === index ? Math.min(0, drag.lift) : lifted === index ? -w * 0.3 : 0;
        return (
          <div key={index} data-drawn={last || undefined}>
            <Box
              component="button"
              type="button"
              data-testid="hand-tile"
              data-index={index}
              data-tile={tileLabel(tile)}
              data-lifted={lifted === index || undefined}
              aria-label={tileLabel(tile)}
              aria-disabled={!can}
              onPointerDown={(e) => down(e, index)}
              onPointerMove={(e) => move(e, index)}
              onPointerUp={(e) => up(e, index)}
              onPointerCancel={() => {
                from.current = null;
                setDrag(null);
              }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(index)}
              onPointerLeave={() => setPointed(null)}
              // a click without a pointer comes from the keyboard, where the focus shows the tile
              onClick={(e) => tap(index, e.detail === 0 && e.nativeEvent.isTrusted)}
              sx={{
                position: 'absolute',
                zIndex: 3,
                left: start + (n + (last ? DRAWN_GAP : 0)) * w,
                top: layout.handTop,
                width: w,
                height: w * (TILE_HEIGHT + THICKNESS),
                p: 0,
                border: 0,
                background: 'none',
                font: 'inherit',
                outline: 'none',
                cursor: can ? 'pointer' : 'default',
                touchAction: 'none',
                transform: `translateY(${y}px)`,
                transition: drag?.index === index ? 'none' : 'transform .15s cubic-bezier(.3,1.5,.6,1), left .15s',
                filter: riichi && !can ? 'brightness(.62)' : undefined,
                ...(last && { '@keyframes tile-drawn': { from: { opacity: 0, transform: `translateY(${-w * 0.5}px)` } }, animation: 'tile-drawn .18s ease-out' }),
                '@media (hover: hover)': can && lifted !== index && !drag ? { '&:hover': { transform: `translateY(${-w * 0.16}px)` } } : {},
                '&:focus-visible > span': { borderRadius: `${w * 0.12}px`, boxShadow: `0 0 0 3px ${ROSE}` },
              }}
            >
              <StandingTile tile={tile} w={w} label={labels} />
            </Box>
          </div>
        );
      })}
      {tiles.length === 0 && <span aria-label={t('table.gettingReady')} />}
      <div
        data-testid="melds-0"
        style={{
          position: 'absolute',
          zIndex: 3,
          right: layout.side,
          bottom: m.h - layout.handBottom,
          display: 'flex',
          flexDirection: 'row-reverse',
          alignItems: 'flex-end',
          gap: w * MELD_GAP,
          pointerEvents: 'none',
        }}
      >
        {melds.map((meld, i) => (
          <MeldRow key={i} meld={meld} seat={seat} w={w * MELD_SCALE} label={labels} />
        ))}
      </div>
    </div>
  );
}

/** The arrow keys go from tile to tile. */
function walk(e: KeyboardEvent<HTMLElement>) {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!step) return;
  const tiles = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-testid=hand-tile]')];
  const at = tiles.indexOf(document.activeElement as HTMLElement);
  tiles[at + step]?.focus();
  e.preventDefault();
}

/** A tile standing in the player's hand: the front, and a little of the top. */
const StandingTile = memo(function StandingTile({ tile, w, label }: { tile: TileId; w: number; label: boolean }) {
  const style: TileStyle = useTileStyle();
  const width = w * 0.985;
  const height = width * TILE_HEIGHT;
  const layer = (up: number, background: string) => (
    <span style={{ position: 'absolute', left: 0, bottom: w * THICKNESS * up, width, height, borderRadius: w * 0.12, background }} />
  );
  return (
    <span style={{ position: 'absolute', inset: 0, filter: `drop-shadow(0 ${w * 0.03}px ${w * 0.05}px rgba(0,0,0,.25))` }}>
      {layer(1, 'linear-gradient(#f2648f, #c93268)')}
      {layer(0.55, style === 'black' ? '#4a4a50' : '#ddd0b8')}
      <span style={{ position: 'absolute', left: 0, bottom: 0, width, height }}>
        <TileFace tile={tile} showLabel={label} />
      </span>
    </span>
  );
});
