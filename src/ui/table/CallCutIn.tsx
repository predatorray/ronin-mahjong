/** Riichi, ron and tsumo: the character rushes across the screen. */
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import type { Bubble } from '../../session/session';
import type { MessageKey } from '../../i18n/en';
import { useT } from '../i18n';
import { alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { Bust } from '../kit/scenery';

export const BIG_CALLS: ReadonlySet<string> = new Set(['riichi', 'ron', 'tsumo']);
const SHOW_MS = 1600;

/** The big calls one after the other, as several players can win on the same tile. */
export function useCutIns(bubbles: Bubble[]): Bubble | null {
  const [queue, setQueue] = useState<Bubble[]>([]);
  const last = useRef(0);
  useEffect(() => {
    const fresh = bubbles.filter((b) => b.line && BIG_CALLS.has(b.line) && b.id > last.current).sort((a, b) => a.id - b.id);
    if (fresh.length === 0) return;
    last.current = fresh[fresh.length - 1].id;
    setQueue((q) => [...q, ...fresh]);
  }, [bubbles]);
  const current = queue[0] ?? null;
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS);
    return () => clearTimeout(timer);
  }, [current]);
  return current;
}

export function CallCutIn({ call, fromLeft }: { call: Bubble; fromLeft: boolean }) {
  const m = useMetrics();
  const { t, character } = useT();
  const c = character(call.avatar);
  const band = m.portrait ? m.w * 0.42 : m.h * 0.46;
  return (
    <Box
      key={call.id}
      data-testid="call-cutin"
      data-call={call.line}
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 6,
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        pointerEvents: 'none',
        '@keyframes cutin-in': { from: { opacity: 0, transform: `translateX(${fromLeft ? '-' : ''}60%)` } },
        '@keyframes cutin-out': { to: { opacity: 0 } },
        animation: `cutin-in .32s cubic-bezier(.2,1.1,.4,1), cutin-out .2s ease-in ${SHOW_MS - 220}ms forwards`,
      }}
    >
      <Box
        sx={{
          width: '110vw',
          height: band,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: `${m(6)}px`,
          transform: 'rotate(-3deg)',
          borderBlock: `${m(3)}px solid rgba(255,255,255,.85)`,
          background: `linear-gradient(90deg, ${alpha(c.accent, 0)}, ${c.accent} 18%, ${c.bg[1]} 60%, ${alpha(c.bg[1], 0)})`,
        }}
      >
        <Box sx={{ height: '100%', overflow: 'hidden' }}>
          <Bust character={c.id} height={band * (m.portrait ? 1.5 : 1.75)} />
        </Box>
        <Box sx={{ whiteSpace: 'nowrap', color: '#fff' }}>
          <Box
            sx={{
              fontSize: m(m.portrait ? 37 : 58),
              fontWeight: 900,
              lineHeight: 1.05,
              filter: `drop-shadow(${m(2.5)}px ${m(2.5)}px 0 ${c.accent}) drop-shadow(0 ${m(3)}px ${m(5)}px rgba(0,0,0,.35))`,
              '& span': { background: 'linear-gradient(#fff 25%, #ffe49b)', backgroundClip: 'text', color: 'transparent' },
            }}
          >
            <span>
              {t(`action.${call.line}` as MessageKey)}
              {call.line === 'riichi' && '!'}
            </span>
          </Box>
          <Box sx={{ maxWidth: m(m.portrait ? 160 : 420), overflow: 'hidden', textOverflow: 'ellipsis', fontSize: m(m.portrait ? 14 : 17), fontWeight: 800, textShadow: '0 1px 4px rgba(0,0,0,.45)' }}>{call.text}</Box>
        </Box>
      </Box>
    </Box>
  );
}
