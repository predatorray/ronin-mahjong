/**
 * SVG mahjong tile faces, drawn in code (viewBox 60x80).
 */
import { memo } from 'react';
import { TileId, isRed, kindOf, numberOf, suitOf } from '../../engine/tiles';

const INK = '#1c1c28';
const RED = '#c8242b';
const GREEN = '#17804a';
const BLUE = '#1f4e9c';

const MAN_NUM = ['一', '二', '三', '四', '伍', '六', '七', '八', '九'];
const HONOR = ['東', '南', '西', '北', '', '發', '中'];

const PIN_POS: [number, number, number][][] = [
  [[30, 40, 17]],
  [
    [30, 22, 10],
    [30, 58, 10],
  ],
  [
    [16, 18, 9],
    [30, 40, 9],
    [44, 62, 9],
  ],
  [
    [18, 23, 10],
    [42, 23, 10],
    [18, 57, 10],
    [42, 57, 10],
  ],
  [
    [17, 19, 9],
    [43, 19, 9],
    [30, 40, 9],
    [17, 61, 9],
    [43, 61, 9],
  ],
  [
    [19, 16, 8],
    [41, 16, 8],
    [19, 42, 8],
    [41, 42, 8],
    [19, 64, 8],
    [41, 64, 8],
  ],
  [
    [14, 13, 7],
    [30, 21, 7],
    [46, 29, 7],
    [19, 47, 7.5],
    [41, 47, 7.5],
    [19, 66, 7.5],
    [41, 66, 7.5],
  ],
  [
    [19, 13, 7],
    [41, 13, 7],
    [19, 31, 7],
    [41, 31, 7],
    [19, 49, 7],
    [41, 49, 7],
    [19, 67, 7],
    [41, 67, 7],
  ],
  [
    [15, 17, 7],
    [30, 17, 7],
    [45, 17, 7],
    [15, 40, 7],
    [30, 40, 7],
    [45, 40, 7],
    [15, 63, 7],
    [30, 63, 7],
    [45, 63, 7],
  ],
];

function pinColor(n: number, i: number, red: boolean): string {
  if (red) return i === 2 || n !== 5 ? RED : BLUE;
  switch (n) {
    case 1:
      return RED;
    case 2:
      return GREEN;
    case 3:
      return [BLUE, RED, GREEN][i];
    case 4:
      return i === 0 || i === 3 ? BLUE : GREEN;
    case 5:
      return i === 2 ? RED : i === 0 || i === 4 ? BLUE : GREEN;
    case 6:
      return i < 2 ? GREEN : RED;
    case 7:
      return i < 3 ? GREEN : RED;
    case 8:
      return BLUE;
    default:
      return [BLUE, RED, GREEN][Math.floor(i / 3)];
  }
}

function Circle({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x} cy={y} r={r * 0.72} fill="#fbf8ef" />
      <circle cx={x} cy={y} r={r * 0.5} fill={color} />
      <circle cx={x} cy={y} r={r * 0.18} fill="#fbf8ef" />
    </g>
  );
}

// sou sticks: [x, y-center, height]
const SOU_POS: [number, number, number][][] = [
  [],
  [
    [30, 24, 26],
    [30, 56, 26],
  ],
  [
    [30, 24, 26],
    [19, 56, 26],
    [41, 56, 26],
  ],
  [
    [19, 24, 26],
    [41, 24, 26],
    [19, 56, 26],
    [41, 56, 26],
  ],
  [
    [16, 24, 26],
    [44, 24, 26],
    [30, 40, 26],
    [16, 56, 26],
    [44, 56, 26],
  ],
  [
    [15, 24, 26],
    [30, 24, 26],
    [45, 24, 26],
    [15, 56, 26],
    [30, 56, 26],
    [45, 56, 26],
  ],
  [
    [30, 16, 18],
    [15, 40, 18],
    [30, 40, 18],
    [45, 40, 18],
    [15, 64, 18],
    [30, 64, 18],
    [45, 64, 18],
  ],
  [
    [12, 24, 26],
    [24, 24, 26],
    [36, 24, 26],
    [48, 24, 26],
    [12, 56, 26],
    [24, 56, 26],
    [36, 56, 26],
    [48, 56, 26],
  ],
  [
    [15, 16, 18],
    [30, 16, 18],
    [45, 16, 18],
    [15, 40, 18],
    [30, 40, 18],
    [45, 40, 18],
    [15, 64, 18],
    [30, 64, 18],
    [45, 64, 18],
  ],
];

function souColor(n: number, i: number, red: boolean): string {
  if (red) return RED;
  if (n === 5 && i === 2) return RED;
  if (n === 7 && i === 0) return RED;
  if (n === 9 && i % 3 === 1) return RED;
  return GREEN;
}

