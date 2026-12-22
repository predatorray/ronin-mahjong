/**
 * Which tiles are dora right now, i.e. the kinds pointed at by the revealed indicators. Tiles under a
 * DoraProvider shine when they are dora; elsewhere (menus, the indicators themselves) nothing does.
 * A red five gets no shine of its own: its red artwork already tells it apart.
 */
import { ReactNode, createContext, useContext, useMemo } from 'react';
import { Box } from '@mui/material';
import { TileId, TileKind, doraFromIndicator, kindOf } from '../../engine/tiles';

const DoraContext = createContext<ReadonlySet<TileKind> | null>(null);

export function useIsDora(tile: TileId | undefined): boolean {
  const dora = useContext(DoraContext);
  return tile !== undefined && !!dora?.has(kindOf(tile));
}

export function DoraProvider({ indicators, children }: { indicators: TileId[]; children: ReactNode }) {
  // keyed by content, so that the memoised tiles only re-render when a new indicator is revealed
  const key = indicators.join();
  const value = useMemo(() => new Set(indicators.map((t) => doraFromIndicator(kindOf(t)))), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <DoraContext.Provider value={value}>{children}</DoraContext.Provider>;
}

/** Turns the shine off, for the indicators: they point at the dora but are not worth anything. */
export function NoDora({ children }: { children: ReactNode }) {
  return <DoraContext.Provider value={null}>{children}</DoraContext.Provider>;
}

const cover = { position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: '13cqw', pointerEvents: 'none' } as const;

/**
 * Polished-gold body, drawn under the artwork so that the face (and a red five's red) stays true: a
 * bevel lit from the top left and a reflection across the upper corner. Sized in container units.
 */
export function DoraGloss({ black }: { black: boolean }) {
  const gold = black ? '255,190,70' : '255,176,20';
  return (
    <Box
      component="span"
      sx={{
        ...cover,
        background: `linear-gradient(135deg, rgba(255,255,255,${black ? 0.38 : 0.85}) 0%, rgba(255,255,255,${black ? 0.14 : 0.35}) 34%, transparent 34.5%), linear-gradient(135deg, rgba(${gold},.12), rgba(${gold},.5))`,
        boxShadow: `inset 3cqw 3cqw 3cqw rgba(255,255,255,${black ? 0.6 : 0.95}), inset -4cqw -4cqw 5cqw rgba(${black ? gold : '176,104,0'},.65)`,
      }}
    />
  );
}

/** A glint that sweeps over the whole tile, artwork included, every few seconds. */
export function DoraGlint({ black }: { black: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        ...cover,
        '&::after': {
          content: '""',
          position: 'absolute',
          top: '-20%',
          left: 0,
          width: '45%',
          height: '140%',
          background: `linear-gradient(90deg, transparent, rgba(255,255,255,${black ? 0.55 : 0.95}), transparent)`,
          transform: 'translateX(-160%) skewX(-20deg)',
          animation: 'dora-glint 3.6s ease-in-out infinite',
        },
        '@keyframes dora-glint': {
          '0%, 55%': { transform: 'translateX(-160%) skewX(-20deg)' },
          '100%': { transform: 'translateX(330%) skewX(-20deg)' },
        },
        '@media (prefers-reduced-motion: reduce)': { '&::after': { animation: 'none' } },
      }}
    />
  );
}
