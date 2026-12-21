import { createContext, memo, useContext } from 'react';
import { Box } from '@mui/material';
import { TileId } from '../../engine/tiles';
import { TileFace, tileLabel, useTileStyle } from '../tiles/TileFace';

export interface TileProps {
  tile?: TileId;
  /** width in px */
  w: number;
  back?: boolean;
  sideways?: boolean;
  dim?: boolean;
  raised?: boolean;
  highlight?: 'riichi' | 'danger' | 'win' | 'select';
  label?: boolean;
  onClick?: () => void;
  testId?: string;
  index?: number;
  /** on the 3D table: the tile stands upright facing its owner (an opponent's concealed hand) */
  stand?: boolean;
}

/** Set inside the perspective table plane: tiles there are drawn as real 3D boxes. */
export const InPlane = createContext(false);

const RING: Record<NonNullable<TileProps['highlight']>, string> = {
  riichi: '0 0 0 2px #ffd34d, 0 0 10px #ffd34d',
  win: '0 0 0 2px #3fbf7f, 0 0 12px #3fbf7f',
  select: '0 0 0 2px #e0475a',
  danger: '0 0 0 2px #ff5a3c',
};

/**
 * A tile with physical thickness: the face plus a visible lower edge (ivory body, then the
 * coloured back), like tiles lying on the table seen from the player's side.
 */
export const Tile = memo(function Tile(props: TileProps) {
  const style = useTileStyle();
  const inPlane = useContext(InPlane);
  if (inPlane) return <BoxTile {...props} black={style === 'black'} />;
  const { tile, w, back, sideways, dim, raised, highlight, label, onClick, testId, index } = props;
  const h = (w * 4) / 3;
  const edge = Math.max(2, w * 0.13);
  const body = style === 'black' ? '#3a3a3a' : '#e9dfcb';
  const depth = `0 ${edge * 0.5}px 0 ${body}, 0 ${edge}px 0 #d63a4f, 0 ${edge + 1}px ${edge * 1.2}px rgba(40,10,20,.4)`;
  const shadow = highlight ? `${RING[highlight]}, ${depth}` : depth;
  const radius = `${w * 0.13}px`;
  const face = (
    <Box sx={{ width: w, height: h, borderRadius: radius, overflow: 'hidden' }}>
      <TileFace tile={tile} back={back || tile === undefined} showLabel={label} />
    </Box>
  );
  return (
    <Box
      component={onClick ? 'button' : 'div'}
      onClick={onClick}
      data-testid={testId}
      data-tile={tile !== undefined && !back ? tileLabel(tile) : undefined}
      data-index={index}
      aria-label={tile !== undefined && !back ? tileLabel(tile) : 'tile'}
      sx={{
        all: onClick ? 'unset' : undefined,
        display: 'inline-block',
        flexShrink: 0,
        width: sideways ? h : w,
        height: sideways ? w : h,
        mb: `${edge}px`,
        position: 'relative',
        borderRadius: radius,
        boxShadow: shadow,
        cursor: onClick ? 'pointer' : 'default',
        filter: dim ? 'brightness(.6) saturate(.6)' : undefined,
        transform: raised ? `translateY(-${w * 0.22}px)` : undefined,
        transition: 'transform .12s',
        '&:hover': onClick ? { transform: `translateY(-${w * 0.2}px)` } : undefined,
        '&:focus-visible': { outline: '2px solid #ffd34d' },
      }}
    >
      {sideways ? (
        <Box sx={{ position: 'absolute', left: (h - w) / 2, top: (w - h) / 2, transform: 'rotate(90deg)' }}>{face}</Box>
      ) : (
        face
      )}
    </Box>
  );
});

/** thickness of a tile relative to its width (a real riichi tile is about 26 x 35 x 20 mm) */
const DEPTH = 0.62;

