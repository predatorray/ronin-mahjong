/**
 * Hands in the guides, written like `234m 567m (666z) [1111p] 67s +8s`: sets with spaces between them,
 * called sets in round brackets, closed kans in square ones, and the winning tile last.
 */
import type { MeldType } from '../src/engine/hand';

export interface HandGroup {
  tiles: string;
  type: 'closed' | 'called' | 'closedKan' | 'win';
}

export function parseHand(hand: string): HandGroup[] {
  return hand.split(' ').map((g) => {
    if (g.startsWith('+')) return { tiles: g.slice(1), type: 'win' };
    if (g.startsWith('(')) return { tiles: g.slice(1, -1), type: 'called' };
    if (g.startsWith('[')) return { tiles: g.slice(1, -1), type: 'closedKan' };
    return { tiles: g, type: 'closed' };
  });
}

/** The same hand for the scoring engine, in the notation of `winCtx` */
export function handForEngine(hand: string): { hand: string; win: string; melds: string[] } {
  const groups = parseHand(hand);
  const type = ({ tiles, type }: HandGroup): MeldType => (type === 'closedKan' ? 'ankan' : tiles.length === 5 ? 'daiminkan' : tiles[0] === tiles[1] ? 'pon' : 'chi');
  return {
    hand: groups.filter((g) => g.type === 'closed' || g.type === 'win').map((g) => g.tiles).join(''),
    win: groups.find((g) => g.type === 'win')!.tiles,
    melds: groups.filter((g) => g.type === 'called' || g.type === 'closedKan').map((g) => `${type(g)}:${g.tiles}`),
  };
}

export interface YakuSpec {
  id: string;
  /** in a closed hand; 13 stands for a yakuman */
  han: number;
  /** after a call; null if the hand has to be closed */
  open: number | null;
  /** an example, for the yaku that are about the tiles */
  hand?: string;
}

export const YAKUMAN = 13;

/** In the order of the page. The tests check every example and value with the engine of the game. */
export const YAKU: readonly YakuSpec[] = [
  { id: 'riichi', han: 1, open: null },
  { id: 'ippatsu', han: 1, open: null },
  { id: 'menzenTsumo', han: 1, open: null },
  { id: 'tanyao', han: 1, open: 1, hand: '234m 345m 456p 22s 67s +8s' },
  { id: 'yakuhai', han: 1, open: 1, hand: '234m 456p 99s 78s (666z) +9s' },
  { id: 'pinfu', han: 1, open: null, hand: '123m 567m 345p 88p 67s +8s' },
  { id: 'iipeikou', han: 1, open: null, hand: '223344m 567p 99s 78s +9s' },
  { id: 'haitei', han: 1, open: 1 },
  { id: 'houtei', han: 1, open: 1 },
  { id: 'rinshan', han: 1, open: 1 },
  { id: 'chankan', han: 1, open: 1 },
  { id: 'doubleRiichi', han: 2, open: null },
  { id: 'chiitoitsu', han: 2, open: null, hand: '11m 33m 44p 77p 22s 88s 7z +7z' },
  { id: 'sanshokuDoujun', han: 2, open: 1, hand: '123m 123p 123s 456m 5s +5s' },
  { id: 'ittsu', han: 2, open: 1, hand: '123m 456m 789m 66s 34p +5p' },
  { id: 'chanta', han: 2, open: 1, hand: '123m 789m 333z 11s 78p +9p' },
  { id: 'toitoi', han: 2, open: 2, hand: '(222m) (777p) 444s 99m 11p +1p' },
  { id: 'sanankou', han: 2, open: 2, hand: '222m 555p 888s 44z 45s +6s' },
  { id: 'sanshokuDoukou', han: 2, open: 2, hand: '(333m) 333p 333s 55p 78m +9m' },
  { id: 'sankantsu', han: 2, open: 2, hand: '[1111m] (5555p) (9999s) 33z 67m +8m' },
  { id: 'shousangen', han: 2, open: 2, hand: '555z 666z 77z 234m 67p +8p' },
  { id: 'honroutou', han: 2, open: 2, hand: '(111m) (999p) 111s 99s 33z +3z' },
  { id: 'honitsu', han: 3, open: 2, hand: '11m 345m 999m 333z 67m +8m' },
  { id: 'junchan', han: 3, open: 2, hand: '123m 789m 123p 99s 78p +9p' },
  { id: 'ryanpeikou', han: 3, open: null, hand: '223344m 77p 66p 88p 5s +5s' },
  { id: 'chinitsu', han: 6, open: 5, hand: '234p 234p 567p 999p 8p +8p' },
  { id: 'kokushi', han: YAKUMAN, open: null, hand: '119m 19p 19s 123456z +7z' },
  { id: 'suuankou', han: YAKUMAN, open: null, hand: '111m 555m 333p 22z 88s +8s' },
  { id: 'daisangen', han: YAKUMAN, open: YAKUMAN, hand: '555z 666z (777z) 99p 23m +4m' },
  { id: 'shousuushii', han: YAKUMAN, open: YAKUMAN, hand: '111z (222z) 333z 44z 56m +7m' },
  { id: 'daisuushii', han: YAKUMAN, open: YAKUMAN, hand: '111z (222z) 333z 444z 5m +5m' },
  { id: 'tsuuiisou', han: YAKUMAN, open: YAKUMAN, hand: '(111z) 222z 555z 77z 66z +6z' },
  { id: 'chinroutou', han: YAKUMAN, open: YAKUMAN, hand: '(111m) (999p) 999m 11s 11p +1p' },
  { id: 'ryuuiisou', han: YAKUMAN, open: YAKUMAN, hand: '223344s 666s 88s 66z +6z' },
  { id: 'chuuren', han: YAKUMAN, open: null, hand: '1123455678999m +1m' },
  { id: 'suukantsu', han: YAKUMAN, open: YAKUMAN, hand: '[1111m] (5555p) (9999s) [3333z] 5m +5m' },
  { id: 'tenhou', han: YAKUMAN, open: null },
  { id: 'chiihou', han: YAKUMAN, open: null },
];

/** The two hands that the scoring guide counts, and what they are worth by ron to a player who is not the dealer */
export const COUNTED = [
  { hand: '234m 567m 345p 88p 67s +8s', riichi: true, han: 3, fu: 30, points: 3900 },
  { hand: '(666z) 111m 567p 99s 46s +5s', riichi: false, han: 1, fu: 40, points: 1300 },
];
