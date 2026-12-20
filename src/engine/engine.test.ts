import { describe, expect, it } from 'vitest';
import {
  chiitoitsuShanten,
  decomposeWinningHand,
  kokushiShanten,
  shanten,
  standardShanten,
  ukeire,
  waits,
} from './hand';
import { DEFAULT_RULES } from './rules';
import {
  CHUN,
  EAST,
  HAKU,
  NORTH,
  SOUTH,
  WEST,
  doraFromIndicator,
  idsToString,
  isRed,
  kindOf,
  kindsToString,
  parseKinds,
  parseTileIds,
  toCounts,
  tileToString,
} from './tiles';
import { computeFu, computePayment, evaluateWin, limitFor } from './yaku';
import { winCtx } from '../test-support/hands';
import { slowStandardShanten } from '../test-support/slowShanten';

const counts = (s: string) => toCounts(parseKinds(s));

describe('tiles', () => {
  it('parses and prints notation', () => {
    expect(parseKinds('123m')).toEqual([0, 1, 2]);
    expect(parseKinds('1z7z')).toEqual([EAST, CHUN]);
    expect(kindsToString(parseKinds('9s1m5z'))).toBe('1m9s5z');
    const ids = parseTileIds('055m');
    expect(ids.filter(isRed)).toHaveLength(1);
    expect(idsToString(ids)).toBe('055m');
    expect(tileToString(16)).toBe('0m');
    expect(tileToString(17)).toBe('5m');
  });

  it('rejects bad notation', () => {
    expect(() => parseKinds('8z')).toThrow();
    expect(() => parseKinds('11111m')).toThrow();
    expect(() => parseKinds('12')).toThrow();
    expect(() => parseKinds('1x')).toThrow();
  });

  it('computes dora from indicators with wraparound', () => {
    expect(doraFromIndicator(parseKinds('9m')[0])).toBe(parseKinds('1m')[0]);
    expect(doraFromIndicator(parseKinds('4p')[0])).toBe(parseKinds('5p')[0]);
    expect(doraFromIndicator(NORTH)).toBe(EAST);
    expect(doraFromIndicator(WEST)).toBe(NORTH);
    expect(doraFromIndicator(CHUN)).toBe(HAKU);
    expect(doraFromIndicator(HAKU)).toBe(HAKU + 1);
  });
});

describe('shanten', () => {
  it('recognises complete hands', () => {
    expect(shanten(counts('123456789m11p234s'))).toBe(-1);
    expect(shanten(counts('1122m3344p5566s77z'))).toBe(-1);
    expect(shanten(counts('19m19p19s12345677z'))).toBe(-1);
  });

  it('counts tenpai and iishanten', () => {
    expect(standardShanten(counts('123456789m1234p'))).toBe(0);
    expect(chiitoitsuShanten(counts('1122m3344p5566s7z'))).toBe(0);
    expect(kokushiShanten(counts('19m19p19s1234567z'))).toBe(0);
    expect(shanten(counts('123456789m1235p'))).toBe(0);
    expect(shanten(counts('123456789m1357p'))).toBe(1);
    expect(shanten(counts('147m258p369s1234z'))).toBe(6); // worst standard ~ but chiitoi/kokushi
  });

  it('accounts for declared melds', () => {
    // 3 melds declared, 4 concealed tiles waiting on a pair
    expect(standardShanten(counts('1234p'), 3)).toBe(0);
    expect(standardShanten(counts('11p'), 4)).toBe(-1);
    expect(shanten(counts('1p'), 4)).toBe(0);
  });

  it('finds waits', () => {
    expect(waits(counts('1112345678999m'))).toEqual(parseKinds('123456789m'));
    expect(waits(counts('123456789m1234p'))).toEqual(parseKinds('14p'));
    expect(waits(counts('19m19p19s1234567z'))).toHaveLength(13);
    expect(waits(counts('13m456p789s11122z'))).toEqual(parseKinds('2m'));
    // holding all four of the only wait is not tenpai
    expect(waits(counts('1111m234p567s789s'))).toEqual(parseKinds('1m').filter(() => false));
  });

  it('agrees with waits for random 13-tile hands (property)', () => {
    let seed = 7;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let n = 0; n < 300; n++) {
      const deck = Array.from({ length: 136 }, (_, i) => i);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const c = toCounts(deck.slice(0, 13).map(kindOf));
      const s = shanten(c);
      const w = waits(c);
      if (s === 0) expect(w.length + c.filter((x) => x === 4).length).toBeGreaterThan(0);
      else expect(w).toEqual([]);
      // drawing a tile can improve shanten by at most 1
      const c14 = toCounts(deck.slice(0, 14).map(kindOf));
      expect(shanten(c14)).toBeGreaterThanOrEqual(s - 1);
    }
  });

  it('fast standard shanten matches the exhaustive oracle', () => {
    let seed = 11;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let n = 0; n < 400; n++) {
      const deck = Array.from({ length: 136 }, (_, i) => i);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      // biased hands: draw from a single suit sometimes to get complex shapes
      const size = [13, 14, 10, 11, 7, 8, 4, 5][n % 8];
      const melds = (14 - size - (size % 3 === 1 ? 1 : 0)) / 3;
      const src = n % 3 === 0 ? deck.filter((t) => t < 36) : deck;
      const c = toCounts(src.slice(0, size).map(kindOf));
      expect(standardShanten(c, melds)).toBe(slowStandardShanten(c, melds));
    }
  });

  it('computes ukeire', () => {
    const u = ukeire(counts('123456789m1234p'), 0);
    expect(u.shanten).toBe(0);
    expect(u.kinds).toEqual(parseKinds('14p'));
    expect(u.total).toBe(6);
  });
});

