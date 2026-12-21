import { memo } from 'react';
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
}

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
export const Tile = memo(function Tile({ tile, w, back, sideways, dim, raised, highlight, label, onClick, testId, index }: TileProps) {
  const style = useTileStyle();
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
