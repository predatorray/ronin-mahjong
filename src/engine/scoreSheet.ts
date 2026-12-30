/**
 * A hand from a game at a real table. The player puts in the tiles and how the hand was won, and the
 * sheet tells what it is worth. It takes only tiles that can be there: no fifth copy, no 15th tile.
 *
 * Sheets do not change; every step returns a new one.
 */
import { Meld, isAgari, isKan, isOpenMeld } from './hand';
import { DEFAULT_RULES, RuleConfig } from './rules';
import { EAST, TileId, TileKind, idsToCounts, isHonor, isRed, kindOf } from './tiles';
import { Payment, ScoreResult, computePayment, evaluateWin } from './yaku';

/** Where the next tile goes */
export const PLACES = ['hand', 'chi', 'pon', 'kan', 'ankan', 'dora', 'ura'] as const;
export type Place = (typeof PLACES)[number];

export type SheetRiichi = 'none' | 'single' | 'double';

/**
 * - `lastTile`: the last tile of the wall, or the discard after it
 * - `kanTile`: the tile drawn after a kan, or the one that somebody made a kan with
 * - `firstTurn`: before the first discard
 */
export type Circumstance = 'ippatsu' | 'lastTile' | 'kanTile' | 'firstTurn';

export type Verdict =
  | { type: 'incomplete'; missing: number }
  | { type: 'notWinning' }
  | { type: 'noYaku' }
  /** the points include the honba, but no riichi sticks */
  | { type: 'win'; score: ScoreResult; payment: Payment };

interface Sheet {
  /** the tiles in the hand, in the order in which they were put in */
  concealed: readonly TileId[];
  melds: readonly Meld[];
  /** the last tile that was put in, unless the player chose another one */
  winningTile: TileId | null;
  doraIndicators: readonly TileId[];
  uraIndicators: readonly TileId[];
  /** what the player chose; it only counts as far as it is possible with the rest */
  wantedRiichi: SheetRiichi;
  wanted: readonly Circumstance[];
  isTsumo: boolean;
  /** 0 = east */
  seatWind: number;
  roundWind: number;
  honba: number;
  rules: RuleConfig;
}

const MELD_TYPE = { chi: 'chi', pon: 'pon', kan: 'daiminkan', ankan: 'ankan' } as const;

const isFive = (kind: TileKind) => !isHonor(kind) && kind % 9 === 4;

export class ScoreSheet {
  private constructor(private readonly s: Sheet) {}

  static empty(rules: RuleConfig = DEFAULT_RULES): ScoreSheet {
    return new ScoreSheet({
      concealed: [],
      melds: [],
      winningTile: null,
      doraIndicators: [],
      uraIndicators: [],
      wantedRiichi: 'none',
      wanted: [],
      isTsumo: false,
      seatWind: 0,
      roundWind: 0,
      honba: 0,
      rules,
    });
  }

  private with(p: Partial<Sheet>): ScoreSheet {
    return new ScoreSheet({ ...this.s, ...p });
  }

  // --- tiles -----------------------------------------------------------------

  /** The tiles in the hand but the winning one, sorted */
  get hand(): TileId[] {
    return this.s.concealed.filter((t) => t !== this.s.winningTile).sort((a, b) => a - b);
  }
  get winningTile(): TileId | null {
    return this.s.winningTile;
  }
  get melds(): readonly Meld[] {
    return this.s.melds;
  }
  get doraIndicators(): readonly TileId[] {
    return this.s.doraIndicators;
  }
  get uraIndicators(): readonly TileId[] {
    return this.s.uraIndicators;
  }

  get isEmpty(): boolean {
    const { concealed, melds, doraIndicators, uraIndicators } = this.s;
    return concealed.length + melds.length + doraIndicators.length + uraIndicators.length === 0;
  }

  /** How many tiles are still missing in the hand */
  private get missing(): number {
    return 14 - 3 * this.s.melds.length - this.s.concealed.length;
  }

  canPut(kind: TileKind, red: boolean, place: Place): boolean {
    return this.tilesFor(kind, red, place) !== null;
  }

