/** The mahjong table. */
import { CSSProperties, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Box, ButtonBase, CircularProgress } from '@mui/material';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';
import RadioButtonUncheckedRounded from '@mui/icons-material/RadioButtonUncheckedRounded';
import { TileId, compareTiles } from '../../engine/tiles';
import { DORA_START, HandState, Seat } from '../../game/types';
import { isFuriten, knownDoraIndicators, liveRemaining } from '../../game/helpers';
import { Wait, countedWaits } from '../../game/waits';
import type { GameSession } from '../../session/session';
import { useApp } from '../AppContext';
import { ModelDownload } from '../ModelDownload';
import { preloadVoices } from '../audio/voice';
import type { Expression } from '../avatars/characters';
import { useT } from '../i18n';
import { artUrl } from '../kit/art';
import { Pill, RoundButton } from '../kit/candy';
import { CREAM, PLUM, PLUM_SOFT, ROSE, alpha } from '../kit/colors';
import { safe, useMetrics } from '../kit/metrics';
import { FlatTile } from '../tiles/FlatTile';
import { DoraProvider, NoDora } from '../tiles/dora';
import { ActionBar, Countdown } from './ActionBar';
import { CallCutIn, useCutIns } from './CallCutIn';
import { FinalView } from './FinalView';
import { HeldTile, OwnHand } from './OwnHand';
import { PlayerPlate } from './PlayerPlate';
import { ResultView, seatsFrom } from './ResultView';
import { PlayerPieces, TableTop } from './TableTop';
import { TableLayout, handPieces, meldPieces, pondPieces, tableLayout } from './geometry';

export function Table({ session }: { session: GameSession }) {
  // the last hand is null for a moment only
  return session.state.hand ? <Playing session={session} h={session.state.hand} /> : null;
}