describe('decomposition', () => {
  it('lists all wait interpretations', () => {
    const ids = parseTileIds('123m456p789s11z345m');
    const ds = decomposeWinningHand(ids, [], parseKinds('3m')[0], true);
    const waitsFound = ds.map((d) => d.wait).sort();
    expect(waitsFound).toEqual(['penchan', 'ryanmen']);
  });

  it('marks ron-completed triplets as open', () => {
    const ids = parseTileIds('123m456p99p55s789s'.replace('99p', '999p'));
    const ds = decomposeWinningHand(ids, [], parseKinds('9p')[0], true);
    const d = ds.find((x) => x.form === 'standard' && x.wait === 'shanpon');
    expect(d && d.form === 'standard' && d.sets.find((s) => s.kind === parseKinds('9p')[0])?.open).toBe(true);
  });
});

function score(opts: Parameters<typeof winCtx>[0]) {
  const r = evaluateWin(winCtx(opts));
  return r;
}

function yakuIds(opts: Parameters<typeof winCtx>[0]): string[] {
  return (score(opts)?.yaku ?? []).map((y) => y.id).sort();
}

describe('yaku', () => {
  it('riichi pinfu tanyao ron = 3900', () => {
    const r = score({ hand: '234m567m234p678s55s', win: '2m', riichi: true })!;
    expect(r.yaku.map((y) => y.id).sort()).toEqual(['pinfu', 'riichi', 'tanyao']);
    expect(r.fu).toBe(30);
    expect(r.han).toBe(3);
    expect(computePayment(r.basePoints, false, false).ron).toBe(3900);
    expect(computePayment(r.basePoints, true, false).ron).toBe(5800);
  });

  it('no yaku → null', () => {
    expect(score({ hand: '123m456m999p789s55s', win: '1m' })).toBeNull();
  });

  it('pinfu tsumo is 20 fu', () => {
    const r = score({ hand: '234m567m234p678s55s', win: '2m', tsumo: true })!;
    expect(r.fu).toBe(20);
    expect(r.yaku.map((y) => y.id).sort()).toEqual(['menzenTsumo', 'pinfu', 'tanyao']);
    const p = computePayment(r.basePoints, false, true);
    expect([p.tsumoNonDealer, p.tsumoDealer]).toEqual([700, 1300]);
  });

  it('open tanyao and the kuitan toggle', () => {
    const opts = { hand: '567p678s345s88p', win: '8p', melds: ['chi:234m'] };
    const r = score(opts)!;
    expect(r.yaku.map((y) => y.id)).toEqual(['tanyao']);
    expect(r.fu).toBe(30);
    expect(computePayment(r.basePoints, false, false).ron).toBe(1000);
    expect(score({ ...opts, rules: { ...DEFAULT_RULES, openTanyao: false } })).toBeNull();
  });

  it('iipeikou / ryanpeikou', () => {
    expect(yakuIds({ hand: '112233m456p789s55p', win: '3m' })).toEqual(['iipeikou']);
    const ryan = score({ hand: '223344m556677p55s', win: '2m' })!;
    expect(ryan.yaku.map((y) => y.id)).toContain('ryanpeikou');
    expect(ryan.yaku.map((y) => y.id)).not.toContain('chiitoitsu');
  });

  it('yakuhai including double wind', () => {
    expect(yakuIds({ hand: '555z123m456p789s11p', win: '1p' })).toEqual(['haku']);
    // East round, East seat: double east
    expect(yakuIds({ hand: '111z123m456p789s11p', win: '1p', seatWind: EAST, dealer: true })).toEqual([
      'roundWind',
      'seatWind',
    ]);
    // North is nobody's wind here
    expect(score({ hand: '444z123m456p789s11p', win: '1p' })).toBeNull();
  });

  it('chanta / junchan / honroutou', () => {
    expect(yakuIds({ hand: '123m789m123p999s11z', win: '3m' })).toContain('chanta');
    expect(yakuIds({ hand: '123m789m123p999s11s', win: '3m' })).toEqual(['junchan']);
    const hr = yakuIds({ hand: '111m999p111z22z999s', win: '9s' });
    expect(hr).toEqual(['honroutou', 'roundWind', 'sanankou', 'toitoi']);
  });

  it('ittsu and sanshoku', () => {
    expect(yakuIds({ hand: '123456789m123p55s', win: '5s' })).toContain('ittsu');
    expect(yakuIds({ hand: '123m123p123s456m55z', win: '5z' })).toContain('sanshokuDoujun');
    expect(yakuIds({ hand: '222m222p222s456m11s', win: '1s' })).toContain('sanshokuDoukou');
    // open ittsu is 1 han
    const open = score({ hand: '456789m123p55s', win: '5s', melds: ['chi:123m'] })!;
    expect(open.yaku.find((y) => y.id === 'ittsu')?.han).toBe(1);
  });

  it('toitoi / sanankou / sankantsu', () => {
    const tt = score({ hand: '444s666s55p', win: '5p', melds: ['pon:222m', 'pon:333p'] })!;
    expect(tt.yaku.map((y) => y.id).sort()).toEqual(['tanyao', 'toitoi']);
    expect(yakuIds({ hand: '111m333p777s456s99p', win: '4s' })).toEqual(['sanankou']);
    expect(
      yakuIds({ hand: '456s99p', win: '4s', melds: ['ankan:1111m', 'ankan:3333p', 'daiminkan:7777s'] }),
    ).toEqual(['sankantsu']);
  });

  it('shousangen', () => {
    expect(yakuIds({ hand: '555z666z77z123m456p', win: '6p' })).toEqual(['haku', 'hatsu', 'shousangen']);
  });

  it('honitsu / chinitsu', () => {
    expect(yakuIds({ hand: '123456m789m111z22z', win: '2z' })).toEqual(['honitsu', 'ittsu', 'roundWind']);
    const ch = score({ hand: '22234345678999m', win: '9m' })!;
    expect(ch.yaku.map((y) => y.id)).toContain('chinitsu');
    expect(ch.yaku.find((y) => y.id === 'chinitsu')?.han).toBe(6);
  });

  it('chiitoitsu is 25 fu', () => {
    const r = score({ hand: '1122m3344p5566s77z', win: '7z' })!;
    expect(r.yaku.map((y) => y.id)).toEqual(['chiitoitsu']);
    expect(r.fu).toBe(25);
    expect(computePayment(r.basePoints, false, false).ron).toBe(1600);
  });

  it('situational yaku', () => {
    const base = { hand: '234m567m234p678s55s', win: '2m' };
    expect(yakuIds({ ...base, riichi: true, ippatsu: true })).toContain('ippatsu');
    expect(yakuIds({ ...base, doubleRiichi: true, riichi: true })).toContain('doubleRiichi');
    expect(yakuIds({ ...base, tsumo: true, haitei: true })).toContain('haitei');
    expect(yakuIds({ ...base, houtei: true })).toContain('houtei');
    expect(yakuIds({ ...base, chankan: true })).toContain('chankan');
    expect(yakuIds({ ...base, tsumo: true, rinshan: true })).toContain('rinshan');
    expect(yakuIds({ ...base, tsumo: true, rinshan: true, haitei: true })).not.toContain('haitei');
  });

  it('counts dora, aka and ura (ura only with riichi)', () => {
    const r = score({ hand: '234m067m234p678s55s', win: '2m', riichi: true, dora: '1m', ura: '4s' })!;
    expect(r.dora).toBe(1);
    expect(r.aka).toBe(1);
    expect(r.ura).toBe(2);
    const noRiichi = score({ hand: '234m067m234p678s55s', win: '2m', dora: '1m', ura: '4s' })!;
    expect(noRiichi.ura).toBe(0);
  });
});

