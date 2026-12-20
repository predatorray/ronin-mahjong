import { memo } from 'react';
import { Box } from '@mui/material';
import { TileId } from '../../engine/tiles';
import { TileFace, tileLabel } from '../tiles/TileFace';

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

export const Tile = memo(function Tile({ tile, w, back, sideways, dim, raised, highlight, label, onClick, testId, index }: TileProps) {
  const h = (w * 4) / 3;
  const glow =
    highlight === 'riichi'
      ? '0 0 0 2px #ffd34d, 0 0 10px #ffd34d'
      : highlight === 'win'
        ? '0 0 0 2px #3fbf7f, 0 0 12px #3fbf7f'
        : highlight === 'select'
          ? '0 0 0 2px #e0475a'
          : '0 2px 0 rgba(0,0,0,.35)';
  const face = (
    <Box sx={{ width: w, height: h, boxShadow: glow, borderRadius: `${w * 0.12}px`, overflow: 'hidden' }}>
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
        position: 'relative',
        cursor: onClick ? 'pointer' : 'default',
        opacity: dim ? 0.45 : 1,
        transform: raised ? `translateY(-${w * 0.22}px)` : undefined,
        transition: 'transform .12s',
        '&:hover': onClick ? { transform: `translateY(-${w * 0.18}px)` } : undefined,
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
