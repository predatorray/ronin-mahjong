import { describe, expect, it } from 'vitest';
import { metricsFor } from '../kit/metrics';
import type { LaidMeld } from '../tiles/FlatTile';
import { Camera, PANEL, PANEL_CENTRE, TILE_DEPTH, Vec, directions, handPieces, meldPieces, ownHandStart, pondPieces, tableLayout, turned } from './geometry';

/** Where a point of an element ends up with this CSS transform (origin 0 0) */
function apply(css: string, x: number, y: number) {
  const m = css.slice('matrix3d('.length, -1).split(',').map(Number);
  const w = m[3] * x + m[7] * y + m[15];
  return { x: (m[0] * x + m[4] * y + m[12]) / w, y: (m[1] * x + m[5] * y + m[13]) / w };
}

const pon = (from: number, tile: number): LaidMeld => ({ type: 'pon', tiles: [tile, tile + 1, tile + 2], calledTile: tile, from: from as 0 });
const discard = (id: number, more = {}) => ({ id, tile: id, riichi: false, called: false, ...more });

describe('camera', () => {
  const camera = new Camera({ x: 400, y: 200 }, 20, 40);

  it('keeps the centre in place and makes far things smaller', () => {
    expect(camera.project([0, 0, 0])).toEqual({ x: 400, y: 200 });
    const near = camera.project([5, -8, 0]).x - camera.project([4, -8, 0]).x;
    const far = camera.project([5, 8, 0]).x - camera.project([4, 8, 0]).x;
    expect(near).toBeGreaterThan(20);
    expect(far).toBeLessThan(20);
    expect(camera.project([0, 5, 0]).y).toBeLessThan(200);
    expect(camera.project([0, 0, 1]).y).toBeLessThan(200);
  });

  it('gives transforms that agree with the projection', () => {
    const origin: Vec = [-3, 5, 0.5];
    const css = camera.transform(origin, [0.1, 0, 0], [0, -0.1, 0]);
    for (const [x, y] of [[0, 0], [30, 0], [0, 40], [30, 40]]) {
      const p = camera.project([origin[0] + x / 10, origin[1] - y / 10, origin[2]]);
      const q = apply(css, x, y);
      expect(q.x).toBeCloseTo(p.x, 3);
      expect(q.y).toBeCloseTo(p.y, 3);
    }
  });

  it('sees tops, and the backs of the tiles of the player across', () => {
    expect(camera.sees([0, 0, 1], [0, 0, 1])).toBe(true);
    const [across] = handPieces(2, [{ id: 1 }], false, []);
    expect(camera.sees(directions(across).out, across.at)).toBe(false);
  });

  it('fits points into a rectangle', () => {
    const points: Vec[] = [[-9, 9, 1], [9, 9, 1], [-9, -9, 0], [9, -9, 0]];
    const fit = Camera.fitting(points, { x: 50, y: 20, w: 600, h: 300 }, 45);
    for (const p of points.map((v) => fit.project(v))) {
      expect(p.x).toBeGreaterThanOrEqual(50 - 0.01);
      expect(p.x).toBeLessThanOrEqual(650.01);
      expect(p.y).toBeGreaterThanOrEqual(20 - 0.01);
      expect(p.y).toBeLessThanOrEqual(320.01);
    }
  });
});