function Playing({ session, h }: { session: GameSession; h: HandState }) {
  const m = useMetrics();
  const { t } = useT();
  const { settings, panel, open } = useApp();
  const st = session.state;
  const me = session.viewSeat();
  const order = useMemo(() => seatsFrom(me), [me]);
  const seated = session.mySeats().includes(me);
  const prompt = (seated && session.humans.get(me)?.prompt) || null;
  const turn = prompt?.kind === 'turn' ? prompt : null;

  const [riichi, setRiichi] = useState(false);
  const [lifted, setLifted] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  useEffect(() => {
    setRiichi(false);
    setLifted(null);
  }, [turn]);

  const cutIn = useCutIns(session.bubbles);
  const over = h.step === 'result' && !!h.result && st.phase === 'playing';
  const showResult = useSettled(over && !cutIn, 300);
  useEffect(() => {
    if (showResult && panel) open(null);
  }, [showResult]); // eslint-disable-line react-hooks/exhaustive-deps
  useTableSounds(session, h, me, showResult);
  const avatars = st.seats.map((x) => x.avatar).join();
  useEffect(() => preloadVoices(avatars.split(',')), [avatars]);

  // the camera stays the same object until something moves it, so that no tile is drawn again without need
  const melds = order.map((s) => h.melds[s]);
  const meldsKey = JSON.stringify(melds.map((l) => l.map((x) => [x.type, x.tiles, x.from])));
  const layout = useMemo(() => tableLayout(m, melds), [m, meldsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const known = session.client.facesFor(me);
  const faceOf = (i: number): TileId | undefined => h.faces[i] ?? (seated ? known(i) : undefined);
  const own = sortHand(h, me, faceOf);
  const callable = prompt?.kind === 'call' ? h.window?.index : undefined;
  const reveal = h.step === 'result' || st.phase === 'ended';
  const players = order.map((s, i): PlayerPieces => {
    const hand = sortHand(h, s, (index) => (reveal ? h.faces[index] : undefined));
    return {
      pond: pondPieces(i, h.discards[s].map((d) => ({ id: d.index, tile: d.tile, riichi: d.riichi, called: d.calledBy !== undefined })), callable),
      hand: i === 0 ? [] : handPieces(i, hand.tiles.map((x) => ({ id: x.index, tile: x.tile })), hand.drawn, h.melds[s]),
      melds: i === 0 ? [] : meldPieces(i, s, h.melds[s]).map((pieces, k) => ({ type: h.melds[s][k].type, pieces })),
      riichi: !!h.riichi[s]?.accepted,
    };
  });

  const allowed = turn ? (riichi ? turn.options.riichi : turn.options.discards) : [];
  const preview = [lifted, pointed].find((i) => i !== null && allowed.includes(i)) ?? null;
  const waits = seated ? waitsOf(h, me, own.tiles, own.drawn, preview) : { list: [], furiten: false };
  const hint = riichi ? t('action.hintRiichi') : lifted !== null && preview === lifted && !settings.quickDiscard ? t('table.tapAgain') : null;
  const total = prompt?.kind === 'turn' ? st.rules.turnSeconds : st.rules.callSeconds;
  const shuffling = h.step === 'keygen' || h.step === 'shuffle';
  const preparing = !shuffling && (h.step === 'lock' || (seated && !reveal && own.tiles.some((x) => x.tile === undefined)));

  return (
    <DoraProvider indicators={knownDoraIndicators(h)}>
      <Box
        data-testid="table"
        data-step={h.step}
        data-hand={h.seq}
        sx={{
          position: 'fixed',
          inset: 0,
          // not scrollable, as a focused tile near the edge would move the table
          overflow: 'clip',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          background: `radial-gradient(circle at 50% 50%, #f7b7cf ${m.h * 0.3}px, #b8608f ${(m.h * 0.3 + Math.max(m.w * 0.62, m.h * 0.5)) / 2}px, #5a2a58 ${Math.max(m.w * 0.62, m.h * 0.5)}px)`,
          '@keyframes tile-fly': { from: { opacity: 0.2, transform: 'var(--fly)' } },
          '@media (prefers-reduced-motion: reduce)': { '--fly': 'none !important' },
        }}
      >
        {/* isolated, so that the places of the tiles do not mix with those of the buttons */}
        <Box sx={{ position: 'absolute', inset: 0, isolation: 'isolate' }}>
          <TableTop
            camera={layout.camera}
            players={players}
            scores={{
              roundWind: st.roundWind,
              kyoku: st.kyoku,
              tilesLeft: h.deck.length ? liveRemaining(h) : null,
              players: order.map((s) => ({ wind: (s - h.dealer + 4) % 4, score: st.scores[s], active: isActive(h, s) })),
            }}
          />
        </Box>

        {order.map((s, i) => (
          <PlayerPlate
            key={s}
            turn={i}
            player={st.seats[s]}
            at={layout.plates[i]}
            mood={moodOf(session, h, s)}
            active={isActive(h, s)}
            riichi={!!h.riichi[s]?.accepted}
            bubble={session.bubbles.find((b) => b.seat === s)}
            offline={session.isOffline(s) ? () => open({ kind: 'offline', seat: s }) : undefined}
          />
        ))}

        <Box sx={{ position: 'absolute', zIndex: 5, top: safe.top(m(8)), left: layout.side, right: layout.side, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: `${m(8)}px`, pointerEvents: 'none', '& > *': { pointerEvents: 'auto' } }}>
          <Box sx={{ display: 'grid', justifyItems: 'start', gap: `${m(6)}px` }}>
            <Info session={session} h={h} />
            {session.usesBuiltinModel() && (
              <Box sx={{ width: m(200) }}>
                <ModelDownload />
              </Box>
            )}
          </Box>
          <RoundButton icon={MenuRounded} label={t('table.menu')} size={36} onClick={() => open({ kind: 'menu' })} data-testid="open-menu" />
        </Box>

        {seated && (
          <OwnHand
            seat={me}
            tiles={own.tiles}
            drawn={own.drawn}
            melds={h.melds[me]}
            layout={layout}
            allowed={allowed}
            riichi={riichi}
            lifted={lifted}
            setLifted={setLifted}
            setPointed={setPointed}
            quick={settings.quickDiscard}
            labels={settings.showTileLabels}
            discard={(index) => turn?.resolve({ type: 'discard', index, riichi })}
          />
        )}
        {seated && (
          <AboveHand
            layout={layout}
            lifted={lifted !== null}
            hint={hint}
            aids={<Aids session={session} />}
            waits={waits.list.length > 0 && !over && <WaitList waits={waits.list} furiten={waits.furiten} />}
            actions={
              prompt && (
                <Box data-testid="action-bar" data-kind={prompt.kind} sx={{ minWidth: '1px', minHeight: '1px' }}>
                  <ActionBar prompt={prompt} tileOf={(i) => faceOf(i)!} riichi={riichi} setRiichi={setRiichi} />
                </Box>
              )
            }
            countdown={prompt?.deadline && <Countdown deadline={prompt.deadline} total={total} />}
          />
        )}

        {cutIn && <CallCutIn call={cutIn} fromLeft={order.indexOf(cutIn.seat) !== 1} />}
        {shuffling && <Notice testId="shuffling">{t('table.shuffling', { n: h.step === 'shuffle' ? h.protoNext : 0 })}</Notice>}
        {preparing && <Notice testId="getting-ready">{t('table.gettingReady')}</Notice>}
        {showResult && h.result && <ResultView key={h.seq} session={session} result={h.result} order={order} />}
        {st.phase === 'ended' && st.final && <FinalView session={session} />}
      </Box>
    </DoraProvider>
  );
}

/** True once `on` has been true for so long (ms): effects that belong to an event arrive a little after it. */
function useSettled(on: boolean, ms: number): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!on) return setSettled(false);
    const timer = setTimeout(() => setSettled(true), ms);
    return () => clearTimeout(timer);
  }, [on, ms]);
  return on && settled;
}

