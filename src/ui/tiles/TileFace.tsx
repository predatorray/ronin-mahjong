/**
 * Mahjong tile faces using the public-domain artwork from FluffyStuff/riichi-mahjong-tiles
 * (see src/assets/tiles/README.md). A tile is the shared tile body (Front/Back) with the face
 * drawn on top.
 */
import { createContext, memo, useContext } from 'react';
import { TileId, isRed, kindOf, numberOf, suitOf } from '../../engine/tiles';
import { Bonus, useBonus } from './bonus';

export type TileStyle = 'regular' | 'black';

const URLS = import.meta.glob('../../assets/tiles/*/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function assetUrl(style: TileStyle, name: string): string {
  return URLS[`../../assets/tiles/${style}/${name}.svg`];
}

const TileStyleContext = createContext<TileStyle>('regular');

/** Selects the tile artwork variant for everything below it */
export const TileStyleProvider = TileStyleContext.Provider;

/** The tile artwork variant in effect */
export function useTileStyle(): TileStyle {
  return useContext(TileStyleContext);
}

const HONOR_FILES = ['Ton', 'Nan', 'Shaa', 'Pei', 'Haku', 'Hatsu', 'Chun'];
const SUIT_FILES: Record<string, string> = { m: 'Man', p: 'Pin', s: 'Sou' };

/** Artwork file name for a tile, e.g. "Man3", "Pin5-Dora", "Chun" */
export function tileAssetName(tile: TileId): string {
  const kind = kindOf(tile);
  if (kind >= 27) return HONOR_FILES[kind - 27];
  const base = `${SUIT_FILES[suitOf(kind)]}${numberOf(kind)}`;
  return isRed(tile) ? `${base}-Dora` : base;
}

const LABELS = ['E', 'S', 'W', 'N', 'Wh', 'G', 'R'];

/** Small latin label, e.g. "5m" or "E", shown in the tile corner. */
export function tileLabel(tile: TileId): string {
  const kind = kindOf(tile);
  if (kind >= 27) return LABELS[kind - 27];
  return `${isRed(tile) ? '0' : numberOf(kind)}${suitOf(kind)}`;
}

const layer = { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' } as const;

const GOLD = '#ffb300';
const RED = '#e8202e';

/** Frame and tint over the face, sized in container units: gold for dora, red for red fives. */
function bonusStyle(bonus: Bonus) {
  const frame = bonus === 'red' ? RED : GOLD;
  const glow = bonus === 'dora' ? GOLD : RED;
  return {
    ...layer,
    borderRadius: '13cqw',
    boxShadow: `inset 0 0 0 max(1.5px, 7cqw) ${frame}, inset 0 0 28cqw 6cqw ${glow}99`,
    background: `${glow}1f`,
  };
}

export const TileFace = memo(function TileFace({
  tile,
  back,
  showLabel,
}: {
  tile?: TileId;
  back?: boolean;
  showLabel?: boolean;
}) {
  const style = useContext(TileStyleContext);
  const hidden = back || tile === undefined;
  const bonus = useBonus(hidden ? undefined : tile);
  return (
    <span
      role="img"
      aria-label={hidden ? 'hidden tile' : tileLabel(tile)}
      data-tile-style={style}
      data-face={hidden ? 'Back' : tileAssetName(tile)}
      data-bonus={bonus}
      style={{ position: 'relative', display: 'block', width: '100%', height: '100%', containerType: 'size' }}
    >
      {/* hidden tiles always use the red back: the black set's dark back would look like a blank Haku */}
      <img src={hidden ? assetUrl('regular', 'Back') : assetUrl(style, 'Front')} alt="" draggable={false} style={layer} />
      {!hidden && (
        <img
          src={assetUrl(style, tileAssetName(tile))}
          alt=""
          draggable={false}
          style={{ ...layer, inset: undefined, left: '10%', top: '10%', width: '80%', height: '80%' }}
        />
      )}
      {bonus && <span style={bonusStyle(bonus)} />}
      {!hidden && showLabel && (
        <span
          style={{
            position: 'absolute',
            right: '6%',
            bottom: '2%',
            fontSize: 'max(7px, 13cqh)',
            lineHeight: 1,
            fontFamily: 'system-ui, sans-serif',
            color: style === 'black' ? '#c9c9c9' : '#6f6a5c',
            pointerEvents: 'none',
          }}
        >
          {tileLabel(tile)}
        </span>
      )}
    </span>
  );
});
