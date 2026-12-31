/** The character, large. They breathe, greet the player, and answer a tap. */
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { speak } from '../audio/voice';
import type { LineKey } from '../avatars/characters';
import { alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { Bust, SpeechBubble } from '../kit/scenery';

const CHAT: LineKey[] = ['win', 'riichi', 'tsumo', 'ron', 'lose'];
const HELLOS = ['hello.0', 'hello.1', 'hello.2'] as const;

export function CharacterStage({ character, centre }: { character: string; /** share of the width */ centre: number }) {
  const m = useMetrics();
  const { t, character: text } = useT();
  const { settings, play } = useApp();
  const c = text(character);
  const [hello] = useState(() => Math.floor(Math.random() * HELLOS.length));
  // what they are saying: the greeting, one of their lines, or nothing
  const [said, setSaid] = useState<'hello' | LineKey | null>('hello');
  const turn = useRef(0);
  const [hops, setHops] = useState(0);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), 4500);
    return () => clearTimeout(timer);
  }, [said, hops]);

  const talk = () => {
    const line = CHAT[turn.current++ % CHAT.length];
    setSaid(line);
    setHops((n) => n + 1);
    play('tap');
    void speak(character, line);
  };

  // upright, the logo is above the head and the buttons cover the lower part
  const height = m.portrait ? Math.min(m.h * 0.66, m.w * 1.35) : m.h * (m.roomy ? 0.98 : 1.1);
  const top = m.portrait ? m(96) : m.roomy ? m.h - height : 0;
  return (
    <>
      <Box sx={{ position: 'absolute', top, left: `${centre * 100}%`, '@keyframes appear': { from: { opacity: 0 } }, animation: 'appear .35s' }}>
        <Box
          component="button"
          onClick={talk}
          aria-label={c.name}
          data-testid="character"
          sx={{
            all: 'unset',
            display: 'block',
            cursor: 'pointer',
            transform: 'translateX(-50%)',
            WebkitTapHighlightColor: 'transparent',
            '& .breathing': { transformOrigin: '50% 100%', animation: 'breathe 2.6s ease-in-out infinite alternate' },
            '& .hop': { transformOrigin: '50% 100%' },
            '& img': { filter: `drop-shadow(0 ${m(6)}px ${m(14)}px ${alpha(c.accent, 0.35)})` },
            '@keyframes breathe': {
              from: { transform: `translateY(${m(1.5)}px) rotate(-.4deg) scaleY(1)` },
              to: { transform: `translateY(${-m(1.5)}px) rotate(.4deg) scaleY(1.012)` },
            },
            '@keyframes hop': { '35%': { transform: 'scale(1.03)' }, '100%': { transform: 'scale(1)' } },
            '&:focus-visible .hop': { filter: 'drop-shadow(0 0 6px #fff)' },
            '@media (prefers-reduced-motion: reduce)': { '& .breathing': { animation: 'none' } },
          }}
        >
          <div className="hop" key={hops} style={hops ? { animation: 'hop .5s' } : undefined}>
            <div className="breathing">
              <Bust character={character} height={height} softBottom={m.portrait} />
            </div>
          </div>
        </Box>
      </Box>
      {said && (
        <Box
          aria-live="polite"
          sx={{
            position: 'absolute',
            left: `${centre * 100}%`,
            transform: 'translateX(-50%)',
            width: 'max-content',
            maxWidth: m(m.portrait ? 250 : 210),
            pointerEvents: 'none',
            zIndex: 1,
            ...(m.portrait ? { bottom: m(290) } : { bottom: m(m.roomy ? 96 : 78) }),
          }}
        >
          <SpeechBubble key={said + hops}>{said === 'hello' ? t(HELLOS[hello], { name: settings.name || c.name }) : c.lines[said]}</SpeechBubble>
        </Box>
      )}
    </>
  );
}