function useTableSounds(session: GameSession, h: HandState, me: Seat, showResult: boolean) {
  const { play } = useApp();
  const discards = `${h.seq}:${h.discardCount.reduce((a, b) => a + b, 0)}`;
  const drawn = h.step === 'turn' && h.turn === me ? h.drawn : null;
  const call = session.bubbles.reduce((id, b) => (b.line ? Math.max(id, b.id) : id), 0);
  const prompt = session.humans.get(me)?.prompt;
  const decide = prompt && (prompt.kind === 'call' || prompt.options.tsumo) ? prompt.resolve : null;
  const won = showResult && !!h.result?.wins.some((w) => w.seat === me);
  // nothing sounds for what is there already when the table opens
  const heard = useRef<{ discards: string; drawn: number | null; call: number } | null>(null);
  useEffect(() => {
    const last = heard.current;
    heard.current = { discards, drawn, call };
    if (!last) return;
    if (discards !== last.discards && !discards.endsWith(':0')) play('discard');
    if (drawn !== null && drawn !== last.drawn) play('draw');
    if (call > last.call) play('call');
  }, [discards, drawn, call]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (decide) play('turn');
  }, [decide]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (won) play('win');
  }, [won]); // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------------------------------------------------------------------------
// What the hand says
// ---------------------------------------------------------------------------

/** The concealed tiles of a seat in order, with the drawn one last. */
function sortHand(h: HandState, seat: Seat, faceOf: (i: number) => TileId | undefined): { tiles: HeldTile[]; drawn: boolean } {
  const drawn = h.step === 'turn' && h.turn === seat && h.drawn !== null && h.hands[seat].includes(h.drawn) ? h.drawn : null;
  const tiles: HeldTile[] = h.hands[seat].filter((i) => i !== drawn).map((index) => ({ index, tile: faceOf(index) }));
  tiles.sort((a, b) => (a.tile === undefined || b.tile === undefined ? a.index - b.index : compareTiles(a.tile, b.tile)));
  if (drawn !== null) tiles.push({ index: drawn, tile: faceOf(drawn) });
  return { tiles, drawn: drawn !== null };
}

/** Whose turn it is. Nobody can see who is still thinking about a call. */
function isActive(h: HandState, seat: Seat): boolean {
  return (h.step === 'turn' && h.turn === seat) || (h.step === 'calls' && h.window?.from === seat) || (h.step === 'meld' && h.pendingMeld?.seat === seat);
}

