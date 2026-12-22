/** Look of the menu and lobby, matching the game table: sakura cloth, dark lacquer and gold. */

export const WIND_KANJI = ['東', '南', '西', '北'];

export const GOLD = '#e0b45a';
export const GOLD_DARK = '#8c7350';
export const CREAM = '#f3e3c3';

export function sakuraPattern(color: string, opacity: number, size = 140): string {
  const flower = (x: number, y: number, r: number, rot: number) =>
    `<g transform='translate(${x} ${y}) rotate(${rot})'>` +
    [0, 72, 144, 216, 288]
      .map((a) => `<ellipse cx='0' cy='${-r}' rx='${r * 0.55}' ry='${r}' transform='rotate(${a})'/>`)
      .join('') +
    `<circle r='${r * 0.28}' fill-opacity='${Math.min(0.6, opacity * 4)}'/></g>`;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 140 140'>` +
    `<g fill='${color}' fill-opacity='${opacity}'>` +
    flower(30, 34, 11, 10) +
    flower(102, 92, 15, 40) +
    flower(98, 22, 6, 0) +
    flower(32, 112, 7, 25) +
    `</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** The sakura table cloth */
export const PLANE_BG = [
  sakuraPattern('#d9758f', 0.16, 110),
  'radial-gradient(circle at 50% 50%, #fbe6eb 0%, #f6d0da 70%, #f0c0cd 100%)',
].join(', ');

/** Hexagonal icon button */
export const darkButton = {
  width: 44,
  height: 44,
  color: '#f3e3c3',
  background: 'linear-gradient(#3b3440, #211d26)',
  border: '2px solid #8c7350',
  clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0% 50%)',
  borderRadius: 0,
  '&:hover': { background: 'linear-gradient(#4b4350, #2a252f)' },
} as const;

/** Background of the menu and lobby screens */
export const MENU_BG = [
  sakuraPattern('#ffb7c9', 0.035, 260),
  'radial-gradient(ellipse at 28% 45%, rgba(214,92,124,.38), transparent 55%)',
  'radial-gradient(ellipse at 85% 100%, rgba(224,180,90,.16), transparent 50%)',
  'linear-gradient(160deg, #2a1530 0%, #1a1230 55%, #120d22 100%)',
].join(', ');

/** Paper of the menu and lobby dialogs */
export const dialogPaper = { paper: { sx: { background: 'linear-gradient(#332a3a, #1f1926)', border: `1px solid ${GOLD_DARK}` } } } as const;

/** Dark lacquer panel with a gold edge */
export const lacquer = {
  background: 'linear-gradient(#332a3a, #1f1926)',
  border: `1px solid ${GOLD_DARK}`,
  borderRadius: '10px',
  boxShadow: 'inset 0 1px 0 rgba(255,235,200,.12), 0 6px 18px rgba(0,0,0,.35)',
} as const;
