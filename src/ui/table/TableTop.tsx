/**
 * Everything that lies on the table except the player's own hand: the mat, the scoreboard, ponds, melds,
 * and the hands of the others. Every visible side of a tile is a flat element with its own perspective
 * transform; what is nearer covers what is further away.
 */
import { CSSProperties, memo, useEffect, useRef, useState } from 'react';
import { artUrl } from '../kit/art';
import { TILE_HEIGHT } from '../tiles/FlatTile';
import { TileFace, tileLabel, useTileStyle } from '../tiles/TileFace';
import { CenterPanel, CenterPanelProps } from './CenterPanel';
import { Camera, EDGE, PANEL, PANEL_CENTRE, Piece, TILE_DEPTH, Vec, add, directions, stickPlace, times, turned } from './geometry';

const flat = { position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', pointerEvents: 'none' } as const;

export interface PlayerPieces {
  pond: Piece[];
  hand: Piece[];
  melds: { type: string; pieces: Piece[] }[];
  riichi: boolean;
}

/** `players` from the bottom counterclockwise */
export function TableTop({ camera, players, scores }: { camera: Camera; players: PlayerPieces[]; scores: CenterPanelProps }) {
  const s = camera.scale;
  // tiles only fly in once the table has been seen
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);
  const mat = 2 * EDGE * s;
  const panel = 2 * PANEL * s;
  const tile = (p: Piece, from?: number) => <Tile key={p.id} piece={p} camera={camera} from={settled.current ? from : undefined} />;
  return (
    <>
      <img
        src={artUrl('table_mat.webp')}
        alt=""
        draggable={false}
        style={{ ...flat, width: mat, height: mat, maxWidth: 'none', transform: camera.transform([-EDGE, EDGE, 0], [1 / s, 0, 0], [0, -1 / s, 0]) }}
      />
      <div style={{ ...flat, width: panel, height: panel, transform: camera.transform(add(PANEL_CENTRE, [-PANEL, PANEL, 0]), [1 / s, 0, 0], [0, -1 / s, 0]) }}>
        <CenterPanel {...scores} side={panel} />
      </div>
      <div aria-hidden>
        {players.map((p, turn) =>
          [p.pond, p.hand, ...p.melds.map((x) => x.pieces)].map((group, i) => group.map((x) => <Shadow key={`${turn}.${i}.${x.id}`} piece={x} camera={camera} />)),
        )}
      </div>
      {players.map((p, turn) => (
        <div key={turn}>
          {p.riichi && <Stick turn={turn} camera={camera} />}
          <div data-testid={`pond-${turn}`}>{p.pond.map((x) => tile(x, turn))}</div>
          {turn > 0 && <div data-testid={`hand-${turn}`}>{p.hand.map((x) => tile(x))}</div>}
          {turn > 0 && (
            <div data-testid={`melds-${turn}`}>
              {p.melds.map((x, i) => (
                <div key={i} data-meld={x.type}>
                  {x.pieces.map((y) => tile(y))}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

/** What is further away gets a lower place. */
const layer = (camera: Camera, at: Vec) => Math.round((60 - camera.distanceTo(at)) * 100);

function Stick({ turn, camera }: { turn: number; camera: Camera }) {
  const s = camera.scale;
  const [w, h] = [4.4, 0.3];
  const at = stickPlace(turn);
  const right = turned([1, 0, 0], turn);
  const up = turned([0, 1, 0], turn);
  return (
    <img
      src={artUrl('table_stick.png')}
      alt=""
      data-testid={`stick-${turn}`}
      style={{
        ...flat,
        zIndex: layer(camera, at),
        width: w * s,
        height: h * s,
        maxWidth: 'none',
        transform: camera.transform(add(add(at, times(right, -w / 2)), times(up, h / 2)), times(right, 1 / s), times(up, -1 / s)),
      }}
    />
  );
}

interface TileProps {
  piece: Piece;
  camera: Camera;
  /** the player it comes from, as a new discard */
  from?: number;
}

const same = (a: Piece, b: Piece) =>
  a.id === b.id &&
  a.tile === b.tile &&
  a.turn === b.turn &&
  a.pose === b.pose &&
  a.faceDown === b.faceDown &&
  a.fresh === b.fresh &&
  a.at.every((v, i) => v === b.at[i]);
const unchanged = (a: TileProps, b: TileProps) => a.camera === b.camera && same(a.piece, b.piece);

/** A soft shadow on the mat, a little larger than what the tile covers */
const Shadow = memo(function Shadow({ piece, camera }: TileProps) {
  const s = camera.scale;
  const { right, up, out } = directions(piece);
  const lies = piece.pose !== 'standing';
  const along = lies ? up : times(out, -1);
  const long = lies ? TILE_HEIGHT : TILE_DEPTH;
  const ground: Vec = [piece.at[0] + 0.06, piece.at[1] - 0.1, 0];
  // the picture has a margin of 16 points around a body of 60 x 80
  return (
    <img
      src={artUrl('tile_shadow.png')}
      alt=""
      style={{
        ...flat,
        width: (92 / 60) * s,
        height: (112 / 80) * long * s,
        maxWidth: 'none',
        transform: camera.transform(add(add(ground, times(right, -46 / 60)), times(along, (56 / 80) * long)), times(right, 1 / s), times(along, -1 / s)),
      }}
    />
  );
}, unchanged);

const Tile = memo(function Tile({ piece, camera, from }: TileProps) {
  const style = useTileStyle();
  const [origin] = useState(from);
  const s = camera.scale;
  const { at, tile } = piece;
  const { right: r, up: u, out: n } = directions(piece);
  const [w, h, d] = [1, TILE_HEIGHT, TILE_DEPTH];
  const front = camera.sees(n, add(at, times(n, d / 2)));
  const shown = front && tile !== undefined;

  // normal, half the size that way, corner as printed, direction to the right along it, and its length
  const sides: [Vec, number, Vec, Vec, number][] = [
    [times(u, -1), h / 2, add(times(r, -w / 2), times(u, -h / 2)), r, w],
    [u, h / 2, add(times(r, w / 2), times(u, h / 2)), times(r, -1), w],
    [r, w / 2, add(times(r, w / 2), times(u, -h / 2)), u, h],
    [times(r, -1), w / 2, add(times(r, -w / 2), times(u, h / 2)), times(u, -1), h],
  ];
  const across = front ? r : times(r, -1);
  const face = add(add(add(at, times(across, -w / 2)), times(u, h / 2)), times(n, (front ? d : -d) / 2));

  let fly: CSSProperties = {};
  if (origin !== undefined) {
    const start = camera.project(turned([0, -8.75, 0], origin));
    const end = camera.project(at);
    fly = { animation: 'tile-fly .2s ease-out', ['--fly' as string]: `translate(${start.x - end.x}px, ${start.y - end.y}px)` };
  }
  return (
    <div data-tile={shown ? tileLabel(tile) : undefined} data-fresh={piece.fresh || undefined} style={{ ...flat, zIndex: layer(camera, at), ...fly }}>
      {sides.map(([normal, half, corner, right, length], i) => {
        if (!camera.sees(normal, add(at, times(normal, half)))) return null;
        // sides that face left or right are a little darker, tops of standing tiles brighter
        const shade = normal[2] > 0.5 ? 0 : Math.abs(normal[0]) > 0.5 ? 0.2 : 0.07;
        return (
          <div
            key={i}
            style={{
              ...flat,
              width: length * s,
              height: d * s,
              background: `linear-gradient(rgba(25,25,25,${shade}), rgba(25,25,25,${shade})), url(${artUrl(`tile_edge_${style === 'black' ? 'black' : 'ivory'}.png`)}) 0 0 / 100% 100%`,
              transform: camera.transform(add(add(at, corner), times(n, d / 2)), times(right, 1 / s), times(n, -1 / s)),
            }}
          />
        );
      })}
      <div
        style={{
          ...flat,
          width: w * s,
          height: h * s,
          borderRadius: s * 0.05,
          // fills the notches that the round corners leave towards the sides
          background: !shown ? '#d6386e' : style === 'black' ? '#333' : '#ede3d1',
          transform: camera.transform(face, times(across, 1 / s), times(u, -1 / s)),
        }}
      >
        <TileFace tile={tile} back={!shown} />
        {piece.fresh && <div style={{ position: 'absolute', inset: 0, borderRadius: s * 0.12, border: `${s * 0.1}px solid #ff6b9e` }} />}
      </div>
    </div>
  );
}, unchanged);