/** Of the hand after discarding the tile that is looked at, or of the hand as it is. */
function waitsOf(h: HandState, seat: Seat, tiles: HeldTile[], drawn: boolean, preview: number | null): { list: Wait[]; furiten: boolean } {
  const faces = tiles.map((x) => x.tile);
  if (faces.length === 0 || faces.includes(undefined)) return { list: [], furiten: false };
  const all = faces as TileId[];
  const melds = h.melds[seat].length;
  if (all.length % 3 === 1) return { list: countedWaits(h, all, melds), furiten: isFuriten(h, seat, all) };
  const out = preview ?? (drawn ? tiles[tiles.length - 1].index : null);
  if (out === null) return { list: [], furiten: false };
  const rest = tiles.filter((x) => x.index !== out).map((x) => x.tile!);
  return { list: countedWaits(h, rest, melds, all), furiten: preview === null && isFuriten(h, seat, rest) };
}

function moodOf(session: GameSession, h: HandState, seat: Seat): Expression {
  const bubble = session.bubbles.find((b) => b.seat === seat);
  if (bubble) return bubble.line === 'riichi' ? 'smug' : 'happy';
  if (h.result) return h.result.deltas[seat] > 0 ? 'happy' : h.result.deltas[seat] < 0 ? 'sad' : 'neutral';
  if (h.riichi[seat]?.accepted) return 'smug';
  if (session.bubbles.some((b) => b.line === 'riichi')) return 'surprised';
  return 'neutral';
}

// ---------------------------------------------------------------------------
// Around the table
// ---------------------------------------------------------------------------