describe('yakuman', () => {
  const ym = (opts: Parameters<typeof winCtx>[0]) => score(opts)!;
  it('kokushi and 13-wait', () => {
    expect(ym({ hand: '19m19p19s12345677z', win: '1m' }).yakumanMultiplier).toBe(1);
    expect(ym({ hand: '19m19p19s12345677z', win: '7z' }).yakumanMultiplier).toBe(2);
    const k13 = ym({ hand: '119m19p19s1234567z', win: '1m' });
    expect(k13.yaku[0].id).toBe('kokushi13');
    expect(k13.yakumanMultiplier).toBe(2);
    const single = ym({
      hand: '119m19p19s1234567z',
      win: '1m',
      rules: { ...DEFAULT_RULES, doubleYakuman: false },
    });
    expect(single.yakumanMultiplier).toBe(1);
  });

  it('suuankou: tsumo yes, ron on shanpon no, tanki double', () => {
    expect(ym({ hand: '111m222p333s44s555z', win: '3s', tsumo: true }).yaku.map((y) => y.id)).toContain(
      'suuankou',
    );
    const ron = ym({ hand: '111m222p333s44s555z', win: '3s' });
    expect(ron.yakumanMultiplier).toBe(0);
    expect(ron.yaku.map((y) => y.id)).toContain('sanankou');
    expect(ym({ hand: '111m222p333s444s55z', win: '5z' }).yaku.map((y) => y.id)).toContain('suuankouTanki');
  });

  it('dragons and winds', () => {
    expect(ym({ hand: '555z666z777z123m11p', win: '1p' }).yaku.map((y) => y.id)).toEqual(['daisangen']);
    expect(ym({ hand: '111z222z333z44z123m', win: '3m' }).yaku.map((y) => y.id)).toEqual(['shousuushii']);
    const ds = ym({ hand: '111z222z333z444z11m', win: '1m' });
    expect(ds.yaku.map((y) => y.id)).toContain('daisuushii');
  });

  it('tsuuiisou / chinroutou / ryuuiisou', () => {
    expect(ym({ hand: '11z22z33z44z55z66z77z', win: '7z' }).yaku.map((y) => y.id)).toEqual(['tsuuiisou']);
    expect(ym({ hand: '111m999m111p999p11s', win: '1s', tsumo: true }).yaku.map((y) => y.id)).toContain(
      'chinroutou',
    );
    expect(ym({ hand: '223344s666s888s66z', win: '6z' }).yaku.map((y) => y.id)).toEqual(['ryuuiisou']);
  });

  it('chuuren and junsei chuuren', () => {
    expect(ym({ hand: '11112345678999m', win: '1m' }).yaku[0].id).toBe('junseiChuuren');
    expect(ym({ hand: '11112345678999m', win: '5m' }).yaku[0].id).toBe('chuuren');
  });

  it('suukantsu, tenhou, chiihou', () => {
    expect(
      ym({
        hand: '11p',
        win: '1p',
        melds: ['ankan:1111m', 'daiminkan:2222m', 'kakan:3333s', 'daiminkan:4444z'],
      }).yaku.map((y) => y.id),
    ).toContain('suukantsu');
    expect(ym({ hand: '234m567m234p678s55s', win: '2m', tsumo: true, tenhou: true, dealer: true }).yaku[0].id).toBe(
      'tenhou',
    );
    expect(ym({ hand: '234m567m234p678s55s', win: '2m', tsumo: true, chiihou: true }).yaku[0].id).toBe('chiihou');
  });

  it('kazoe yakuman at 13 han', () => {
    const r = ym({
      hand: '22334455667788m',
      win: '8m',
      tsumo: true,
      riichi: true,
      dora: '1m',
    });
    // chinitsu 6 + riichi 1 + tsumo 1 + dora 3 + ... >= 13
    expect(r.han).toBeGreaterThanOrEqual(13);
    expect(r.limit).toBe('kazoe yakuman');
    expect(r.basePoints).toBe(8000);
  });
});

