/**
 * The end of a hand: who won with what, or who was one tile away, and the new scores. When several players
 * won on the same discard, each of them gets a page.
 */
import { ReactNode, useEffect, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import { isLastHand } from '../../game/settle';
import { HandResult, SEATS, Seat } from '../../game/types';
import type { GameSession } from '../../session/session';
import { speak } from '../audio/voice';
import { Avatar } from '../avatars/Avatar';
import { characterById } from '../avatars/characters';
import { useNow } from '../hooks';
import { useT } from '../i18n';
import { CandyButton, Pill } from '../kit/candy';
import { BLUSH, CREAM, JADE, PLUM, PLUM_SOFT, ROSE, alpha } from '../kit/colors';
import { safe, useMetrics } from '../kit/metrics';
import { Bust } from '../kit/scenery';
import { FlatTile, HandRow } from '../tiles/FlatTile';
import { WinDetails } from '../tiles/WinDetails';
import { DoraProvider } from '../tiles/dora';

/** Moves on by itself, so that nobody has to wait for a player who is away (s) */
const PATIENCE = 30;
/** How much of that goes to every winner before the last one */
const PAGE_PATIENCE = 10;
const RED = '#d23b52';

/** `order` has the seats from the bottom of the table counterclockwise. */
export function ResultView({ session, result, order }: { session: GameSession; result: HandResult; order: Seat[] }) {
  const m = useMetrics();
  const { t } = useT();
  const st = session.state;
  const mine = session.mySeats();
  const [page, setPage] = useState(0);
  const [opened, setOpened] = useState(() => Date.now());
  const win = result.wins[page];
  const more = page + 1 < result.wins.length;
  const waiting = more || mine.some((s) => !st.hand!.ready[s]);
  const [last] = useState(() => isLastHand(st));
  const patience = more ? PAGE_PATIENCE : PATIENCE - PAGE_PATIENCE * Math.max(0, result.wins.length - 1);
  const now = useNow(waiting, 500);
  const left = Math.max(0, Math.ceil(patience - (now - opened) / 1000));

  const next = () => {
    if (more) {
      setOpened(Date.now());
      setPage(page + 1);
    } else {
      mine.forEach((s) => session.ready(s));
    }
  };
  useEffect(() => {
    if (left === 0 && waiting) next();
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (win) void speak(st.seats[win.seat].avatar, 'win');
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const winner = win && characterById(st.seats[win.seat].avatar);
  const title = win
    ? win.from === null
      ? t('result.winsTsumo', { name: st.seats[win.seat].name })
      : t('result.winsRon', { name: st.seats[win.seat].name, from: st.seats[win.from].name })
    : t(drawTitle(result));
  const width = Math.min(m.w - m(m.portrait ? 12 : 28), m(760));

  return (
    <Box
      role="dialog"
      aria-modal
      aria-label={title}
      data-testid="result-dialog"
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 10,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: m.portrait ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        background: `${winner ? `radial-gradient(circle at 16% 50%, ${alpha(winner.bg[1], 0.9)}, ${alpha(winner.bg[1], 0)} ${m.w * 0.45}px), ` : ''}${alpha(PLUM, 0.62)}`,
        '@keyframes result-in': { from: { opacity: 0 } },
        '@keyframes winner-in': { from: { opacity: 0, transform: m.portrait ? `translateY(${m(60)}px)` : `translateX(${-m(60)}px)` } },
        animation: 'result-in .25s ease-out',
      }}
    >
      {winner &&
        (m.portrait ? (
          <Box key={page} sx={{ flex: `0 1 ${m.h * 0.3}px`, minHeight: 0, mb: `${-m(16)}px`, overflow: 'hidden', animation: 'winner-in .45s cubic-bezier(.2,1.2,.4,1)' }}>
            <Bust character={winner.id} height={m.h * 0.4} />
          </Box>
        ) : (
          <Box
            key={page}
            sx={{
              width: width * 0.24,
              height: '100%',
              flexShrink: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: m.roomy ? 'flex-end' : 'flex-start',
              animation: 'winner-in .45s cubic-bezier(.2,1.2,.4,1)',
              pointerEvents: 'none',
            }}
          >
            <Bust character={winner.id} height={m.h * (m.roomy ? 0.7 : 1.02)} style={{ flexShrink: 0, marginRight: m(8) }} />
          </Box>
        ))}
      <Box
        sx={{
          position: 'relative',
          boxSizing: 'border-box',
          width: winner && !m.portrait ? width * 0.76 : width,
          flexShrink: 0,
          maxHeight: `calc(100% - ${m(14) + (m.portrait && winner ? m.h * 0.1 : 0)}px)`,
          mb: m.portrait ? safe.bottom(0) : 0,
          p: `${m(12)}px`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${m(8)}px`,
          borderRadius: `${m(24)}px`,
          border: `${m(3)}px solid #fff`,
          background: CREAM,
          color: PLUM,
          boxShadow: `0 ${m(8)}px ${m(32)}px rgba(0,0,0,.35)`,
        }}
      >
        <Box component="header" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: `${m(4)}px ${m(10)}px` }}>
          <Pill color={PLUM} size={11}>
            {t('result.header', { wind: t(`wind.${result.roundWind}` as 'wind.0'), kyoku: result.kyoku, honba: result.honba })}
          </Pill>
          {result.wins.length > 1 && (
            <Pill color={ROSE} size={11} data-testid="result-page">
              {`${page + 1}/${result.wins.length}`}
            </Pill>
          )}
          <Box component="h2" data-testid="result-title" sx={{ flex: '1 1 auto', width: m.portrait ? '100%' : 0, order: m.portrait ? 1 : 0, m: 0, fontSize: m(18), fontWeight: 800, lineHeight: 1.2 }}>
            {title}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(4)}px`, fontSize: m(10), fontWeight: 700, color: PLUM_SOFT }}>
            {t('result.dora')}
            <Indicators tiles={result.doraIndicators} />
            {result.uraIndicators.length > 0 && (
              <>
                {t('result.uraShort')}
                <Indicators tiles={result.uraIndicators} />
              </>
            )}
          </Box>
        </Box>
        <Box sx={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto', display: 'grid', gap: `${m(10)}px` }}>
          {win && (
            <Box key={page} data-testid="result-win">
              <WinDetails
                hand={win.hand}
                winTile={win.winTile}
                melds={win.melds}
                seat={win.seat}
                score={win.score}
                points={win.points}
                doraIndicators={result.doraIndicators}
                uraIndicators={result.uraIndicators}
                liable={win.pao === undefined ? undefined : st.seats[win.pao].name}
              />
            </Box>
          )}
          {result.nagashi.length > 0 && (
            <Box sx={{ fontSize: m(14), fontWeight: 800, textAlign: 'center', color: ROSE }}>{t('result.nagashi', { names: result.nagashi.map((s) => st.seats[s].name).join(', ') })}</Box>
          )}
          {result.draw === 'exhaustive' && (
            <DoraProvider indicators={result.doraIndicators}>
              <Tenpai session={session} result={result} order={order} />
            </DoraProvider>
          )}
        </Box>
        <Box data-testid="score-changes" sx={{ display: 'grid', gridTemplateColumns: `repeat(${m.portrait ? 2 : 4}, minmax(0, 1fr))`, gap: `${m(6)}px` }}>
          {order.map((s, i) => (
            <ScoreCard key={s} avatar={st.seats[s].avatar} name={st.seats[s].name} score={result.scoresAfter[s]} delta={result.deltas[s]} mine={i === 0} />
          ))}
        </Box>
        <Box component="footer" sx={{ minHeight: m(42), display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: `${m(12)}px`, fontSize: m(12), fontWeight: 600, color: PLUM_SOFT }}>
          {waiting ? (
            <>
              {t('result.continuing', { s: left })}
              <CandyButton key={page} size={16} icon={ChevronRightRounded} iconLast autoFocus onClick={next} data-testid="result-ok">
                {t(more ? 'result.nextWinner' : last ? 'result.seeFinal' : 'result.next')}
              </CandyButton>
            </>
          ) : (
            <>
              <CircularProgress size={m(18)} thickness={5} />
              {t('result.waiting')}
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function drawTitle({ draw, note }: HandResult) {
  if (draw !== 'aborted' && draw) return `draw.${draw}` as const;
  if (note?.includes('took over')) return 'draw.replaced';
  if (note?.includes('audit')) return 'draw.tampered';
  return 'draw.aborted';
}

/** Not marked as dora: they only point at it. */
function Indicators({ tiles }: { tiles: number[] }) {
  const m = useMetrics();
  return (
    <DoraProvider indicators={[]}>
      <Box component="span" sx={{ display: 'flex' }}>
        {tiles.map((tile) => (
          <FlatTile key={tile} tile={tile} w={m(16)} />
        ))}
      </Box>
    </DoraProvider>
  );
}

/** Every player, with the hand if it was complete but for one tile. */
function Tenpai({ session, result, order }: { session: GameSession; result: HandResult; order: Seat[] }) {
  const m = useMetrics();
  const { t } = useT();
  const st = session.state;
  return (
    <Box sx={{ display: 'grid', gap: `${m(5)}px` }}>
      {order.map((s) => {
        const tenpai = result.tenpai.includes(s);
        const player = st.seats[s];
        return (
          <Box key={s} sx={{ minHeight: m(38), display: 'flex', flexWrap: m.portrait ? 'wrap' : 'nowrap', alignItems: 'center', gap: `${m(3)}px ${m(10)}px` }}>
            <Avatar id={player.avatar} size={m(34)} expression={tenpai ? 'happy' : 'sad'} />
            <Name width={m(96)}>{player.name}</Name>
            <Pill color={tenpai ? JADE : '#b7a3af'} size={10}>
              {t(tenpai ? 'result.tenpai' : 'result.noten')}
            </Pill>
            {tenpai && (
              <Box sx={{ flex: m.portrait ? '1 0 100%' : 1, minWidth: 0 }}>
                <HandRow hand={result.hands[s]} melds={st.hand!.melds[s]} seat={s} max={m(26)} />
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

function Name({ children, width }: { children: ReactNode; width?: number }) {
  const m = useMetrics();
  return <Box sx={{ width, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: m(13), fontWeight: 700 }}>{children}</Box>;
}

function ScoreCard({ avatar, name, score, delta, mine }: { avatar: string; name: string; score: number; delta: number; mine: boolean }) {
  const m = useMetrics();
  return (
    <Box
      sx={{
        minWidth: 0,
        p: `${m(5)}px`,
        display: 'flex',
        alignItems: 'center',
        gap: `${m(6)}px`,
        borderRadius: `${m(14)}px`,
        background: mine ? BLUSH : '#fff',
        fontVariantNumeric: 'tabular-nums',
        lineHeight: 1.15,
        whiteSpace: 'nowrap',
      }}
    >
      <Avatar id={avatar} size={m(32)} expression={delta > 0 ? 'happy' : delta < 0 ? 'sad' : 'neutral'} />
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', fontSize: m(10), fontWeight: 600, color: PLUM_SOFT }}>{name}</Box>
        <Box sx={{ fontSize: m(13), fontWeight: 800 }}>{score.toLocaleString('en')}</Box>
        <Box sx={{ fontSize: m(11), fontWeight: 800, color: delta > 0 ? JADE : delta < 0 ? RED : PLUM_SOFT }}>
          {delta > 0 ? '+' : ''}
          {delta.toLocaleString('en')}
        </Box>
      </Box>
    </Box>
  );
}

/** All seats counterclockwise, starting with the one at the bottom */
export const seatsFrom = (me: Seat): Seat[] => SEATS.map((i) => ((me + i) % 4) as Seat);
