/**
 * Full-table cut-in for the big calls (riichi, ron, tsumo): the caller's portrait slides in over a
 * coloured band with the call in large type. Purely decorative (pointer-events: none).
 */
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import type { Bubble } from '../../session/session';
import type { Seat } from '../../game/types';
import { characterById } from '../avatars/characters';
import { bustUrl } from '../avatars/Avatar';

const BIG: Record<string, { kana: string; en: string }> = {
  riichi: { kana: 'リーチ', en: 'RIICHI' },
  ron: { kana: 'ロン', en: 'RON' },
  tsumo: { kana: 'ツモ', en: 'TSUMO' },
};
const SHOW_MS = 1700;

export function CallCutIn({ bubbles, order, S }: { bubbles: Bubble[]; order: Seat[]; S: number }) {
  const [cur, setCur] = useState<Bubble | null>(null);
  const last = useRef(0);
  const newest = bubbles.filter((b) => b.line && BIG[b.line] && b.id > last.current).sort((a, b) => b.id - a.id)[0];

  useEffect(() => {
    if (!newest) return;
    last.current = newest.id;
    setCur(newest);
    const t = setTimeout(() => setCur((c) => (c?.id === newest.id ? null : c)), SHOW_MS);
    return () => clearTimeout(t);
  }, [newest?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cur?.line) return null;
  const c = characterById(cur.avatar);
  const big = BIG[cur.line];
  const rel = order.indexOf(cur.seat);
  const fromRight = rel === 1 || rel === 2;
  const dir = fromRight ? 1 : -1;
  const portraitH = S * 0.62;

  return (
    <Box
      key={cur.id}
      data-testid="call-cutin"
      data-call={cur.line}
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 5,
        overflow: 'hidden',
        animation: `cutin-fade ${SHOW_MS}ms ease-in-out forwards`,
        '@keyframes cutin-fade': { '0%': { opacity: 0 }, '8%': { opacity: 1 }, '82%': { opacity: 1 }, '100%': { opacity: 0 } },
        '@keyframes cutin-band': { from: { transform: `translateX(${-dir * 100}%) skewY(-6deg)` }, to: { transform: 'translateX(0) skewY(-6deg)' } },
        '@keyframes cutin-girl': {
          '0%': { transform: `translateX(${dir * 40}%)`, opacity: 0 },
          '25%': { transform: `translateX(${-dir * 3}%)`, opacity: 1 },
          '100%': { transform: `translateX(${-dir * 6}%)`, opacity: 1 },
        },
        '@keyframes cutin-text': {
          '0%': { transform: 'scale(2.2)', opacity: 0 },
          '30%': { transform: 'scale(.95)', opacity: 1 },
          '40%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.04)', opacity: 1 },
        },
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: '-10%',
          right: '-10%',
          top: '34%',
          height: '32%',
          background: `linear-gradient(90deg, ${c.accent}ee, ${c.bg[1]}dd 55%, ${c.accent}ee)`,
          boxShadow: `0 0 ${S * 0.04}px ${c.accent}`,
          borderTop: '3px solid rgba(255,255,255,.85)',
          borderBottom: '3px solid rgba(255,255,255,.85)',
          animation: 'cutin-band .28s cubic-bezier(.2,.9,.3,1.2) forwards',
        }}
      />
      <Box
        component="img"
        src={bustUrl(c.id)}
        alt=""
        sx={{
          position: 'absolute',
          bottom: '22%',
          [fromRight ? 'right' : 'left']: '-2%',
          height: portraitH,
          filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.45))',
          maskImage: 'linear-gradient(to bottom, #000 72%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000 72%, transparent 100%)',
          animation: `cutin-girl ${SHOW_MS}ms cubic-bezier(.2,.9,.3,1) forwards`,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: '36%',
          height: '28%',
          [fromRight ? 'left' : 'right']: '6%',
          width: '52%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          textAlign: 'center',
          animation: 'cutin-text .5s ease-out forwards',
        }}
      >
        <Box
          sx={{
            fontSize: S * 0.11,
            fontWeight: 900,
            lineHeight: 1,
            fontFamily: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif',
            letterSpacing: S * 0.004,
            WebkitTextStroke: `${Math.max(2, S * 0.004)}px ${c.accent}`,
            textShadow: `0 0 ${S * 0.02}px rgba(0,0,0,.5), 0 ${S * 0.006}px 0 rgba(0,0,0,.35)`,
          }}
        >
          {big.kana}
        </Box>
        <Box sx={{ fontSize: S * 0.026, fontWeight: 800, letterSpacing: S * 0.008, mt: 0.5, textShadow: '0 1px 4px rgba(0,0,0,.6)' }}>
          {big.en}
        </Box>
        <Box sx={{ fontSize: S * 0.024, fontWeight: 700, mt: 0.5, opacity: 0.95, textShadow: '0 1px 4px rgba(0,0,0,.6)' }}>
          {c.voice[cur.line]}
        </Box>
      </Box>
    </Box>
  );
}