describe('fu', () => {
  it('concealed terminal triplet + menzen ron', () => {
    const ctx = winCtx({ hand: '123m456m999p789s55s', win: '1m', riichi: true });
    const r = evaluateWin(ctx)!;
    expect(r.fu).toBe(40);
    expect(computePayment(r.basePoints, false, false).ron).toBe(1300);
  });

  it('shanpon ron counts the triplet as open', () => {
    const ron = evaluateWin(winCtx({ hand: '123m456m999p55s789s', win: '9p', riichi: true }))!;
    expect(ron.fu).toBe(40);
    const tsumo = evaluateWin(winCtx({ hand: '123m456m999p55s789s', win: '9p', riichi: true, tsumo: true }))!;
    expect(tsumo.fu).toBe(30);
  });

  it('closed honor kan is 32 fu', () => {
    const r = evaluateWin(winCtx({ hand: '123m456p789s55s', win: '5s', melds: ['ankan:1111z'] }))!;
    // 20 + 10 menzen ron + 32 ankan + 2 tanki = 64 -> 70
    expect(r.fu).toBe(70);
    expect(computeFu(r.decomposition, winCtx({ hand: '123m456p789s55s', win: '5s', melds: ['ankan:1111z'] }))).toBe(
      70,
    );
  });

  it('yakuhai pair and double wind pair', () => {
    const r = evaluateWin(
      winCtx({ hand: '123m456p789s234s11z', win: '2s', riichi: true, seatWind: EAST, roundWind: EAST }),
    )!;
    // 20 + 10 + 4 (double wind pair) = 34 -> 40
    expect(r.fu).toBe(40);
    const south = evaluateWin(winCtx({ hand: '123m456p789s234s22z', win: '2s', riichi: true, seatWind: SOUTH }))!;
    expect(south.fu).toBe(40);
  });
});

