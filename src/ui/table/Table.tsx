/**
 * The game table: a sakura cloth seen in perspective (ponds, opponents' hands, the centre panel),
 * the player's own hand flat and large along the bottom, player plates, an info box with the dora
 * indicators and stick counters, and icon buttons.
 */
import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { Box, Chip, IconButton, Tooltip, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import ListAltIcon from '@mui/icons-material/ListAlt';
import SettingsIcon from '@mui/icons-material/Settings';
import { GameSession } from '../../session/session';
import { Settings } from '../../session/settings';
import { HandState, MatchState, MeldState, SEATS, Seat } from '../../game/types';
import { knownDoraIndicators, liveRemaining } from '../../game/helpers';
import { TileId, compareTiles } from '../../engine/tiles';
import { useSession } from '../hooks';
import { ModelDownload } from '../ModelDownload';
import { Avatar } from '../avatars/Avatar';
import { Expression } from '../avatars/characters';
import { preloadVoices, speak } from '../voice';
import { CallCutIn } from './CallCutIn';
import { BonusProvider, NoBonus } from '../tiles/bonus';
import { InPlane, Tile } from './Tile';
import { useT } from '../i18n';
import { ActionBar } from './ActionBar';
import { ResultDialog } from './ResultDialog';
import { FinalDialog } from './FinalDialog';

const WIND_KANJI = ['東', '南', '西', '北'];
/** rotation of each relative seat's frame on the table (0 = me at the bottom) */
const ROT = [0, -90, 180, 90];
/** lets tiles inside the table plane live in its 3D space */
const P3D = { transformStyle: 'preserve-3d' } as const;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

interface Layout {
  W: number;
  H: number;
  /** own hand tile width */
  hw: number;
  /** height reserved for the own hand at the bottom */
  handH: number;
  /** side of the (square, untransformed) table plane */
  P: number;
  /** tilt of the plane in degrees */
  tilt: number;
  /** centre panel size (plane units) */
  C: number;
  portrait: boolean;
}

function computeLayout(W: number, H: number): Layout {
  const portrait = W < H * 0.9;
  const hw = Math.max(22, Math.min(66, W / 17.5, H * 0.085));
  const handH = (hw * 4) / 3 + hw * 0.3 + 18;
  const tilt = portrait ? 18 : 33;
  const rad = (tilt * Math.PI) / 180;
  // projected height of the plane (perspective distance = 2.4 P)
  const shrink = Math.cos(rad) * (2.4 / (2.4 + Math.sin(rad)));
  const room = H - handH - (portrait ? 120 : 26);
  const P = Math.max(260, Math.min(W * (portrait ? 0.98 : 0.62), room / shrink));
  return { W, H, hw, handH, P, tilt, C: P * 0.3, portrait };
}

function useLayout(): Layout {
  const calc = () => computeLayout(window.innerWidth, window.innerHeight);
  const [l, set] = useState(calc);
  useEffect(() => {
    const on = () => set(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return l;
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

function sakuraPattern(color: string, opacity: number, size = 140): string {
  const flower = (x: number, y: number, r: number, rot: number) =>
    `<g transform='translate(${x} ${y}) rotate(${rot})'>` +
    [0, 72, 144, 216, 288]
      .map((a) => `<ellipse cx='0' cy='${-r}' rx='${r * 0.55}' ry='${r}' transform='rotate(${a})'/>`)
      .join('') +
    `<circle r='${r * 0.28}' fill-opacity='.6'/></g>`;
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

const ROOM_BG = [
  // dark wooden table edges on the far left and right
  'linear-gradient(90deg, #22130b 0%, #4a2b19 2.5%, #6b3f24 4%, rgba(0,0,0,0) 6%, rgba(0,0,0,0) 94%, #6b3f24 96%, #4a2b19 97.5%, #22130b 100%)',
  sakuraPattern('#ffffff', 0.3),
  'radial-gradient(circle at 50% 40%, #f7d4dc 0%, #eeb7c4 60%, #e4a2b3 100%)',
].join(', ');

const PLANE_BG = [
  sakuraPattern('#d9758f', 0.16, 110),
  'radial-gradient(circle at 50% 50%, #fbe6eb 0%, #f6d0da 70%, #f0c0cd 100%)',
].join(', ');

const darkButton = {
  width: 44,
  height: 44,
  color: '#f3e3c3',
  background: 'linear-gradient(#3b3440, #211d26)',
  border: '2px solid #8c7350',
  clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0% 50%)',
  borderRadius: 0,
  '&:hover': { background: 'linear-gradient(#4b4350, #2a252f)' },
} as const;

// ---------------------------------------------------------------------------
// Table
// ---------------------------------------------------------------------------

export function Table({
  session,
  settings,
  onLeave,
  onOpenSettings,
}: {
  session: GameSession;
  settings: Settings;
  onLeave: () => void;
  onOpenSettings?: () => void;
}) {
  useSession(session);
  const { t } = useT();
  const L = useLayout();
  const st = session.state;
  const h = st.hand;
  const me = session.viewSeat();
  const human = session.humans.get(me);
  const prompt = human?.prompt ?? null;
  const [riichiMode, setRiichiMode] = useState(false);
  const [showLog, setShowLog] = useState(false);
  useEffect(() => {
    if (!prompt || prompt.kind !== 'turn') setRiichiMode(false);
  }, [prompt]);
  const avatars = st.seats.map((x) => x?.avatar ?? '').join(',');
  useEffect(() => preloadVoices(avatars.split(',').filter(Boolean)), [avatars]);

  if (!h) return null;
  const order: Seat[] = [0, 1, 2, 3].map((r) => ((me + r) % 4) as Seat);
  const { W, H, P, handH, tilt, C } = L;
  const planeLeft = (W - P) / 2;
  const planeTop = H - handH - 8 - P;

  return (
    <BonusProvider indicators={knownDoraIndicators(h)} redFives={st.rules.redFives}>
      <Box sx={{ position: 'fixed', inset: 0, overflow: 'hidden', background: ROOM_BG, userSelect: 'none' }}>
        <Box
          data-testid="table"
          data-step={h.step}
          data-hand={h.seq}
          // the eye is level with the near edge of the cloth, which is what computeLayout assumes
          sx={{ position: 'absolute', inset: 0, perspective: `${P * 2.4}px`, perspectiveOrigin: `50% ${planeTop + P}px` }}
        >
          {/* the cloth, seen in perspective */}
          <Box
            sx={{
              position: 'absolute',
              left: planeLeft,
              top: planeTop,
              width: P,
              height: P,
              transform: `rotateX(${tilt}deg)`,
              transformOrigin: '50% 100%',
              ...P3D,
              background: PLANE_BG,
              borderRadius: `${P * 0.03}px`,
              boxShadow: `inset 0 0 0 ${P * 0.012}px #e7a6b7, inset 0 0 0 ${P * 0.018}px #b98a4e, inset 0 0 0 ${P * 0.024}px #6f4b8b, 0 ${P * 0.02}px ${P * 0.05}px rgba(80,20,40,.35)`,
            }}
          >
            <InPlane.Provider value>
              {order.map((seat, r) => (
                <Box key={seat} sx={{ position: 'absolute', inset: 0, transform: `rotate(${ROT[r]}deg)`, pointerEvents: 'none', ...P3D }}>
                  <PlaneArea session={session} seat={seat} rel={r} P={P} C={C} labels={settings.showTileLabels} />
                </Box>
              ))}
            </InPlane.Provider>
            <CenterPanel st={st} h={h} order={order} me={me} C={C} P={P} />
          </Box>
        </Box>

        <OwnHand session={session} seat={me} L={L} riichiMode={riichiMode} onRiichiDone={() => setRiichiMode(false)} labels={settings.showTileLabels} />
        {order.map((seat, r) => (
          <PlayerPlate key={seat} session={session} seat={seat} rel={r} L={L} />
        ))}
        <InfoBox st={st} h={h} L={L} />
        {session.usesBuiltinModel() && (
          <Box
            sx={{
              position: 'absolute',
              // beside the player plates, clear of the cloth
              ...(L.portrait ? { top: 128, left: '50%', transform: 'translateX(-50%)', width: 190 } : { top: 62, right: 12, width: 210 }),
              zIndex: 5,
              '& > *': { p: 1.25, borderRadius: 1.5, background: 'rgba(25,20,30,.92)', border: '1px solid #8c7350', color: '#fff' },
            }}
          >
            <ModelDownload />
          </Box>
        )}
        <CallCutIn bubbles={session.bubbles} order={order} S={Math.min(W, H)} />

        <Box sx={{ position: 'absolute', top: 10, right: 12, display: 'flex', gap: 1, zIndex: 6 }}>
          <Tooltip title={t('table.log')}>
            <IconButton onClick={() => setShowLog((x) => !x)} aria-label="game log" sx={darkButton}>
              <ListAltIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {onOpenSettings && (
            <Tooltip title={t('common.settings')}>
              <IconButton onClick={onOpenSettings} aria-label="settings" sx={darkButton}>
                <SettingsIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t('table.leave')}>
            <IconButton onClick={onLeave} aria-label="leave game" sx={darkButton}>
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
        {showLog && (
          <Box
            data-testid="game-log"
            sx={{
              position: 'absolute',
              top: 62,
              right: 12,
              width: 280,
              maxHeight: H * 0.4,
              overflow: 'auto',
              bgcolor: 'rgba(25,20,30,.88)',
              border: '1px solid #8c7350',
              borderRadius: 1,
              p: 1,
              fontSize: 12,
              zIndex: 6,
            }}
          >
            {h.log.slice(-60).map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </Box>
        )}

        <ActionBar
          session={session}
          seat={me}
          prompt={prompt}
          riichiMode={riichiMode}
          setRiichiMode={setRiichiMode}
          S={Math.min(W, H * 1.3)}
          bottom={handH + 6}
        />
        {h.step === 'result' && h.result && <ResultDialog session={session} result={h.result} />}
        {st.phase === 'ended' && st.final && <FinalDialog session={session} onLeave={onLeave} />}
      </Box>
    </BonusProvider>
  );
}

// ---------------------------------------------------------------------------
// Hands, ponds and melds
// ---------------------------------------------------------------------------

function sortedHand(indices: number[], faceOf: (i: number) => TileId | undefined, drawn: number | null) {
  const main = indices.filter((i) => i !== drawn);
  main.sort((a, b) => {
    const fa = faceOf(a);
    const fb = faceOf(b);
    if (fa === undefined || fb === undefined) return a - b;
    return compareTiles(fa, fb);
  });
  return { main, drawn: drawn !== null && indices.includes(drawn) ? drawn : null };
}

/** Pond of every seat, plus the hand and melds of the other three seats, in plane coordinates. */
function PlaneArea({ session, seat, rel, P, C, labels }: { session: GameSession; seat: Seat; rel: number; P: number; C: number; labels: boolean }) {
  const st = session.state;
  const h = st.hand!;
  const pw = P * 0.048;
  const ow = P * 0.036;
  const revealAll = h.step === 'result' || st.phase === 'ended';
  const showDrawn = h.step === 'turn' && h.turn === seat;
  const { main, drawn } = sortedHand(h.hands[seat], (i) => h.faces[i], showDrawn ? h.drawn : null);
  const opp = (i: number) => {
    const tile = revealAll ? h.faces[i] : undefined;
    return <Tile key={i} tile={tile} back={tile === undefined} stand={tile === undefined} w={ow} />;
  };
  return (
    <>
      <Box
        data-testid={`pond-${rel}`}
        sx={{
          position: 'absolute',
          top: P / 2 + C / 2 + P * 0.012,
          left: '50%',
          transform: 'translateX(-50%)',
          width: pw * 6 + pw * 0.45,
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'flex-start',
          gap: `${pw * 0.06}px ${pw * 0.02}px`,
          ...P3D,
        }}
      >
        {h.discards[seat].map((d) => (
          <Tile key={d.index} tile={d.tile} w={pw} sideways={d.riichi} dim={d.calledBy !== undefined} label={labels && rel === 0} />
        ))}
      </Box>
      {rel !== 0 && (
        <Box
          data-testid={`hand-${rel}`}
          sx={{ position: 'absolute', bottom: P * 0.045, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'flex-end', gap: `${ow * 0.6}px`, ...P3D }}
        >
          <Box sx={{ display: 'flex', gap: '1px', alignItems: 'flex-end', ...P3D }}>
            {main.map(opp)}
            {drawn !== null && <Box sx={{ ml: `${ow * 0.4}px`, display: 'flex', ...P3D }}>{opp(drawn)}</Box>}
          </Box>
          <Box sx={{ display: 'flex', gap: `${ow * 0.25}px`, alignItems: 'flex-end', ...P3D }} data-testid={`melds-${rel}`}>
            {h.melds[seat].map((m, k) => (
              <MeldView key={k} m={m} seat={seat} w={ow} />
            ))}
          </Box>
        </Box>
      )}
    </>
  );
}

/** The local player's hand and melds, flat and large at the bottom of the screen. */
function OwnHand({
  session,
  seat,
  L,
  riichiMode,
  onRiichiDone,
  labels,
}: {
  session: GameSession;
  seat: Seat;
  L: Layout;
  riichiMode: boolean;
  onRiichiDone: () => void;
  labels: boolean;
}) {
  const st = session.state;
  const h = st.hand!;
  const isMe = session.mySeats().includes(seat);
  const faces = session.client.facesFor(seat);
  const prompt = isMe ? session.humans.get(seat)?.prompt : null;
  const turnPrompt = prompt?.kind === 'turn' ? prompt : null;
  const hw = L.hw;
  const mw = hw * 0.72;
  const showDrawn = h.step === 'turn' && h.turn === seat;
  const { main, drawn } = sortedHand(h.hands[seat], (i) => (isMe ? faces(i) : h.faces[i]), showDrawn ? h.drawn : null);
  const revealAll = h.step === 'result' || st.phase === 'ended';

  const tileProps = (i: number) => {
    const tile = isMe || revealAll ? (h.faces[i] ?? (isMe ? faces(i) : undefined)) : undefined;
    if (!isMe) return { tile, back: tile === undefined, w: hw };
    let onClick: (() => void) | undefined;
    let dim = false;
    let highlight: 'riichi' | undefined;
    if (turnPrompt) {
      const o = turnPrompt.options;
      if (riichiMode) {
        if (o.riichi.includes(i)) {
          highlight = 'riichi';
          onClick = () => {
            onRiichiDone();
            turnPrompt.resolve({ type: 'discard', index: i, riichi: true });
          };
        } else dim = true;
      } else if (o.discards.includes(i)) {
        onClick = () => turnPrompt.resolve({ type: 'discard', index: i });
      } else dim = true;
    }
    return { tile, back: tile === undefined, w: hw, onClick, dim, highlight, label: labels, testId: 'hand-tile', index: i };
  };

  return (
    <Box
      data-testid="my-hand"
      sx={{
        position: 'absolute',
        bottom: hw * 0.3 + 6,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        alignItems: 'flex-end',
        gap: `${hw * 0.45}px`,
        zIndex: 4,
      }}
    >
      <Box sx={{ display: 'flex', gap: '2px', alignItems: 'flex-end' }}>
        {main.map((i) => (
          <Tile key={i} {...tileProps(i)} />
        ))}
        {drawn !== null && (
          <Box sx={{ ml: `${hw * 0.35}px` }} data-drawn="true">
            <Tile {...tileProps(drawn)} />
          </Box>
        )}
      </Box>
      <Box sx={{ display: 'flex', gap: `${mw * 0.25}px`, alignItems: 'flex-end' }} data-testid="melds-0">
        {h.melds[seat].map((m, k) => (
          <MeldView key={k} m={m} seat={seat} w={mw} />
        ))}
      </Box>
    </Box>
  );
}

function MeldView({ m, seat, w }: { m: MeldState; seat: Seat; w: number }) {
  if (m.type === 'ankan') {
    return (
      <Box sx={{ display: 'flex', gap: '1px', ...P3D }} data-meld="ankan">
        <Tile w={w} back />
        <Tile w={w} tile={m.tiles[1]} />
        <Tile w={w} tile={m.tiles[2]} />
        <Tile w={w} back />
      </Box>
    );
  }
  const relFrom = m.from !== undefined ? (m.from - seat + 4) % 4 : 3;
  const called = m.calledTile!;
  const others = m.tiles.filter((t) => t !== called && t !== m.addedTile);
  const sidePos = relFrom === 3 ? 0 : relFrom === 2 ? 1 : others.length;
  const items: { tile: TileId; side: boolean }[] = others.map((t) => ({ tile: t, side: false }));
  items.splice(sidePos, 0, { tile: called, side: true });
  return (
    <Box sx={{ display: 'flex', gap: '1px', alignItems: 'flex-end', ...P3D }} data-meld={m.type}>
      {items.map((it, i) =>
        it.side && m.addedTile !== undefined ? (
          <Box key={i} sx={{ display: 'flex', flexDirection: 'column', gap: '1px', ...P3D }}>
            <Tile w={w} tile={m.addedTile} sideways />
            <Tile w={w} tile={it.tile} sideways />
          </Box>
        ) : (
          <Tile key={i} w={w} tile={it.tile} sideways={it.side} />
        ),
      )}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Centre panel
// ---------------------------------------------------------------------------

function CenterPanel({ st, h, order, me, C, P }: { st: MatchState; h: HandState; order: Seat[]; me: Seat; C: number; P: number }) {
  const { t } = useT();
  const wb = C * 0.17;
  return (
    <Box
      data-testid="center"
      sx={{
        position: 'absolute',
        left: P / 2 - C / 2,
        top: P / 2 - C / 2,
        width: C,
        height: C,
        borderRadius: `${C * 0.05}px`,
        background: 'linear-gradient(160deg, #35303b 0%, #1c1920 60%, #141217 100%)',
        border: `${Math.max(2, C * 0.012)}px solid #6b5a4a`,
        boxShadow: `0 ${C * 0.03}px ${C * 0.06}px rgba(40,10,25,.45), inset 0 0 ${C * 0.04}px rgba(0,0,0,.6)`,
        color: '#fff',
      }}
    >
      {/* one strip per seat along its edge: wind (dealer in red), score (turn in blue), riichi stick */}
      {order.map((seat, r) => {
        const wind = (seat - h.dealer + 4) % 4;
        const active = (h.step === 'turn' && h.turn === seat) || (h.step === 'calls' && h.window?.responses[seat] === null);
        return (
          <Box key={seat} sx={{ position: 'absolute', inset: 0, transform: `rotate(${ROT[r]}deg)` }}>
            <Box
              sx={{
                position: 'absolute',
                left: C * 0.03,
                bottom: C * 0.03,
                width: wb,
                height: wb,
                display: 'grid',
                placeItems: 'center',
                borderRadius: `${C * 0.02}px`,
                background: wind === 0 ? 'linear-gradient(#e2474f, #a81f2b)' : 'linear-gradient(#4a4450, #2b2730)',
                fontWeight: 900,
                fontSize: wb * 0.72,
                fontFamily: "'Noto Serif JP','Hiragino Mincho ProN','Yu Mincho',serif",
              }}
            >
              {WIND_KANJI[wind]}
            </Box>
            <Box
              data-testid={`score-${r}`}
              data-active={active || undefined}
              sx={{
                position: 'absolute',
                left: '50%',
                bottom: C * 0.03,
                transform: 'translateX(-50%)',
                width: C * 0.56,
                height: wb,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: `${C * 0.02}px`,
                background: active ? 'linear-gradient(#36a3ff, #1569d4)' : 'rgba(255,255,255,.04)',
                boxShadow: active ? `0 0 ${C * 0.04}px #36a3ff` : 'none',
              }}
            >
              <Typography
                component="span"
                sx={{
                  fontWeight: 800,
                  fontSize: wb * 0.62,
                  lineHeight: 1,
                  letterSpacing: 1,
                  fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
                  color: seat === me ? '#f6c650' : '#fff',
                }}
              >
                {st.scores[seat]}
              </Typography>
              {h.riichi[seat]?.accepted && <RiichiStick w={C * 0.4} />}
            </Box>
          </Box>
        );
      })}
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: `${C * 0.02}px` }}>
        <Typography data-testid="round-label" sx={{ fontWeight: 900, fontSize: C * 0.12, lineHeight: 1, letterSpacing: 2 }}>
          {t('table.round', { wind: t(`wind.${st.roundWind}` as 'wind.0'), n: st.kyoku })}
        </Typography>
        <Typography sx={{ fontSize: C * 0.07, opacity: 0.9 }}>
          {t('table.tilesLeft')} ×<span data-testid="tiles-left">{h.deck.length ? liveRemaining(h) : '–'}</span>
        </Typography>
        {(h.step === 'keygen' || h.step === 'shuffle' || h.step === 'lock') && (
          <Typography sx={{ fontSize: C * 0.05, color: '#f6c650', textAlign: 'center', px: 1 }} data-testid="shuffling">
            {t('table.shuffling', { step: h.step, n: h.step === 'keygen' ? 0 : h.protoNext })}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function RiichiStick({ w }: { w: number }) {
  return (
    <Box component="span" sx={{ display: 'block', position: 'relative', width: w, height: Math.max(3, w * 0.07), mt: '2px', bgcolor: '#fff', borderRadius: 4 }}>
      <Box component="span" sx={{ position: 'absolute', left: '50%', top: '50%', width: w * 0.09, height: w * 0.09, transform: 'translate(-50%,-50%)', bgcolor: '#d8242f', borderRadius: '50%' }} />
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Info box (round, dora, sticks)
// ---------------------------------------------------------------------------

function StickIcon({ kind }: { kind: 'riichi' | 'honba' }) {
  const dots = kind === 'riichi' ? [50] : [32, 44, 56, 68];
  return (
    <Box component="span" sx={{ position: 'relative', display: 'inline-block', width: 52, height: 9, bgcolor: '#fdfbf6', borderRadius: 6, boxShadow: 'inset 0 -1px 0 rgba(0,0,0,.2)' }}>
      {dots.map((x) => (
        <Box
          key={x}
          component="span"
          sx={{ position: 'absolute', left: `${x}%`, top: '50%', width: kind === 'riichi' ? 7 : 4, height: kind === 'riichi' ? 7 : 4, transform: 'translate(-50%,-50%)', bgcolor: kind === 'riichi' ? '#d8242f' : '#222', borderRadius: '50%' }}
        />
      ))}
    </Box>
  );
}

function InfoBox({ st, h, L }: { st: MatchState; h: HandState; L: Layout }) {
  const { t } = useT();
  const dw = L.portrait ? Math.max(18, Math.min(26, L.W * 0.06)) : Math.max(18, Math.min(34, L.H * 0.04));
  const indicators = Array.from({ length: 5 }, (_, k) => (k < h.doraFlipped ? h.faces[126 + k] : undefined));
  return (
    <Box
      sx={{
        position: 'absolute',
        top: 10,
        left: 12,
        zIndex: 5,
        p: 1,
        pt: 0.5,
        borderRadius: 1.5,
        background: 'linear-gradient(#2c2731, #1b181f)',
        border: '2px solid #a5855a',
        boxShadow: '0 4px 14px rgba(0,0,0,.35)',
        color: '#fff',
      }}
    >
      <Typography sx={{ fontWeight: 800, fontSize: Math.max(13, dw * 0.55), letterSpacing: 1 }}>
        {t(st.rules.length === 'east' ? 'table.rulesEast' : 'table.rulesHanchan')}
      </Typography>
      <Box sx={{ display: 'flex', gap: '3px', my: 0.5 }} data-testid="dora">
        <NoBonus>
          {indicators.map((tile, i) => (
            <Tile key={i} w={dw} tile={tile} back={tile === undefined} />
          ))}
        </NoBonus>
      </Box>
      <Box data-testid="counters" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 13, mt: 0.75 }}>
        <Tooltip title={t('table.riichiSticks')}>
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            <StickIcon kind="riichi" />×<span data-testid="riichi-sticks">{st.riichiSticks}</span>
          </Box>
        </Tooltip>
        <Tooltip title={t('table.honba')}>
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            <StickIcon kind="honba" />×<span data-testid="honba">{st.honba}</span>
          </Box>
        </Tooltip>
      </Box>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Player plates
// ---------------------------------------------------------------------------

function expressionFor(session: GameSession, seat: Seat): Expression {
  const h = session.state.hand;
  const st = session.state;
  if (st.phase === 'ended' && st.final) {
    const rank = st.final.find((f) => f.seat === seat)?.rank;
    return rank === 1 ? 'happy' : rank === 4 ? 'sad' : 'neutral';
  }
  if (!h) return 'neutral';
  if (h.result) {
    if (h.result.wins.some((w) => w.seat === seat)) return 'happy';
    if (h.result.wins.some((w) => w.from === seat)) return 'sad';
    if (h.result.deltas[seat] < 0) return 'sad';
  }
  if (session.bubbles.some((b) => b.seat === seat)) return h.riichi[seat]?.accepted ? 'smug' : 'wink';
  if (h.riichi[seat]?.accepted) return 'smug';
  if (SEATS.some((s) => s !== seat && h.riichi[s]?.accepted)) return 'surprised';
  return 'neutral';
}

const HEX = 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)';

function plateStyle(rel: number, L: Layout, size: number): CSSProperties {
  const { W, H, P, handH, portrait, tilt } = L;
  if (portrait) {
    // stack the plates in the free space above the (projected) table
    const rad = (tilt * Math.PI) / 180;
    const tableTop = H - handH - 8 - P * Math.cos(rad) * (2.4 / (2.4 + Math.sin(rad)));
    const below = 128; // under the info box
    const row = Math.max(70, (tableTop - below - size * 1.6) / 1.2);
    return [
      { left: 8, top: below + row },
      { right: 8, top: below + row * 0.5 },
      { right: 8, top: 56 },
      { left: 8, top: below },
    ][rel];
  }
  const side = Math.max(8, (W - P) / 2 - size * 2.2);
  return [
    { left: Math.max(8, (W - P) / 2 - size * 1.4), bottom: handH + 12 },
    { right: side, top: H * 0.3 },
    { left: W / 2 + P * 0.3, top: 8 },
    { left: side, top: H * 0.24 },
  ][rel];
}

function PlayerPlate({ session, seat, rel, L }: { session: GameSession; seat: Seat; rel: number; L: Layout }) {
  const { t } = useT();
  const st = session.state;
  const info = st.seats[seat];
  const h = st.hand!;
  const size = L.portrait ? Math.max(40, Math.min(58, L.W * 0.13)) : Math.max(46, Math.min(86, L.H * 0.1));
  const bubble = session.bubbles.find((b) => b.seat === seat);
  const disconnected =
    session.mode === 'online' && info?.kind === 'human' && session.meshStatus && !session.meshStatus.peers.includes(info.controller);
  const expr = useMemo(() => expressionFor(session, seat), [session, seat, st.version, session.bubbles]); // eslint-disable-line react-hooks/exhaustive-deps
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    if (!bubble?.line || !bubble.avatar) return;
    let off: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    void speak(bubble.avatar, bubble.line, bubble.id).then((ms) => {
      if (!live || ms <= 0) return;
      setTalking(true);
      off = setTimeout(() => setTalking(false), ms);
    });
    return () => {
      live = false;
      clearTimeout(off);
      setTalking(false);
    };
  }, [bubble?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!info) return null;
  const wind = (seat - h.dealer + 4) % 4;
  const isMe = info.controller === session.peer && info.kind === 'human';
  const title =
    info.kind === 'human'
      ? t(isMe ? 'lobby.you' : 'lobby.player')
      : info.kind === 'bot'
        ? t('lobby.botChip', { level: t(`level.${info.botLevel ?? 'normal'}` as 'level.easy') })
        : t('lobby.aiChip', { provider: info.ai?.provider ?? '' });
  const pill = (bg: string) => ({
    px: 1.5,
    py: 0.25,
    borderRadius: 999,
    fontSize: Math.max(11, size * 0.16),
    fontWeight: 700,
    lineHeight: 1.4,
    maxWidth: size * 2.4,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    color: '#fff',
    background: bg,
    border: '1px solid rgba(255,255,255,.25)',
  });
  return (
    <Box
      data-testid={`seat-badge-${rel}`}
      sx={{ position: 'absolute', ...plateStyle(rel, L, size), zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.4 }}
    >
      <Box sx={{ position: 'relative', width: size, height: size, clipPath: HEX, background: wind === 0 ? 'linear-gradient(#ff8a7a,#d8242f)' : 'linear-gradient(#f6c650,#b0813a)' }}>
        <Box sx={{ position: 'absolute', inset: size * 0.05, clipPath: HEX, overflow: 'hidden', background: '#fff' }}>
          <Avatar id={info.avatar} size={size * 0.9} expression={expr} talking={talking} idle square />
        </Box>
      </Box>
      <Box sx={pill('linear-gradient(#4a4152, #2a2430)')}>
        {WIND_KANJI[wind]} · {info.name}
      </Box>
      {!L.portrait && <Box sx={pill('linear-gradient(#6c5a8e, #43375c)')}>{title}</Box>}
      {disconnected && session.isHost && (
        <Chip size="small" color="warning" label={t('table.disconnected')} onClick={() => void session.replaceWithBot(seat)} />
      )}
      {bubble && (
        <Box
          data-testid={`bubble-${rel}`}
          sx={{
            position: 'absolute',
            [rel === 1 || rel === 2 ? 'right' : 'left']: size * 0.75,
            top: -size * 0.15,
            bgcolor: '#fff',
            color: '#3a2030',
            px: 1.4,
            py: 0.6,
            borderRadius: 3,
            border: '2px solid #e58aa2',
            fontWeight: 800,
            fontSize: Math.max(13, size * 0.2),
            whiteSpace: 'nowrap',
            boxShadow: 3,
            animation: 'pop .25s ease-out',
            '@keyframes pop': { from: { transform: 'scale(.6)', opacity: 0 }, to: { transform: 'scale(1)', opacity: 1 } },
          }}
        >
          {bubble.text}
        </Box>
      )}
    </Box>
  );
}