/** Dora indicators, and the sticks on the table. */
function Info({ session, h }: { session: GameSession; h: HandState }) {
  const m = useMetrics();
  const { t } = useT();
  const st = session.state;
  const counter = (picture: string, title: string, n: number, testId: string) => (
    <Box title={title} sx={{ display: 'flex', alignItems: 'center', gap: `${m(4)}px`, fontSize: m(11), fontWeight: 800 }}>
      <img src={artUrl(picture)} alt={title} style={{ width: m(34), height: m(4.5) }} />
      <span>
        ×<span data-testid={testId}>{n}</span>
      </span>
    </Box>
  );
  return (
    <Box
      sx={{
        display: 'grid',
        gap: `${m(4)}px`,
        px: `${m(9)}px`,
        py: `${m(6)}px`,
        borderRadius: `${m(13)}px`,
        border: '1px solid rgba(255,255,255,.25)',
        background: alpha(PLUM, 0.78),
        color: '#fff',
        lineHeight: 1.2,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(5)}px`, fontSize: m(11), fontWeight: 800, color: '#ffe3a1' }}>
        {t('table.dora')}
        <Box data-testid="dora" sx={{ display: 'flex', gap: '1px' }}>
          <NoDora>
            {Array.from({ length: 5 }, (_, i) => {
              const tile = i < h.doraFlipped ? h.faces[DORA_START + i] : undefined;
              return <FlatTile key={i} tile={tile} w={m(19)} style={tile === undefined ? { opacity: 0.8 } : undefined} />;
            })}
          </NoDora>
        </Box>
      </Box>
      <Box data-testid="counters" sx={{ display: 'flex', gap: `${m(10)}px` }}>
        {counter('table_stick.png', t('table.riichiSticks'), st.riichiSticks, 'riichi-sticks')}
        {counter('table_honba.png', t('table.honba'), st.honba, 'honba')}
      </Box>
    </Box>
  );
}

/** Between the player's portrait and the right edge: play aids, waits, and what can be done now. */
function AboveHand({ layout, lifted, hint, aids, waits, actions, countdown }: { layout: TableLayout; lifted: boolean; hint: string | null; aids: ReactNode; waits: ReactNode; actions: ReactNode; countdown: ReactNode }) {
  const m = useMetrics();
  const row: CSSProperties = { width: '100%', display: 'flex', alignItems: 'flex-end', gap: m(8), pointerEvents: 'none' };
  const space = <span style={{ flex: 1 }} />;
  return (
    <Box
      sx={{
        position: 'absolute',
        // above the calls that rush across the screen, as they do not wait
        zIndex: 7,
        left: m.portrait ? layout.side : layout.aids,
        right: layout.side,
        bottom: m.h - layout.handTop + m(lifted ? 14 : 9),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: `${m(6)}px`,
        pointerEvents: 'none',
        '& > div > *': { pointerEvents: 'auto' },
      }}
    >
      {hint && (
        <Box data-testid="action-hint" sx={{ px: `${m(12)}px`, py: `${m(4)}px`, borderRadius: 99, background: alpha(PLUM, 0.8), color: '#fff', fontSize: m(13), fontWeight: 800, lineHeight: 1.3 }}>
          {hint}
        </Box>
      )}
      {m.portrait ? (
        <>
          <div style={row}>
            {space}
            {actions}
          </div>
          <div style={{ ...row, boxSizing: 'border-box', paddingLeft: layout.aids - layout.side }}>
            {aids}
            {waits}
            {space}
            {countdown}
          </div>
        </>
      ) : (
        <div style={row}>
          {aids}
          {waits}
          {space}
          {actions}
          {countdown}
        </div>
      )}
    </Box>
  );
}

/** Switches for this hand: win at once, and leave the discards of the others alone. */
function Aids({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t } = useT();
  const { play } = useApp();
  return (
    <Box sx={{ flexShrink: 0, display: 'grid', justifyItems: 'start', gap: `${m(4)}px` }}>
      {(['autoWin', 'noCalls'] as const).map((aid) => {
        const on = session.aids[aid];
        return (
          <ButtonBase
            key={aid}
            disableRipple
            role="switch"
            aria-checked={on}
            data-testid={`aid-${aid}`}
            onClick={() => {
              play('tap');
              session.setAid(aid, !on);
            }}
            sx={{ borderRadius: 99, fontFamily: 'inherit', '&.Mui-focusVisible': { outline: '2px solid #fff' } }}
          >
            <Pill icon={on ? CheckCircleRounded : RadioButtonUncheckedRounded} color={on ? ROSE : alpha(PLUM, 0.7)} size={10}>
              {t(`table.${aid}`)}
            </Pill>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** Tiles a hand waits for, with the number that may still come. */
function WaitList({ waits, furiten }: { waits: Wait[]; furiten: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  // many waits: smaller tiles in one row
  const size = m(waits.length > 7 ? 16 : 20);
  return (
    <Box
      data-testid="waits"
      sx={{
        minWidth: 0,
        display: 'flex',
        flexWrap: m.portrait ? 'wrap' : 'nowrap',
        alignItems: 'center',
        gap: `${m(5)}px`,
        px: `${m(9)}px`,
        py: `${m(4)}px`,
        borderRadius: `${m(12)}px`,
        background: alpha(CREAM, 0.95),
        boxShadow: '0 2px 6px rgba(0,0,0,.25)',
        fontSize: m(11),
        fontWeight: 700,
        color: PLUM_SOFT,
      }}
    >
      {furiten ? (
        <Pill color="#d23b52" size={10} data-testid="furiten">
          {t('table.furiten')}
        </Pill>
      ) : (
        t('table.waits')
      )}
      <NoDora>
        {waits.map(({ kind, left }) => (
          <Box key={kind} data-testid="wait" data-left={left} sx={{ display: 'grid', justifyItems: 'center', opacity: left > 0 ? 1 : 0.55, fontSize: m(10), fontWeight: 800, lineHeight: 1.1, color: left > 0 ? PLUM : '#d23b52' }}>
            <FlatTile tile={kind * 4 + 1} w={size} />
            {left}
          </Box>
        ))}
      </NoDora>
    </Box>
  );
}

function Notice({ children, testId }: { children: ReactNode; testId: string }) {
  const m = useMetrics();
  return (
    <Box role="status" sx={{ position: 'absolute', inset: 0, zIndex: 5, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
      <Box data-testid={testId} sx={{ display: 'flex', alignItems: 'center', gap: `${m(10)}px`, px: `${m(20)}px`, py: `${m(12)}px`, borderRadius: 99, background: alpha(PLUM, 0.88), color: '#fff', fontSize: m(16), fontWeight: 800 }}>
        <CircularProgress size={m(20)} thickness={5} color="inherit" />
        {children}
      </Box>
    </Box>
  );
}

