/** The end of the game: the winner celebrates next to the standings. */
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import HomeRounded from '@mui/icons-material/HomeRounded';
import type { FinalStanding } from '../../game/types';
import type { GameSession } from '../../session/session';
import { useApp } from '../AppContext';
import { speak } from '../audio/voice';
import { Avatar } from '../avatars/Avatar';
import { useT } from '../i18n';
import { CandyButton } from '../kit/candy';
import { CREAM, GOLD, JADE, PLUM, PLUM_SOFT, alpha } from '../kit/colors';
import { safe, useMetrics } from '../kit/metrics';
import { Bust, Scenery, SpeechBubble } from '../kit/scenery';

export function FinalView({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t, character } = useT();
  const { leave } = useApp();
  const st = session.state;
  const final = st.final!;
  const winner = character(st.seats[final[0].seat].avatar);
  const [talking, setTalking] = useState<number | null>(null);

  // the winner has the first word, the last one answers
  useEffect(() => {
    let live = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const say = async (seat: number, line: 'win' | 'lose') => {
      const ms = await speak(st.seats[seat].avatar, line);
      if (!live || ms <= 0) return;
      setTalking(seat);
      await wait(ms);
      if (live) setTalking(null);
    };
    void (async () => {
      await wait(500);
      if (live) await say(final[0].seat, 'win');
      await wait(350);
      if (live) await say(final[3].seat, 'lose');
    })();
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Box data-testid="final-dialog" sx={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden', '@keyframes final-in': { from: { opacity: 0 } }, animation: 'final-in .3s ease-out' }}>
      <Scenery character={winner.id} focus={m.portrait ? { x: 0.5, y: 0.25 } : undefined} />
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: m.portrait ? 'column' : 'row' }}>
        <Box sx={{ position: 'relative', flexShrink: 0, ...(m.portrait ? { height: '42%' } : { width: '44%' }) }}>
          <Box
            sx={{
              position: 'absolute',
              left: '50%',
              ...(m.roomy && !m.portrait ? { bottom: 0 } : { top: m.portrait ? '3%' : 0 }),
              transform: 'translateX(-50%)',
              '@keyframes winner-up': { from: { transform: 'translateX(-50%) scale(.92)' } },
              animation: 'winner-up .6s cubic-bezier(.2,1.4,.4,1)',
              transformOrigin: '50% 100%',
            }}
          >
            <Bust character={winner.id} height={m.h * (m.portrait ? 0.43 : m.roomy ? 0.92 : 1.08)} softBottom={m.portrait} />
          </Box>
          <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: m(m.portrait ? 10 : 22), px: `${m(12)}px`, display: 'grid', justifyItems: 'center' }}>
            <SpeechBubble>{winner.lines.win}</SpeechBubble>
          </Box>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', display: 'grid', alignItems: 'safe center', justifyItems: 'center', pl: `${m(m.portrait ? 12 : 0)}px`, pr: safe.right(m(12)), pt: `${m(8)}px`, pb: safe.bottom(m(10)) }}>
          <Box sx={{ width: '100%', maxWidth: m(400), display: 'grid', justifyItems: 'center', gap: `${m(8)}px` }}>
            <Box component="h2" sx={{ m: 0, fontSize: m(28), fontWeight: 900, lineHeight: 1.2, color: winner.accent, textShadow: `0 ${m(2)}px 0 #fff` }}>
              {t('final.title')}
            </Box>
            {final.map((f, i) => (
              <Row key={f.seat} session={session} standing={f} delay={i * 0.1} accent={winner.accent} talking={talking === f.seat} />
            ))}
            <Box sx={{ fontSize: m(11), fontWeight: 600, textAlign: 'center', opacity: 0.8 }}>
              {t('final.caption', { n: st.history.length, uma: st.rules.uma.map((u) => (u > 0 ? `+${u}` : u)).join('/') })}
            </Box>
            <CandyButton size={18} icon={HomeRounded} onClick={leave} data-testid="final-home">
              {t('final.home')}
            </CandyButton>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function Row({ session, standing: f, delay, accent, talking }: { session: GameSession; standing: FinalStanding; delay: number; accent: string; talking: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  const player = session.state.seats[f.seat];
  const first = f.rank === 1;
  const mine = session.mySeats().includes(f.seat);
  return (
    <Box
      data-testid={`final-rank-${f.rank}`}
      sx={{
        boxSizing: 'border-box',
        width: '100%',
        px: `${m(12)}px`,
        py: `${m(4)}px`,
        display: 'flex',
        alignItems: 'center',
        gap: `${m(10)}px`,
        borderRadius: `${m(18)}px`,
        border: `${m(2)}px solid ${mine ? accent : '#fff'}`,
        background: first ? CREAM : alpha(CREAM, 0.9),
        boxShadow: `0 ${m(3)}px ${m(10)}px ${alpha(accent, 0.25)}`,
        color: PLUM,
        '@keyframes row-in': { from: { transform: `translateX(${m.w * 0.5}px)` } },
        animation: `row-in .5s cubic-bezier(.2,1.2,.4,1) ${delay}s backwards`,
        '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
      }}
    >
      <Box sx={{ position: 'relative', width: m(32), height: m(32), flexShrink: 0, display: 'grid', placeItems: 'center' }}>
        {first && (
          <svg viewBox="0 0 32 32" fill={GOLD} style={{ position: 'absolute', inset: 0 }} aria-hidden>
            <path d="M3 9l6.5 5L16 5l6.5 9L29 9l-3 16.5a2 2 0 0 1-2 1.5H8a2 2 0 0 1-2-1.5z" />
          </svg>
        )}
        <Box
          component="span"
          sx={{ position: 'relative', top: first ? m(3) : 0, fontSize: m(first ? 15 : 22), fontWeight: 900, lineHeight: 1, color: first ? '#fff' : PLUM_SOFT, textShadow: first ? '0 1px 0 #a86400' : undefined }}
        >
          {f.rank}
        </Box>
      </Box>
      <Box sx={{ borderRadius: '50%', border: `${m(2.5)}px solid ${first ? GOLD : '#fff'}` }}>
        <Avatar id={player.avatar} size={m(first ? 46 : 38)} expression={first ? 'happy' : f.rank === 4 ? 'sad' : 'neutral'} talking={talking} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, lineHeight: 1.2 }}>
        <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: m(15), fontWeight: 800 }}>{player.name}</Box>
        <Box sx={{ fontSize: m(12), fontWeight: 600, color: PLUM_SOFT }}>{t('final.points', { n: f.score.toLocaleString('en') })}</Box>
      </Box>
      <Box sx={{ fontSize: m(20), fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: f.points >= 0 ? JADE : '#d23b52' }}>
        {f.points > 0 ? '+' : ''}
        {f.points.toFixed(1)}
      </Box>
    </Box>
  );
}
