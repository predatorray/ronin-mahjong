import { useEffect, useMemo, useState } from 'react';
import { Box, Chip, IconButton, Tooltip, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ListAltIcon from '@mui/icons-material/ListAlt';
import { GameSession } from '../../session/session';
import { Settings } from '../../session/settings';
import { HandState, MatchState, MeldState, SEATS, Seat } from '../../game/types';
import { liveRemaining } from '../../game/helpers';
import { TileId, compareTiles } from '../../engine/tiles';
import { useSession } from '../hooks';
import { FELT } from '../theme';
import { Avatar } from '../avatars/Avatar';
import { Expression } from '../avatars/characters';
import { Tile } from './Tile';
import { useT } from '../i18n';
import { ActionBar } from './ActionBar';
import { ResultDialog } from './ResultDialog';
import { FinalDialog } from './FinalDialog';

const WIND_KANJI = ['東', '南', '西', '北'];

function useTableSize(): number {
  const calc = () => Math.max(340, Math.min(window.innerWidth - 8, window.innerHeight - 8, 1000));
  const [s, set] = useState(calc);
  useEffect(() => {
    const on = () => set(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return s;
}

export function Table({ session, settings, onLeave }: { session: GameSession; settings: Settings; onLeave: () => void }) {
  useSession(session);
  const { t } = useT();
  const S = useTableSize();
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

  if (!h) return null;
  const C = S * 0.3;
  const order: Seat[] = [0, 1, 2, 3].map((r) => ((me + r) % 4) as Seat);

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', position: 'relative' }}>
      <Box
        data-testid="table"
        data-step={h.step}
        data-hand={h.seq}
        sx={{ position: 'relative', width: S, height: S, background: FELT, borderRadius: 3, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.5)' }}
      >
        {order.map((seat, r) => (
          <Box key={seat} sx={{ position: 'absolute', inset: 0, transform: `rotate(${[0, -90, 180, 90][r]}deg)`, pointerEvents: 'none' }}>
            <PlayerArea session={session} seat={seat} rel={r} S={S} C={C} riichiMode={riichiMode} onRiichiDone={() => setRiichiMode(false)} labels={settings.showTileLabels} />
          </Box>
        ))}
        <CenterPanel st={st} h={h} order={order} C={C} S={S} />
        {order.map((seat, r) => (
          <SeatBadge key={seat} session={session} seat={seat} rel={r} S={S} />
        ))}
        <ActionBar session={session} seat={me} prompt={prompt} riichiMode={riichiMode} setRiichiMode={setRiichiMode} S={S} />
        <Box sx={{ position: 'absolute', top: 6, left: 6, display: 'flex', gap: 0.5 }}>
          <Tooltip title={t('table.leave')}>
            <IconButton size="small" onClick={onLeave} aria-label="leave game" sx={{ bgcolor: 'rgba(0,0,0,.3)' }}>
              <ArrowBackIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('table.log')}>
            <IconButton size="small" onClick={() => setShowLog((x) => !x)} aria-label="game log" sx={{ bgcolor: 'rgba(0,0,0,.3)' }}>
              <ListAltIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
        {showLog && (
          <Box
            data-testid="game-log"
            sx={{ position: 'absolute', top: 44, left: 6, width: Math.min(280, S * 0.4), maxHeight: S * 0.35, overflow: 'auto', bgcolor: 'rgba(10,10,25,.85)', borderRadius: 1, p: 1, fontSize: 12 }}
          >
            {h.log.slice(-60).map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </Box>
        )}
      </Box>
      {h.step === 'result' && h.result && <ResultDialog session={session} result={h.result} />}
      {st.phase === 'ended' && st.final && <FinalDialog session={session} onLeave={onLeave} />}
    </Box>
  );
}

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

function PlayerArea({
  session,
  seat,
  rel,
  S,
  C,
  riichiMode,
  onRiichiDone,
  labels,
}: {
  session: GameSession;
  seat: Seat;
  rel: number;
  S: number;
  C: number;
  riichiMode: boolean;
  onRiichiDone: () => void;
  labels: boolean;
}) {
  const st = session.state;
  const h = st.hand!;
  const isMe = rel === 0 && session.mySeats().includes(seat);
  const faces = session.client.facesFor(seat);
  const prompt = isMe ? session.humans.get(seat)?.prompt : null;
  const turnPrompt = prompt?.kind === 'turn' ? prompt : null;
  const pw = S * 0.04;
  const hw = isMe ? Math.min(S * 0.054, 58) : S * 0.032;
  const mw = isMe ? S * 0.04 : S * 0.03;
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
    <>
      {/* pond */}
      <Box
        data-testid={`pond-${rel}`}
        sx={{
          position: 'absolute',
          top: S / 2 + C / 2 + 4,
          left: '50%',
          transform: 'translateX(-50%)',
          width: pw * 6 + pw * 0.4,
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'flex-start',
          gap: '1px',
        }}
      >
        {h.discards[seat].map((d) => (
          <Tile key={d.index} tile={d.tile} w={pw} sideways={d.riichi} dim={d.calledBy !== undefined} label={labels && rel === 0} />
        ))}
      </Box>
      {/* hand + melds */}
      <Box
        sx={{
          position: 'absolute',
          bottom: isMe ? 8 : S * 0.012,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'flex-end',
          gap: `${hw * 0.5}px`,
          pointerEvents: 'auto',
        }}
        data-testid={isMe ? 'my-hand' : `hand-${rel}`}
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
        <Box sx={{ display: 'flex', gap: `${mw * 0.25}px`, alignItems: 'flex-end' }} data-testid={`melds-${rel}`}>
          {h.melds[seat].map((m, k) => (
            <MeldView key={k} m={m} seat={seat} w={mw} />
          ))}
        </Box>
      </Box>
    </>
  );
}

function MeldView({ m, seat, w }: { m: MeldState; seat: Seat; w: number }) {
  if (m.type === 'ankan') {
    return (
      <Box sx={{ display: 'flex', gap: '1px' }} data-meld="ankan">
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
    <Box sx={{ display: 'flex', gap: '1px', alignItems: 'flex-end' }} data-meld={m.type}>
      {items.map((it, i) =>
        it.side && m.addedTile !== undefined ? (
          <Box key={i} sx={{ display: 'flex', flexDirection: 'column' }}>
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

function CenterPanel({ st, h, order, C, S }: { st: MatchState; h: HandState; order: Seat[]; C: number; S: number }) {
  const { t, lang } = useT();
  const doraW = C * 0.12;
  const indicators = Array.from({ length: 5 }, (_, k) => (k < h.doraFlipped ? h.faces[126 + k] : undefined));
  return (
    <Box
      data-testid="center"
      sx={{
        position: 'absolute',
        left: S / 2 - C / 2,
        top: S / 2 - C / 2,
        width: C,
        height: C,
        borderRadius: 2,
        bgcolor: 'rgba(8,20,16,.72)',
        border: '1px solid rgba(255,255,255,.12)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.5,
      }}
    >
      <Typography sx={{ fontWeight: 800, fontSize: C * 0.11, lineHeight: 1 }} data-testid="round-label">
        {WIND_KANJI[st.roundWind]} {st.kyoku}
        {lang === 'en' && (
          <Typography component="span" sx={{ fontSize: C * 0.06, ml: 0.5, opacity: 0.8 }}>
            {t(`wind.${st.roundWind}` as 'wind.0')} {st.kyoku}
          </Typography>
        )}
      </Typography>
      <Typography sx={{ fontSize: C * 0.055, opacity: 0.85 }} data-testid="counters">
        本 {st.honba} · 供 {st.riichiSticks} · 残 <span data-testid="tiles-left">{h.deck.length ? liveRemaining(h) : '–'}</span>
      </Typography>
      <Box sx={{ display: 'flex', gap: '2px' }} data-testid="dora">
        {indicators.map((t, i) => (
          <Tile key={i} w={doraW} tile={t} back={t === undefined} />
        ))}
      </Box>
      {h.step === 'keygen' || h.step === 'shuffle' || h.step === 'lock' ? (
        <Typography sx={{ fontSize: C * 0.05, color: 'secondary.main' }} data-testid="shuffling">
          {t('table.shuffling', { step: h.step, n: h.step === 'keygen' ? 0 : h.protoNext })}
        </Typography>
      ) : null}
      {/* per-side score labels */}
      {order.map((seat, r) => {
        const wind = (seat - h.dealer + 4) % 4;
        const active = (h.step === 'turn' && h.turn === seat) || (h.step === 'calls' && h.window?.responses[seat] === null);
        return (
          <Box
            key={seat}
            sx={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: `translate(-50%,-50%) rotate(${[0, -90, 180, 90][r]}deg) translateY(${C * 0.4}px)`,
              display: 'flex',
              alignItems: 'center',
              gap: 0.6,
              px: 0.8,
              borderRadius: 1,
              bgcolor: active ? 'rgba(255,211,77,.25)' : 'transparent',
              fontSize: C * 0.06,
            }}
            data-testid={`score-${r}`}
          >
            <span style={{ color: wind === 0 ? '#ff7a7a' : '#ddd', fontWeight: 800 }}>{WIND_KANJI[wind]}</span>
            <span>{st.scores[seat].toLocaleString()}</span>
            {h.riichi[seat]?.accepted && (
              <Box component="span" sx={{ width: C * 0.18, height: C * 0.025, bgcolor: '#fff', borderRadius: 1, position: 'relative' }}>
                <Box component="span" sx={{ position: 'absolute', left: '45%', top: 0, width: C * 0.025, height: '100%', bgcolor: '#c8242b', borderRadius: '50%' }} />
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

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

function SeatBadge({ session, seat, rel, S }: { session: GameSession; seat: Seat; rel: number; S: number }) {
  const { t } = useT();
  const st = session.state;
  const info = st.seats[seat];
  const h = st.hand!;
  const compact = S < 560;
  const size = compact ? Math.max(36, S * 0.1) : Math.max(48, S * 0.085);
  const pos = [
    { left: 8, bottom: 8 + S * 0.1 },
    { right: 8, bottom: 8 + S * 0.1 },
    { right: 8, top: 8 },
    { left: 8, top: 52 },
  ][rel];
  const bubble = session.bubbles.find((b) => b.seat === seat);
  const disconnected =
    session.mode === 'online' && info?.kind === 'human' && session.meshStatus && !session.meshStatus.peers.includes(info.controller);
  const expr = useMemo(() => expressionFor(session, seat), [session, seat, st.version, session.bubbles]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!info) return null;
  const wind = (seat - h.dealer + 4) % 4;
  return (
    <Box sx={{ position: 'absolute', ...pos, display: 'flex', flexDirection: rel === 1 || rel === 2 ? 'row-reverse' : 'row', alignItems: 'center', gap: 1 }} data-testid={`seat-badge-${rel}`}>
      <Box sx={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: wind === 0 ? '3px solid #ff7a7a' : '2px solid rgba(255,255,255,.4)', flexShrink: 0 }}>
        <Avatar id={info.avatar} size={size} expression={expr} />
      </Box>
      <Box sx={{ textAlign: rel === 1 || rel === 2 ? 'right' : 'left', display: compact && !(disconnected && session.isHost) ? 'none' : 'block' }}>
        <Typography sx={{ fontWeight: 700, fontSize: Math.max(11, S * 0.018), lineHeight: 1.1 }} noWrap>
          {info.name}
        </Typography>
        <Typography sx={{ fontSize: Math.max(10, S * 0.015), opacity: 0.8 }}>
          {t(`wind.${wind}` as 'wind.0')} · {st.scores[seat].toLocaleString()}
        </Typography>
        {disconnected && session.isHost && (
          <Chip size="small" color="warning" label={t('table.disconnected')} onClick={() => void session.replaceWithBot(seat)} sx={{ mt: 0.5 }} />
        )}
      </Box>
      {bubble && (
        <Box
          data-testid={`bubble-${rel}`}
          sx={{
            position: 'absolute',
            [rel === 1 || rel === 2 ? 'right' : 'left']: size * 0.6,
            [rel >= 2 ? 'top' : 'bottom']: size * 0.95,
            bgcolor: '#fff',
            color: '#222',
            px: 1.2,
            py: 0.5,
            borderRadius: 2,
            fontWeight: 800,
            fontSize: Math.max(12, S * 0.02),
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
