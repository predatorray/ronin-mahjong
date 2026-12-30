/**
 * The table in perspective. Lengths are in tile widths: the table is the plane z = 0 with its centre at
 * the origin; x points right, y away from the player at this device, z up. A camera behind that player
 * turns points on the table into points on the screen, and flat elements into CSS transforms.
 */
import type { Metrics } from '../kit/metrics';
import { LaidMeld, TILE_HEIGHT, layMeld, meldWidth } from '../tiles/FlatTile';
import type { TileId } from '../../engine/tiles';

export type Vec = readonly [x: number, y: number, z: number];

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const times = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** As seen by the player `turn` places further on: 0 = bottom, 1 = right, 2 = top, 3 = left. */
export function turned([x, y, z]: Vec, turn: number): Vec {
  switch (turn) {
    case 1:
      return [-y, x, z];
    case 2:
      return [-x, -y, z];
    case 3:
      return [y, -x, z];
    default:
      return [x, y, z];
  }
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** from the centre of the table, in tile widths */
const DISTANCE = 30;

export class Camera {
  private readonly sin: number;
  private readonly cos: number;
  readonly eye: Vec;

  constructor(
    /** where the centre of the table is on the screen */
    readonly centre: Point,
    /** pixels per tile width at the centre of the table */
    readonly scale: number,
    /** in degrees; 0 looks straight down, larger angles look from further behind the player */
    readonly tilt: number,
  ) {
    this.sin = Math.sin((tilt * Math.PI) / 180);
    this.cos = Math.cos((tilt * Math.PI) / 180);
    this.eye = [0, -this.sin * DISTANCE, this.cos * DISTANCE];
  }

  /** Homogeneous screen coordinates (x * w, y * w, w) */
  private homogeneous([x, y, z]: Vec, point: 0 | 1): Vec {
    const up = y * this.cos + z * this.sin;
    const near = z * this.cos - y * this.sin;
    const w = point - near / DISTANCE;
    return [this.centre.x * w + this.scale * x, this.centre.y * w - this.scale * up, w];
  }

  project(p: Vec): Point {
    const [x, y, w] = this.homogeneous(p, 1);
    return { x: x / w, y: y / w };
  }

  /**
   * The CSS transform that lays a flat element on the table: its top left corner goes to `origin`, and a
   * pixel to the right or down in it goes `right` or `down` in the world. The element needs
   * `transform-origin: 0 0`. Depth is dropped: elements cover each other in the order of the page.
   */
  transform(origin: Vec, right: Vec, down: Vec): string {
    const r = this.homogeneous(right, 0);
    const d = this.homogeneous(down, 0);
    const o = this.homogeneous(origin, 1);
    const n = (v: number) => +v.toFixed(9);
    return `matrix3d(${n(r[0])},${n(r[1])},0,${n(r[2])},${n(d[0])},${n(d[1])},0,${n(d[2])},0,0,1,0,${n(o[0])},${n(o[1])},0,${n(o[2])})`;
  }

  /** Whether a side with this normal, through this point, faces the camera */
  sees(normal: Vec, through: Vec): boolean {
    return dot(add(this.eye, times(through, -1)), normal) > 0;
  }

  distanceTo(p: Vec): number {
    const d = add(this.eye, times(p, -1));
    return Math.sqrt(dot(d, d));
  }

  /** The camera from which `points` just fit into `rect` */
  static fitting(points: readonly Vec[], rect: Rect, tilt: number): Camera {
    const flat = points.map((p) => new Camera({ x: 0, y: 0 }, 1, tilt).project(p));
    const xs = flat.map((p) => p.x);
    const ys = flat.map((p) => p.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const scale = Math.min(rect.w / (right - left), rect.h / (bottom - top));
    return new Camera({ x: rect.x + rect.w / 2 - ((left + right) / 2) * scale, y: rect.y + rect.h / 2 - ((top + bottom) / 2) * scale }, scale, tilt);
  }
}

// ---------------------------------------------------------------------------
// What lies where
// ---------------------------------------------------------------------------

/** thickness of a tile */
export const TILE_DEPTH = 0.66;
/** Half the side of the square between the ponds */
const CORE = 3;
/**
 * Half the side of the scoreboard, and where its centre is. Seen from behind the player, the tiles in the
 * nearest pond stand in front of a strip of the table beyond them. The scoreboard keeps out of it, with
 * room for the riichi stick of the player.
 */
export const PANEL = 2.7;
export const PANEL_CENTRE: Vec = [0, 0.3, 0];
/** How far the ponds, the hands of the others and the outer side of their melds are from the centre */
const POND = CORE + 0.42;
const RACK = 8.75;
const MELD_LINE = RACK + 0.72;
/** Half the side of the table */
export const EDGE = 10.1;
const STEP = 1.03;
const ROW = TILE_HEIGHT + 0.04;

/** Points that have to be on the screen */
const EXTENT: Vec[] = [
  [-RACK, RACK, TILE_HEIGHT],
  [RACK, RACK, TILE_HEIGHT],
  [-RACK - 0.6, 0, TILE_HEIGHT],
  [RACK + 0.6, 0, TILE_HEIGHT],
  [-RACK - 0.6, -7, TILE_HEIGHT],
  [RACK + 0.6, -7, TILE_HEIGHT],
  [-CORE, -POND - ROW * 3, 0],
  [CORE, -POND - ROW * 3, 0],
];

/** A tile on the table: where the centre of its body is, for the player it is `turn` places away from. */
export interface Piece {
  /** position in the deck, which stays the same while a tile moves around the table */
  id: number;
  /** undefined when only the back can be seen */
  tile?: TileId;
  at: Vec;
  turn: number;
  pose: 'flat' | 'sideways' | 'standing';
  faceDown?: boolean;
  /** the last discard, which can be called */
  fresh?: boolean;
}

/** The directions of a tile's face: to the right and up as printed on it, and out of it */
export function directions(p: Piece): { right: Vec; up: Vec; out: Vec } {
  const [right, up, out]: Vec[] =
    p.pose === 'standing'
      ? [[1, 0, 0], [0, 0, 1], [0, -1, 0]]
      : p.pose === 'sideways'
        ? [[0, 1, 0], [-1, 0, 0], [0, 0, 1]]
        : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const side = p.faceDown ? -1 : 1;
  return { right: times(turned(right, p.turn), side), up: turned(up, p.turn), out: times(turned(out, p.turn), side) };
}

export interface Discard {
  id: number;
  tile: TileId;
  riichi: boolean;
  called: boolean;
}

/** Rows of six. The tile after a called riichi declaration lies sideways in its place. */
export function pondPieces(turn: number, discards: readonly Discard[], fresh?: number): Piece[] {
  const out: Piece[] = [];
  let x = -CORE;
  let sideways = false;
  for (const d of discards) {
    sideways ||= d.riichi;
    if (d.called) continue;
    const n = out.length;
    const row = Math.min(Math.floor(n / 6), 2);
    if (n % 6 === 0 && n < 18) x = -CORE;
    const w = sideways ? TILE_HEIGHT : 1;
    const h = sideways ? 1 : TILE_HEIGHT;
    // rows are aligned at the edge that faces the player
    const y = -POND - row * ROW - TILE_HEIGHT + h / 2;
    out.push({ id: d.id, tile: d.tile, at: turned([x + w / 2, y, TILE_DEPTH / 2], turn), turn, pose: sideways ? 'sideways' : 'flat', fresh: d.id === fresh });
    x += w + STEP - 1;
    sideways = false;
  }
  return out;
}

/**
 * Where the melds of a player end, which lie to the right of their hand. For the player on the left that
 * corner is behind the hand at the bottom of the screen, so their melds end just before it. Their own hand
 * then needs the next corner, so the melds of the player across leave it free.
 */
const meldsEnd = (turn: number) => (turn === 3 ? 7.7 : turn === 2 ? 8.2 : EDGE - 0.35);

/**
 * Where the hand of a player begins. It moves away from the melds if they need the room, and always leaves
 * some for a drawn tile, so that it does not move again with every turn.
 */
function handStart(turn: number, melds: readonly LaidMeld[]): number {
  const end = melds.reduce((x, m) => x - meldWidth(m) - 4 * (STEP - 1) - 0.18, meldsEnd(turn));
  return Math.min(1.5 - RACK, end - 0.4 - (14 - melds.length * 3) * STEP);
}

/** The hand of another player: standing, or laid open at the end. */
export function handPieces(turn: number, tiles: readonly { id: number; tile?: TileId }[], drawn: boolean, melds: readonly LaidMeld[]): Piece[] {
  const open = tiles.length > 0 && tiles.every((t) => t.tile !== undefined);
  let x = handStart(turn, melds);
  return tiles.map(({ id, tile }, n) => {
    if (drawn && n === tiles.length - 1) x += 0.4;
    const at: Vec = [x + 0.5, -RACK, (open ? TILE_DEPTH : TILE_HEIGHT) / 2];
    x += STEP;
    return { id, tile: open ? tile : undefined, at: turned(at, turn), turn, pose: open ? 'flat' : 'standing' };
  });
}

/** The melds of another player, one list for each. */
export function meldPieces(turn: number, seat: number, melds: readonly LaidMeld[]): Piece[][] {
  let x = meldsEnd(turn);
  return melds.map((meld) => {
    const out: Piece[] = [];
    for (const t of layMeld(meld, seat).reverse()) {
      const w = t.sideways ? TILE_HEIGHT : 1;
      const h = t.sideways ? 1 : TILE_HEIGHT;
      const at: Vec = [x - w / 2, h / 2 - MELD_LINE, TILE_DEPTH / 2];
      const pose = t.sideways ? 'sideways' : 'flat';
      out.push({ id: t.tile, tile: t.back ? undefined : t.tile, at: turned(at, turn), turn, pose, faceDown: t.back });
      if (t.above !== undefined) out.push({ id: t.above, tile: t.above, at: turned(add(at, [0, 1, 0]), turn), turn, pose });
      x -= w + STEP - 1;
    }
    x -= 0.18;
    return out;
  });
}

/** Where a riichi stick lies: between the scoreboard and the pond of its player */
export const stickPlace = (turn: number): Vec => add(PANEL_CENTRE, turned([0, -PANEL - 0.18, 0.05], turn));

// ---------------------------------------------------------------------------
// The screen
// ---------------------------------------------------------------------------

/** Melds next to the player's hand are a little smaller than it. */
export const MELD_SCALE = 0.8;
export const MELD_GAP = 0.22;
export const DRAWN_GAP = 0.35;
/** What can be seen of the top of a tile that stands in the player's hand */
export const THICKNESS = 0.17;

export interface TableLayout {
  /** what stays free on the left and right */
  side: number;
  /** width of a tile in the player's hand, and the lines between which it stands */
  tile: number;
  handTop: number;
  handBottom: number;
  camera: Camera;
  /** centres of the portraits */
  plates: Point[];
  /** where the play aids begin, next to the player's portrait */
  aids: number;
}

const ownMeldUnits = (melds: readonly LaidMeld[]) => melds.reduce((sum, m) => sum + MELD_GAP + meldWidth(m) * MELD_SCALE, 0);

/** Where things go for any size of the window; `melds` of the players from the bottom counterclockwise. */
export function tableLayout(m: Metrics, melds: readonly (readonly LaidMeld[])[]): TableLayout {
  const { w, h, inset } = m;
  const side = Math.max(m(m.portrait ? 6 : 14), inset.left, inset.right);
  // clear of the strip where the swipe to the home screen starts, as tiles are swiped up too
  const handBottom = h - (inset.bottom > 0 ? inset.bottom + m(6) : m(m.portrait ? 14 : 7));
  const width = w - side * 2;
  const highest = h * (m.portrait || !m.roomy ? 0.125 : 0.1);
  const tile = Math.min(width / (14.6 + ownMeldUnits(melds[0]) - melds[0].length * 3), highest);
  // the table does not jump when a call changes the hand
  const usual = Math.min(width / 14.6, highest);
  const height = usual * (TILE_HEIGHT + THICKNESS);
  const handTop = handBottom - tile * (TILE_HEIGHT + THICKNESS);
  const portrait = side + m(30);

  if (m.portrait) {
    // the others above the table, the buttons between it and the hand
    const top = inset.top + m(118);
    const camera = Camera.fitting(EXTENT, { x: side, y: top, w: width, h: handBottom - height - m(96) - top }, 18);
    const y = Math.max(inset.top + m(96), camera.project([0, EDGE, 0]).y - m(38));
    return {
      side,
      tile,
      handTop,
      handBottom,
      camera,
      plates: [{ x: portrait, y: handTop - m(42) }, { x: w - portrait, y }, { x: w / 2, y }, { x: portrait, y }],
      aids: portrait + m(36),
    };
  }

  const top = m(m.roomy ? 58 : 8) + inset.top;
  const rect: Rect = { x: side, y: top, w: width, h: handBottom - height - m(6) - top };
  const camera = Camera.fitting(EXTENT, rect, Math.min(Math.max(36 + (rect.w / rect.h - 1.5) * 15, 34), 50));
  let me = portrait;
  let aids = me + m(36);
  if (melds[3].length > 0) {
    // The melds of the player on the left reach down to the hand: the play aids go to the inner side of
    // them, and so does the portrait if there is no room on the outer side.
    const deep = melds[3].some((x) => x.addedTile !== undefined) ? 2 : TILE_HEIGHT;
    const outer = camera.project([-MELD_LINE, -6.5, 0]).x;
    const inner = camera.project([deep - MELD_LINE, -5.5, TILE_DEPTH]).x + m(8);
    if (me + m(23) > outer) {
      me = inner + m(23);
      aids = me + m(36);
    } else {
      aids = inner;
    }
  }
  const r = m(30);
  const right = camera.project([RACK + 0.8, 2, 1]);
  const across = camera.project([RACK - 1, RACK, 1]);
  const corner = camera.project([EDGE, EDGE - 1, 1]);
  const left = camera.project([-RACK - 0.8, 2, 1]);
  return {
    side,
    tile,
    handTop,
    handBottom,
    camera,
    plates: [
      { x: me, y: handTop - r - m(12) },
      { x: Math.min(Math.max(right.x + m(46), w - side - m(120)), w - side - r), y: right.y },
      // the melds of the player on the right reach into the far corner
      { x: melds[1].length > 0 ? corner.x + m(34) : across.x + m(56), y: Math.max(across.y + m(8), r + m(8)) },
      { x: Math.max(Math.min(left.x - m(46), side + m(120)), side + r), y: left.y + m(m.roomy ? 0 : 14) },
    ],
    aids,
  };
}

/** Where the tiles of the player's own hand begin: centred, but a drawn tile does not push the others around. */
export function ownHandStart(m: Metrics, tile: number, melds: readonly LaidMeld[]): number {
  return (m.w - (14 - melds.length * 3 + DRAWN_GAP + ownMeldUnits(melds)) * tile) / 2;
}
