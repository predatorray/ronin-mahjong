/**
 * Mahjong tile faces using the public-domain artwork from FluffyStuff/riichi-mahjong-tiles
 * (see src/assets/tiles/README.md). A tile is the shared tile body (Front/Back) with the face
 * drawn on top.
 */
import { createContext, memo, useContext } from 'react';
import { TileId, isRed, kindOf, numberOf, suitOf } from '../../engine/tiles';
import { artUrl } from '../kit/art';
import { PLUM_SOFT } from '../kit/colors';
import { DoraGlint, DoraGloss, useIsDora } from './dora';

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

/** The picture of a tile, without its body */
export const tileArtUrl = (style: TileStyle, tile: TileId) => assetUrl(style, tileAssetName(tile));
/** The empty body of a tile */
export const tileBodyUrl = (style: TileStyle) => assetUrl(style, 'Front');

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
  const dora = useIsDora(hidden ? undefined : tile);
  return (
    <span
      role="img"
      aria-label={hidden ? 'hidden tile' : tileLabel(tile)}
      data-tile-style={style}
      data-face={hidden ? 'Back' : tileAssetName(tile)}
      data-dora={dora || undefined}
      style={{ position: 'relative', display: 'block', width: '100%', height: '100%', containerType: 'size' }}
    >
      <img src={hidden ? artUrl('tile_back.png') : assetUrl(style, 'Front')} alt="" draggable={false} style={layer} />
      {dora && <DoraGloss black={style === 'black'} />}
      {!hidden && (
        <img
          src={assetUrl(style, tileAssetName(tile))}
          alt=""
          draggable={false}
          style={{ ...layer, inset: undefined, left: '10%', top: '10%', width: '80%', height: '80%' }}
        />
      )}
      {dora && <DoraGlint black={style === 'black'} />}
      {!hidden && showLabel && (
        <span
          style={{
            position: 'absolute',
            right: '8%',
            top: '3%',
            fontSize: 'max(7px, 18cqh)',
            fontWeight: 800,
            lineHeight: 1,
            color: style === 'black' ? 'rgba(255,255,255,.8)' : PLUM_SOFT,
            pointerEvents: 'none',
          }}
        >
          {tileLabel(tile)}
        </span>
      )}
    </span>
  );
});