  /**
   * Adds a tile, or a whole meld: the run that starts with this tile, or three or four of it.
   * `red` stands for the red five of the suit.
   */
  put(kind: TileKind, red: boolean, place: Place): ScoreSheet {
    const tiles = this.tilesFor(kind, red, place);
    if (!tiles) return this;
    switch (place) {
      case 'hand':
        return this.with({ concealed: [...this.s.concealed, ...tiles], winningTile: tiles[0] });
      case 'dora':
        return this.with({ doraIndicators: [...this.s.doraIndicators, ...tiles] });
      case 'ura':
        return this.with({ uraIndicators: [...this.s.uraIndicators, ...tiles] });
      default: {
        const called = place === 'ankan' ? {} : { calledTile: tiles[0], from: 3 };
        return this.with({ melds: [...this.s.melds, { type: MELD_TYPE[place], tiles, ...called }] });
      }
    }
  }

  canTakeBack(place: Place): boolean {
    if (place === 'hand') return this.s.concealed.length > 0;
    if (place === 'dora') return this.s.doraIndicators.length > 0;
    if (place === 'ura') return this.s.uraIndicators.length > 0;
    return this.s.melds.length > 0;
  }

  /**
   * Removes the winning tile, which is the last one or the one that the player chose, or the last meld
   * or indicator.
   */
  takeBack(place: Place): ScoreSheet {
    if (place === 'hand') {
      const concealed = this.s.concealed.filter((t) => t !== this.s.winningTile);
      return this.with({ concealed, winningTile: concealed.at(-1) ?? null });
    }
    if (place === 'dora') return this.with({ doraIndicators: this.s.doraIndicators.slice(0, -1) });
    if (place === 'ura') return this.with({ uraIndicators: this.s.uraIndicators.slice(0, -1) });
    return this.with({ melds: this.s.melds.slice(0, -1) });
  }

  winOn(tile: TileId): ScoreSheet {
    return this.s.concealed.includes(tile) ? this.with({ winningTile: tile }) : this;
  }

  removeMeld(index: number): ScoreSheet {
    return this.with({ melds: this.s.melds.filter((_, i) => i !== index) });
  }

  /** Whether a meld has the red five; null if there is no choice. */
  hasRedFive(meld: number): boolean | null {
    const { tiles } = this.s.melds[meld];
    const five = tiles.find((t) => isFive(kindOf(t)));
    if (!this.s.rules.redFives || five === undefined) return null;
    const has = tiles.some(isRed);
    return this.copyOf(kindOf(five), !has) === null ? null : has;
  }

  /** Exchanges a five of a meld for the red one, or back. */
  switchRedFive(meld: number): ScoreSheet {
    const has = this.hasRedFive(meld);
    if (has === null) return this;
    const m = this.s.melds[meld];
    const old = m.tiles.find((t) => isFive(kindOf(t)) && isRed(t) === has)!;
    const next = this.copyOf(kindOf(old), !has)!;
    const changed = { ...m, tiles: m.tiles.map((t) => (t === old ? next : t)), calledTile: m.calledTile === old ? next : m.calledTile };
    return this.with({ melds: this.s.melds.map((x, i) => (i === meld ? changed : x)) });
  }

  /** Starts with the next hand. The winds, the honba and the rules stay. */
  clear(): ScoreSheet {
    const { rules, seatWind, roundWind, honba } = this.s;
    return ScoreSheet.empty(rules).with({ seatWind, roundWind, honba });
  }

  /** The tiles that go in together, or null if they do not fit */
  private tilesFor(kind: TileKind, red: boolean, place: Place): TileId[] | null {
    const one = () => {
      const tile = this.copyOf(kind, red);
      return tile === null ? null : [tile];
    };
    const room = this.missing >= 3 && this.s.melds.length < 4;
    switch (place) {
      case 'hand':
        return this.missing > 0 ? one() : null;
      case 'dora':
      case 'ura':
        // the first one and one for each kan
        return (place === 'dora' ? this.s.doraIndicators : this.s.uraIndicators).length < 5 ? one() : null;
      case 'chi': {
        if (!room || isHonor(kind) || kind % 9 > 6) return null;
        const run: TileId[] = [];
        for (const next of [kind, kind + 1, kind + 2]) {
          // a run takes the red five if no other is left
          const tile = this.copyOf(next, red && next === kind) ?? this.copyOf(next, true);
          if (tile === null) return null;
          run.push(tile);
        }
        return run;
      }
      default: {
        const free = this.copiesOf(kind);
        const count = place === 'pon' ? 3 : 4;
        if (!room || free.length < count) return null;
        if (!red) return free.slice(0, count);
        const tile = this.copyOf(kind, true);
        return tile === null ? null : [tile, ...free.filter((t) => t !== tile).slice(0, count - 1)];
      }
    }
  }

