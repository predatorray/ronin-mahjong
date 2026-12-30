import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from './rules';
import { Place, ScoreSheet } from './scoreSheet';
import { isRed, kindOf, parseKinds, parseTileIds } from './tiles';

/** Puts in tiles like "406p" (0 = red five); a meld place takes one tile per meld. */
function put(sheet: ScoreSheet, notation: string, place: Place = 'hand'): ScoreSheet {
  const tiles = [...notation.matchAll(/(\d+)([mpsz])/g)].flatMap(([, digits, suit]) => [...digits].map((d) => ({ red: d === '0', notation: `${d === '0' ? 5 : d}${suit}` })));
  return tiles.reduce((s, t) => s.put(kind(t.notation), t.red, place), sheet);
}
const kind = (notation: string) => parseKinds(notation)[0];
const make = (hand: string, melds: [Place, string][] = []) => put(melds.reduce((s, [place, tile]) => put(s, tile, place), ScoreSheet.empty()), hand);

const win = (sheet: ScoreSheet) => {
  const v = sheet.verdict;
  if (v.type !== 'win') throw new Error(`not a win: ${v.type}`);
  return v;
};
const yaku = (sheet: ScoreSheet) => new Set(win(sheet).score.yaku.map((y) => y.id));

describe('ScoreSheet', () => {
  it('scores a hand', () => {
    let sheet = put(make('234m406p678s2288s3m').setRiichi('single'), '1m', 'dora');
    expect(sheet.verdict.type).toBe('notWinning');
    sheet = sheet.takeBack('hand').takeBack('hand');
    expect(sheet.verdict).toEqual({ type: 'incomplete', missing: 2 });
    sheet = sheet.clear();
    expect(sheet.isEmpty).toBe(true);
    expect(sheet.riichi).toBe('none');

    sheet = put(put(sheet.set({ seatWind: 1 }).setRiichi('single'), '234m406p67822s34p2p'), '1m', 'dora');
    const { score, payment } = win(sheet);
    expect(yaku(sheet)).toEqual(new Set(['riichi', 'pinfu', 'tanyao']));
    // and a dora and a red five
    expect([score.han, score.fu, score.dora, score.aka, score.limit]).toEqual([5, 30, 1, 1, 'mangan']);
    expect(payment.total).toBe(8000);
    expect(kindOf(sheet.winningTile!)).toBe(kind('2p'));
    expect(sheet.hand).toHaveLength(13);
    expect(sheet.hand).not.toContain(sheet.winningTile);
  });

  it('splits the payment of a tsumo', () => {
    const sheet = make('234m456p67822s34p2p').set({ isTsumo: true, honba: 1 });
    // as the dealer
    expect(win(sheet).payment).toEqual({ tsumoNonDealer: 1400, total: 4200 });
    expect(win(sheet.set({ seatWind: 2 })).payment).toEqual({ tsumoDealer: 1400, tsumoNonDealer: 800, total: 3000 });
  });

  it('lets the player choose the winning tile', () => {
    let sheet = put(make('123m456p789s1122z3z').takeBack('hand'), '1z');
    expect(yaku(sheet).size).toBe(2);
    expect(win(sheet).score.fu).toBe(40);
    const three = sheet.hand.find((t) => kindOf(t) === kind('3m'))!;
    sheet = sheet.winOn(three);
    expect(sheet.winningTile).toBe(three);
    expect(sheet.hand).toHaveLength(13);
    expect(sheet.verdict.type).toBe('win');
    // not a tile of the hand
    expect(sheet.winOn(parseTileIds('9m')[0])).toBe(sheet);
  });

  it('takes whole melds', () => {
    let sheet = make('22s45m6m', [['chi', '7p'], ['pon', '5z'], ['ankan', '5s']]);
    expect(sheet.melds.map((m) => m.type)).toEqual(['chi', 'pon', 'ankan']);
    expect(sheet.melds[0].tiles.map(kindOf)).toEqual(parseKinds('789p'));
    expect(sheet.melds[0].calledTile).toBe(sheet.melds[0].tiles[0]);
    expect(sheet.melds[2].tiles.some(isRed)).toBe(true);
    expect(yaku(sheet)).toEqual(new Set(['haku']));
    expect(win(sheet).score.aka).toBe(1);

    sheet = sheet.setRiichi('double');
    expect(sheet.canRiichi).toBe(false);
    expect(sheet.riichi).toBe('none');
    sheet = sheet.removeMeld(0);
    expect(sheet.verdict).toEqual({ type: 'incomplete', missing: 3 });
    expect(sheet.canPut(kind('5s'), false, 'hand')).toBe(false);
  });

  it('knows which melds can have the red five', () => {
    let sheet = make('22s', [['chi', '3m'], ['chi', '6m'], ['pon', '5p']]);
    expect([0, 1, 2].map((i) => sheet.hasRedFive(i))).toEqual([false, null, false]);
    sheet = sheet.switchRedFive(0);
    expect(sheet.hasRedFive(0)).toBe(true);
    expect(sheet.melds[0].tiles.some(isRed)).toBe(true);
    expect(sheet.switchRedFive(0).hasRedFive(0)).toBe(false);
    sheet = sheet.switchRedFive(2);
    expect(sheet.hasRedFive(2)).toBe(true);
    expect(sheet.melds[2].tiles).toHaveLength(3);
    expect(sheet.melds[2].calledTile).toBe(sheet.melds[2].tiles[0]);
    // the red one goes into a run when it is the only one left
    expect(put(make('555m'), '3m', 'chi').melds[0].tiles.some(isRed)).toBe(true);
  });

  it('takes only tiles that can be there', () => {
    const can = (s: ScoreSheet, tile: string, place: Place, red = false) => s.canPut(kind(tile), red, place);
    let sheet = make('1111m');
    expect([can(sheet, '1m', 'hand'), can(sheet, '1m', 'dora'), can(sheet, '1m', 'chi')]).toEqual([false, false, false]);
    expect([can(sheet, '8m', 'chi'), can(sheet, '1z', 'chi')]).toEqual([false, false]);
    // three plain fives and a red one
    sheet = put(sheet, '555p');
    expect([can(sheet, '5p', 'hand'), can(sheet, '5p', 'hand', true), can(sheet, '4p', 'hand', true)]).toEqual([false, true, false]);
    sheet = sheet.set({ rules: { ...DEFAULT_RULES, redFives: false } });
    expect([can(sheet, '5p', 'hand'), can(sheet, '5p', 'hand', true)]).toEqual([true, false]);
    // 12 tiles: no room for a meld
    sheet = put(sheet, '22334z');
    expect([can(sheet, '9s', 'hand'), can(sheet, '9s', 'pon')]).toEqual([true, false]);
    sheet = put(sheet, '99s');
    expect([can(sheet, '9s', 'hand'), can(sheet, '9s', 'dora')]).toEqual([false, true]);
    sheet = put(sheet, '67899s', 'dora');
    expect([can(sheet, '1s', 'dora'), can(sheet, '1s', 'ura')]).toEqual([false, true]);
  });

  it('keeps the circumstances possible', () => {
    // no yaku without them
    let sheet = make('22s45m6m', [['chi', '7p'], ['pon', '9s'], ['kan', '2z']]);
    expect(sheet.verdict.type).toBe('noYaku');
    sheet = sheet.toggle('lastTile');
    expect(yaku(sheet)).toEqual(new Set(['houtei']));
    sheet = sheet.toggle('kanTile');
    expect(yaku(sheet)).toEqual(new Set(['chankan']));
    expect(sheet.has('lastTile')).toBe(false);
    sheet = sheet.set({ isTsumo: true });
    expect(yaku(sheet)).toEqual(new Set(['rinshan']));
    sheet = sheet.toggle('lastTile');
    expect(yaku(sheet)).toEqual(new Set(['haitei']));
    expect([sheet.allows('ippatsu'), sheet.allows('firstTurn')]).toEqual([false, false]);
    // nobody else can make a kan with a tile that this hand has twice
    sheet = sheet.set({ isTsumo: false });
    sheet = sheet.winOn(sheet.hand.find((t) => kindOf(t) === kind('2s'))!);
    expect(sheet.allows('kanTile')).toBe(false);

    sheet = make('123m456p789s11222z').set({ isTsumo: true });
    expect([sheet.allows('firstTurn'), sheet.allows('kanTile')]).toEqual([true, false]);
    sheet = sheet.toggle('firstTurn');
    expect(yaku(sheet)).toEqual(new Set(['tenhou']));
    sheet = sheet.set({ seatWind: 3 });
    expect(yaku(sheet)).toEqual(new Set(['chiihou']));
    expect(win(sheet).payment.total).toBe(32000);
    sheet = sheet.setRiichi('double').toggle('ippatsu');
    expect(yaku(sheet)).toEqual(new Set(['doubleRiichi', 'ippatsu', 'menzenTsumo']));
  });

  it('follows the rules of the table', () => {
    const sheet = make('22s45m6m', [['chi', '6p'], ['pon', '4s'], ['chi', '2p']]);
    expect(yaku(sheet)).toEqual(new Set(['tanyao']));
    expect(sheet.set({ rules: { ...DEFAULT_RULES, openTanyao: false } }).verdict.type).toBe('noYaku');
    expect(win(make('1133m2244p5566s7z7z')).payment.total).toBe(2400);
  });

  it('counts ura dora only after riichi', () => {
    const sheet = put(make('234m456p67822s34p2p'), '1s', 'ura');
    expect(win(sheet).score.ura).toBe(0);
    expect(win(sheet.setRiichi('single')).score.ura).toBe(2);
  });
});
