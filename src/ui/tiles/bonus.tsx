/**
 * Which tiles are worth bonus han right now: red fives (when the rule is on) and the kinds pointed at
 * by the revealed dora indicators. Tiles under a BonusProvider highlight themselves; elsewhere (menus,
 * the indicators themselves) nothing is highlighted.
 */
import { ReactNode, createContext, useContext, useMemo } from 'react';
import { TileId, TileKind, doraFromIndicator, isRed, kindOf } from '../../engine/tiles';

export type Bonus = 'dora' | 'red' | 'red-dora';

interface BonusTiles {
  dora: ReadonlySet<TileKind>;
  redFives: boolean;
}

const BonusContext = createContext<BonusTiles | null>(null);

export function bonusOf(tile: TileId, { dora, redFives }: BonusTiles): Bonus | undefined {
  const red = redFives && isRed(tile);
  if (dora.has(kindOf(tile))) return red ? 'red-dora' : 'dora';
  return red ? 'red' : undefined;
}

export function useBonus(tile: TileId | undefined): Bonus | undefined {
  const tiles = useContext(BonusContext);
  return tiles && tile !== undefined ? bonusOf(tile, tiles) : undefined;
}

export function BonusProvider({ indicators, redFives, children }: { indicators: TileId[]; redFives: boolean; children: ReactNode }) {
  // keyed by content, so that the memoised tiles only re-render when a new indicator is revealed
  const key = indicators.join();
  const value = useMemo(
    () => ({ dora: new Set(indicators.map((t) => doraFromIndicator(kindOf(t)))), redFives }),
    [key, redFives], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <BonusContext.Provider value={value}>{children}</BonusContext.Provider>;
}

/** Turns the highlight off, for the indicators: they point at the dora but are not worth anything. */
export function NoBonus({ children }: { children: ReactNode }) {
  return <BonusContext.Provider value={null}>{children}</BonusContext.Provider>;
}