  /** The copies of a tile that are not on the sheet yet, the red five last */
  private copiesOf(kind: TileKind): TileId[] {
    const { concealed, melds, doraIndicators, uraIndicators } = this.s;
    const used = new Set([...concealed, ...melds.flatMap((m) => m.tiles), ...doraIndicators, ...uraIndicators]);
    return [1, 2, 3, 0].map((copy) => kind * 4 + copy).filter((t) => !used.has(t));
  }

  private copyOf(kind: TileKind, red: boolean): TileId | null {
    // without red fives the first copy is like the others
    return this.copiesOf(kind).find((t) => (this.s.rules.redFives ? isRed(t) === red : !red)) ?? null;
  }

  // --- how it was won --------------------------------------------------------

  get isTsumo(): boolean {
    return this.s.isTsumo;
  }
  get seatWind(): number {
    return this.s.seatWind;
  }
  get roundWind(): number {
    return this.s.roundWind;
  }
  get honba(): number {
    return this.s.honba;
  }
  get rules(): RuleConfig {
    return this.s.rules;
  }

  set(p: Partial<Pick<Sheet, 'isTsumo' | 'seatWind' | 'roundWind' | 'honba' | 'rules'>>): ScoreSheet {
    return this.with(p);
  }

  /** Only possible with a closed hand */
  get canRiichi(): boolean {
    return !this.s.melds.some(isOpenMeld);
  }

  get riichi(): SheetRiichi {
    return this.canRiichi ? this.s.wantedRiichi : 'none';
  }

  setRiichi(riichi: SheetRiichi): ScoreSheet {
    return this.with({ wantedRiichi: riichi });
  }

  /** Whether this can have happened with these tiles */
  allows(c: Circumstance): boolean {
    const { isTsumo, melds, winningTile } = this.s;
    switch (c) {
      case 'ippatsu':
        return this.riichi !== 'none';
      case 'lastTile':
        return true;
      case 'kanTile':
        if (isTsumo) return melds.some(isKan);
        // the other three copies of a tile that somebody makes a kan with are theirs
        return winningTile !== null && this.copiesOf(kindOf(winningTile)).length === 3;
      case 'firstTurn':
        return isTsumo && melds.length === 0 && this.riichi === 'none';
    }
  }

  has(c: Circumstance): boolean {
    if (!this.s.wanted.includes(c) || !this.allows(c)) return false;
    // a kan ends the chance of an ippatsu
    return c !== 'ippatsu' || !this.s.isTsumo || !this.has('kanTile');
  }

  toggle(c: Circumstance): ScoreSheet {
    if (this.has(c)) return this.with({ wanted: this.s.wanted.filter((x) => x !== c) });
    // these cannot happen together
    const against: Record<Circumstance, Circumstance[]> = {
      ippatsu: this.s.isTsumo ? ['kanTile'] : [],
      lastTile: ['kanTile', 'firstTurn'],
      kanTile: ['lastTile'],
      firstTurn: ['lastTile'],
    };
    return this.with({ wanted: [...this.s.wanted.filter((x) => x !== c && !against[c].includes(x)), c] });
  }

  // --- what it is worth ------------------------------------------------------

  get verdict(): Verdict {
    const { concealed, melds, winningTile, isTsumo, seatWind, roundWind, honba, rules } = this.s;
    if (this.missing > 0 || winningTile === null) return { type: 'incomplete', missing: this.missing };
    if (!isAgari(idsToCounts(concealed), melds.length)) return { type: 'notWinning' };
    const isDealer = seatWind === 0;
    const score = evaluateWin({
      concealed: concealed.slice(),
      melds: melds.slice(),
      winTile: winningTile,
      isTsumo,
      seatWind: EAST + seatWind,
      roundWind: EAST + roundWind,
      isDealer,
      riichi: this.riichi !== 'none',
      doubleRiichi: this.riichi === 'double',
      ippatsu: this.has('ippatsu'),
      haitei: isTsumo && this.has('lastTile'),
      houtei: !isTsumo && this.has('lastTile'),
      rinshan: isTsumo && this.has('kanTile'),
      chankan: !isTsumo && this.has('kanTile'),
      tenhou: isDealer && this.has('firstTurn'),
      chiihou: !isDealer && this.has('firstTurn'),
      doraIndicators: this.s.doraIndicators.map(kindOf),
      uraIndicators: this.s.uraIndicators.map(kindOf),
      rules,
    });
    if (!score) return { type: 'noYaku' };
    return { type: 'win', score, payment: computePayment(score.basePoints, isDealer, isTsumo, honba) };
  }
}