describe('points', () => {
  it('limits', () => {
    expect(limitFor(3, 70, DEFAULT_RULES).limit).toBe('mangan');
    expect(limitFor(4, 30, DEFAULT_RULES).limit).toBe('');
    expect(limitFor(4, 30, { ...DEFAULT_RULES, kiriageMangan: true }).limit).toBe('mangan');
    expect(limitFor(6, 30, DEFAULT_RULES).limit).toBe('haneman');
    expect(limitFor(8, 30, DEFAULT_RULES).limit).toBe('baiman');
    expect(limitFor(11, 30, DEFAULT_RULES).limit).toBe('sanbaiman');
    expect(limitFor(13, 30, DEFAULT_RULES).limit).toBe('kazoe yakuman');
    expect(limitFor(13, 30, { ...DEFAULT_RULES, kazoeYakuman: false }).limit).toBe('sanbaiman');
  });

  it('payment table samples', () => {
    expect(computePayment(30 * 8, false, false).ron).toBe(1000);
    expect(computePayment(30 * 8, true, false).ron).toBe(1500);
    expect(computePayment(40 * 8, false, false).ron).toBe(1300);
    expect(computePayment(30 * 64, false, false).ron).toBe(7700);
    expect(computePayment(30 * 64, true, false).ron).toBe(11600);
    expect(computePayment(2000, false, false).ron).toBe(8000);
    expect(computePayment(2000, true, true)).toMatchObject({ tsumoNonDealer: 4000, total: 12000 });
    expect(computePayment(2000, false, true)).toMatchObject({ tsumoDealer: 4000, tsumoNonDealer: 2000 });
    expect(computePayment(30 * 8, false, true, 2)).toMatchObject({ tsumoDealer: 700, tsumoNonDealer: 500 });
    expect(computePayment(30 * 8, false, false, 2).ron).toBe(1600);
  });
});