describe('pieces', () => {
  it('turns the table for every seat', () => {
    expect(turned([1, -2, 3], 0)).toEqual([1, -2, 3]);
    expect(turned([1, -2, 3], 1)).toEqual([2, 1, 3]);
    expect(turned([1, -2, 3], 2)).toEqual([-1, 2, 3]);
    expect(turned([1, -2, 3], 3)).toEqual([-2, -1, 3]);
  });

  it('lays discards in rows of six, the last row being longer', () => {
    const pond = pondPieces(0, Array.from({ length: 20 }, (_, i) => discard(i)));
    const rows = new Map<number, number>();
    for (const p of pond) rows.set(p.at[1], (rows.get(p.at[1]) ?? 0) + 1);
    expect([...rows.values()]).toEqual([6, 6, 8]);
  });

  it('turns the riichi tile, or the next one when it was called', () => {
    const poses = (called: boolean) => pondPieces(0, [discard(0), discard(1, { riichi: true, called }), discard(2)], 2).map((p) => [p.id, p.pose, !!p.fresh]);
    expect(poses(false)).toEqual([[0, 'flat', false], [1, 'sideways', false], [2, 'flat', true]]);
    expect(poses(true)).toEqual([[0, 'flat', false], [2, 'sideways', true]]);
  });

  it('keeps ponds off the scoreboard and hands off melds', () => {
    for (const p of pondPieces(1, Array.from({ length: 6 }, (_, i) => discard(i)))) expect(p.at[0] - 2 / 3).toBeGreaterThan(PANEL_CENTRE[0] + PANEL);
    const melds = [pon(3, 0), pon(2, 4), pon(1, 8)];
    for (const turn of [1, 2, 3]) {
      const hand = handPieces(turn, Array.from({ length: 5 }, (_, i) => ({ id: 100 + i })), true, melds);
      const laid = meldPieces(turn, turn, melds).flat();
      expect(laid).toHaveLength(9);
      // along the edge of that player
      const along = (at: Vec) => turned(at, (4 - turn) % 4)[0];
      expect(Math.max(...hand.map((p) => along(p.at) + 0.5))).toBeLessThan(Math.min(...laid.map((p) => along(p.at) - (p.pose === 'sideways' ? 2 / 3 : 0.5))));
    }
  });

  it('shows a hand only when all of it is known', () => {
    const [hidden] = handPieces(1, [{ id: 1, tile: 5 }, { id: 2 }], false, []);
    expect([hidden.pose, hidden.tile]).toEqual(['standing', undefined]);
    const open = handPieces(1, [{ id: 1, tile: 5 }, { id: 2, tile: 6 }], false, []);
    expect(open.map((p) => [p.pose, p.tile, p.at[2]])).toEqual([['flat', 5, TILE_DEPTH / 2], ['flat', 6, TILE_DEPTH / 2]]);
  });
});

describe('layout', () => {
  const screens = { phone: [390, 844], small: [320, 568], landscape: [844, 390], low: [667, 320], tablet: [1024, 768], desktop: [1440, 900], wide: [2560, 1080] };
  const melds = [pon(3, 0), pon(2, 4), pon(1, 8), pon(1, 12)];

  for (const [name, [w, h]] of Object.entries(screens)) {
    it(`${name}: everything is on the screen, and the table above the hand`, () => {
      const m = metricsFor(w, h);
      for (const n of [0, 1, 4]) {
        const own = melds.slice(0, n);
        const l = tableLayout(m, [own, melds.slice(0, 2), [], own]);
        const start = ownHandStart(m, l.tile, own);
        expect(start).toBeGreaterThanOrEqual(0);
        expect(l.tile).toBeGreaterThan(w / 24);
        expect(l.handBottom).toBeLessThanOrEqual(h);
        // the nearest row of the pond
        expect(l.camera.project([0, -7.5, 0]).y).toBeLessThan(l.handTop + 1);
        for (const p of l.plates) {
          expect(p.x).toBeGreaterThan(m(20));
          expect(p.x).toBeLessThan(w - m(20));
          expect(p.y).toBeGreaterThan(m(20));
          expect(p.y).toBeLessThan(l.handTop);
        }
      }
    });
  }

  it('does not move the table when the hand gets melds', () => {
    const m = metricsFor(844, 390);
    const before = tableLayout(m, [[], [], [], []]);
    const after = tableLayout(m, [melds, [], [], []]);
    expect(after.camera.centre).toEqual(before.camera.centre);
    expect(after.camera.scale).toBe(before.camera.scale);
  });
});
