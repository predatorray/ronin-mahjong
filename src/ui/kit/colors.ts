/** The palette: plum on cream, with candy-coloured buttons. */
export const PLUM = '#5b2245';
export const PLUM_SOFT = '#95607e';
export const ROSE = '#f0407e';
export const CREAM = '#fffaf5';
export const BLUSH = '#ffe9f1';
export const GOLD = '#ffc83d';
export const JADE = '#17a97b';
/** edge of text fields and speech bubbles */
export const PETAL = '#f9b6cd';

export interface Candy {
  top: string;
  bottom: string;
  /** the rim under a button, which gives it height */
  lip: string;
  text: string;
}

const candy = (top: string, bottom: string, lip: string, text = '#fff'): Candy => ({ top, bottom, lip, text });

export const CANDY = {
  pink: candy('#ff86b1', '#f23d7c', '#b51f58'),
  mint: candy('#6fe0b4', '#1fae83', '#0e7a5a'),
  sky: candy('#83c9ff', '#3a86ec', '#1f58ac'),
  grape: candy('#c6a3ff', '#8a58e0', '#5a30a6'),
  honey: candy('#ffd873', '#ffa424', '#c26a07'),
  cherry: candy('#ff7d6e', '#e5283f', '#99122b'),
  milk: candy('#ffffff', '#ffeef4', '#e3a9c0', PLUM),
} as const;

export type CandyName = keyof typeof CANDY;

/** `#rrggbb` with an opacity from 0 to 1 */
export function alpha(hex: string, opacity: number): string {
  return hex + Math.round(opacity * 255).toString(16).padStart(2, '0');
}