function Stick({ x, y, h, color }: { x: number; y: number; h: number; color: string }) {
  const w = 6.5;
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={3} fill={color} />
      <line x1={x - w / 2} x2={x + w / 2} y1={y} y2={y} stroke="#fbf8ef" strokeWidth={1.4} />
      <line x1={x} x2={x} y1={y - h / 2 + 3} y2={y + h / 2 - 3} stroke="#fbf8ef" strokeWidth={0.8} opacity={0.6} />
    </g>
  );
}

function Bird() {
  return (
    <g>
      <path d="M14 58 Q22 34 36 40 Q46 44 48 30" fill="none" stroke={GREEN} strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={30} cy={46} rx={13} ry={9} fill={GREEN} />
      <circle cx={44} cy={30} r={6} fill={GREEN} />
      <circle cx={46} cy={29} r={1.6} fill="#fbf8ef" />
      <path d="M49 31 L55 33 L49 34 Z" fill="#d89b2a" />
      <path d="M42 24 Q44 16 48 18 Q46 22 45 25 Z" fill={RED} />
      <path d="M18 50 L8 66 M21 52 L14 70 M25 54 L22 72" stroke={BLUE} strokeWidth={3} strokeLinecap="round" />
      <path d="M26 44 Q31 40 36 45" fill="none" stroke="#fbf8ef" strokeWidth={1.5} />
      <path d="M28 55 L26 64 M33 55 L34 64" stroke="#8a5a2b" strokeWidth={2} />
    </g>
  );
}

function Face({ tile }: { tile: TileId }) {
  const kind = kindOf(tile);
  const suit = suitOf(kind);
  const n = numberOf(kind);
  const red = isRed(tile);
  if (suit === 'm') {
    return (
      <g fontFamily="'Noto Serif JP','Hiragino Mincho ProN','Yu Mincho',serif" textAnchor="middle" fontWeight={700}>
        <text x={30} y={36} fontSize={27} fill={red ? RED : INK}>
          {MAN_NUM[n - 1]}
        </text>
        <text x={30} y={70} fontSize={29} fill={RED}>
          萬
        </text>
      </g>
    );
  }
  if (suit === 'p') {
    return (
      <g>
        {PIN_POS[n - 1].map(([x, y, r], i) => (
          <Circle key={i} x={x} y={y} r={r} color={pinColor(n, i, red)} />
        ))}
      </g>
    );
  }
  if (suit === 's') {
    if (n === 1) return <Bird />;
    return (
      <g>
        {SOU_POS[n - 1].map(([x, y, h], i) => (
          <Stick key={i} x={x} y={y} h={h} color={souColor(n, i, red)} />
        ))}
      </g>
    );
  }
  // honors
  if (n === 5) {
    return <rect x={13} y={17} width={34} height={46} rx={3} fill="none" stroke={BLUE} strokeWidth={3} />;
  }
  const color = n === 6 ? GREEN : n === 7 ? RED : INK;
  return (
    <text
      x={30}
      y={54}
      fontSize={38}
      textAnchor="middle"
      fontWeight={700}
      fill={color}
      fontFamily="'Noto Serif JP','Hiragino Mincho ProN','Yu Mincho',serif"
    >
      {HONOR[n - 1]}
    </text>
  );
}

const LABELS = ['E', 'S', 'W', 'N', 'Wh', 'G', 'R'];

/** Small latin label, e.g. "5m" or "E", shown in the tile corner. */
export function tileLabel(tile: TileId): string {
  const kind = kindOf(tile);
  if (kind >= 27) return LABELS[kind - 27];
  return `${isRed(tile) ? '0' : numberOf(kind)}${suitOf(kind)}`;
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
  if (back || tile === undefined) {
    return (
      <svg viewBox="0 0 60 80" width="100%" height="100%" aria-label="hidden tile">
        <rect x={1} y={1} width={58} height={78} rx={7} fill="#e8a33d" stroke="#9c6216" strokeWidth={2} />
        <rect x={6} y={6} width={48} height={68} rx={5} fill="#d2862a" opacity={0.6} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 60 80" width="100%" height="100%" role="img" aria-label={tileLabel(tile)}>
      <rect x={1} y={1} width={58} height={78} rx={7} fill="#fbf8ef" stroke="#c9bfa4" strokeWidth={2} />
      <Face tile={tile} />
      {showLabel && (
        <text x={56} y={78} fontSize={10} textAnchor="end" fill="#6f6a5c" fontFamily="system-ui, sans-serif">
          {tileLabel(tile)}
        </text>
      )}
    </svg>
  );
});