/**
 * A tile on the perspective table, built as a box in the table's 3D space: the face on top, four
 * sides layered ivory over the coloured back, and a soft contact shadow on the cloth. The table's
 * perspective then shows whichever sides really face the viewer, for every seat's rotation.
 * With `stand` the box is tipped up on its near edge so its face points at its owner and the
 * viewer sees the back.
 */
function BoxTile({ tile, w, back, sideways, dim, label, stand, black }: TileProps & { black: boolean }) {
  const h = (w * 4) / 3;
  const d = w * DEPTH;
  const bw = sideways ? h : w;
  const bh = sideways ? w : h;
  const hidden = back || tile === undefined;
  const body = black ? '#2a2a2a' : '#f1ebdf';
  const backColor = '#d8323d';
  const faceDown = hidden && !stand;
  // across the thickness: the face layer on top (2/3), the coloured back below
  const layers = (dir: string, topFirst: boolean) => {
    const [a, b] = topFirst !== faceDown ? [body, backColor] : [backColor, body];
    const cut = topFirst !== faceDown ? 64 : 36;
    return `linear-gradient(${dir}, rgba(0,0,0,.06), rgba(0,0,0,.18)), linear-gradient(${dir}, ${a} ${cut}%, ${b} ${cut}%)`;
  };
  const shade = dim ? 'brightness(.6) saturate(.6)' : undefined;
  const radius = w * 0.1;
  const side = { position: 'absolute', filter: shade, backfaceVisibility: 'visible' } as const;
  const face = (
    <Box sx={{ width: w, height: h, borderRadius: `${radius}px`, overflow: 'hidden' }}>
      <TileFace tile={tile} back={hidden} showLabel={label} />
    </Box>
  );
  return (
    <Box
      data-tile={!hidden ? tileLabel(tile) : undefined}
      aria-label={!hidden ? tileLabel(tile) : 'tile'}
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: bw,
        height: bh,
        transformStyle: 'preserve-3d',
        transformOrigin: '50% 100%',
        transform: stand ? 'rotateX(-90deg)' : undefined,
      }}
    >
      {!stand && (
        <Box
          sx={{ position: 'absolute', inset: 0, borderRadius: `${radius}px`, boxShadow: `0 0 ${w * 0.18}px ${w * 0.04}px rgba(70,15,35,.35)` }}
        />
      )}
      {/* near (bottom) edge, rising from the cloth to the face */}
      <Box sx={{ ...side, left: 0, top: bh, width: bw, height: d, transformOrigin: '50% 0', transform: 'rotateX(90deg)', background: layers('to top', true) }} />
      {/* far (top) edge */}
      <Box sx={{ ...side, left: 0, top: -d, width: bw, height: d, transformOrigin: '50% 100%', transform: 'rotateX(-90deg)', background: layers('to bottom', true) }} />
      {/* left edge */}
      <Box sx={{ ...side, left: -d, top: 0, width: d, height: bh, transformOrigin: '100% 50%', transform: 'rotateY(90deg)', background: layers('to right', true) }} />
      {/* right edge */}
      <Box sx={{ ...side, left: bw, top: 0, width: d, height: bh, transformOrigin: '0 50%', transform: 'rotateY(-90deg)', background: layers('to left', true) }} />
      {/* the underside: the back of a standing tile, as the other players see it */}
      {stand && (
        <Box sx={{ ...side, inset: 0, borderRadius: `${radius}px`, overflow: 'hidden', transform: 'rotateY(180deg)' }}>
          <TileFace back />
        </Box>
      )}
      {/* the top: the face (or, standing, the face its owner sees, blank to us) */}
      <Box sx={{ ...side, left: 0, top: 0, width: bw, height: bh, transform: `translateZ(${d}px)` }}>
        {stand ? (
          <Box sx={{ width: '100%', height: '100%', borderRadius: `${radius}px`, background: body }} />
        ) : sideways ? (
          <Box sx={{ position: 'absolute', left: (h - w) / 2, top: (w - h) / 2, transform: 'rotate(90deg)' }}>{face}</Box>
        ) : (
          face
        )}
      </Box>
    </Box>
  );
}
