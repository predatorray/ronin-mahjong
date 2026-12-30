/** The landscape behind the home page and the standings, and the characters in front of it. */
import { CSSProperties, memo, useMemo } from 'react';
import { Box } from '@mui/material';
import { characterById } from '../avatars/characters';
import { bustUrl } from '../avatars/Avatar';
import { artUrl } from './art';
import { PLUM, alpha } from './colors';
import { useMetrics } from './metrics';

const img = { position: 'absolute', pointerEvents: 'none', userSelect: 'none', maxWidth: 'none' } as const;
const still = '@media (prefers-reduced-motion: reduce)';

/** Fills its (positioned) container with a landscape in the colours of a character. */
export const Scenery = memo(function Scenery({
  character,
  focus = { x: 0.27, y: 0.45 },
  petals = true,
}: {
  character: string;
  /** where the emblem and its rays are centred, as shares of the width and height */
  focus?: { x: number; y: number };
  petals?: boolean;
}) {
  const { w, h } = useMetrics();
  const { bg } = characterById(character);
  // the art is drawn for a landscape window; a portrait one shows the middle of a wider picture
  const s = Math.min(h, w * 1.25);
  const centre = (size: number): CSSProperties => ({ width: size, height: size, left: w * focus.x - size / 2, top: h * focus.y - size / 2 });
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: `linear-gradient(${bg[0]}, ${alpha(bg[1], 0.75)} 62%, ${bg[1]}) #fff`,
        transition: 'background .35s',
        '@keyframes scenery-turn': { to: { transform: 'rotate(360deg)' } },
        '& .rays': { animation: 'scenery-turn 180s linear infinite' },
        '& .emblem': { animation: 'scenery-turn 120s linear infinite reverse' },
        [still]: { '& .rays, & .emblem': { animation: 'none' } },
      }}
    >
      <img className="rays" src={artUrl('art_rays.webp')} alt="" style={{ ...img, ...centre(s * 2.3), opacity: 0.5 }} />
      <img src={artUrl('art_hills.webp')} alt="" style={{ ...img, width: Math.max(w, h * 1.9), left: '50%', bottom: h * 0.07, transform: 'translateX(-50%)' }} />
      <img className="emblem" src={artUrl('art_emblem.webp')} alt="" style={{ ...img, ...centre(s * 1.16), opacity: 0.75 }} />
      <img src={artUrl('art_clouds.webp')} alt="" style={{ ...img, width: Math.max(w, h * 1.7), left: '50%', bottom: 0, transform: 'translateX(-50%)' }} />
      <img src={artUrl('art_branch.webp')} alt="" style={{ ...img, width: Math.min(Math.max(w * 0.5, h * 0.95), w * 1.1), left: -s * 0.03, top: -s * 0.05 }} />
      {petals && <Petals />}
    </Box>
  );
});

/** Falling cherry petals. */
const Petals = memo(function Petals() {
  const petals = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const seconds = 13 + Math.random() * 8;
        return {
          src: artUrl(i % 2 ? 'art_petal1.png' : 'art_petal2.png'),
          size: 9 + Math.random() * 13,
          left: Math.random() * 112,
          seconds,
          // somewhere on their way already
          delay: -Math.random() * seconds,
          spin: 1.5 + Math.random() * 3,
        };
      }),
    [],
  );
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        '@keyframes petal-fall': { from: { transform: 'translate3d(0,-6vh,0)' }, to: { transform: 'translate3d(-16vw,106vh,0)' } },
        '@keyframes petal-turn': { from: { transform: 'rotate(0) rotateY(0)' }, to: { transform: 'rotate(360deg) rotateY(180deg)' } },
        [still]: { display: 'none' },
      }}
    >
      {petals.map((p, i) => (
        <span key={i} style={{ position: 'absolute', top: 0, left: `${p.left}%`, animation: `petal-fall ${p.seconds}s linear ${p.delay}s infinite` }}>
          <img src={p.src} alt="" style={{ display: 'block', width: p.size, animation: `petal-turn ${p.spin * 2}s linear infinite alternate` }} />
        </span>
      ))}
    </Box>
  );
});

/** The pictures end in the middle of a sleeve. */
const SOFT_SIDES = 'linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)';

/** A character from the chest up, cut out. As wide as it needs to be for its height. */
export function Bust({ character, height, softBottom, style }: { character: string; height: number | string; softBottom?: boolean; style?: CSSProperties }) {
  const mask = softBottom ? `${SOFT_SIDES}, linear-gradient(#000 88%, transparent)` : SOFT_SIDES;
  return (
    <img
      src={bustUrl(character)}
      alt=""
      draggable={false}
      style={{ display: 'block', height, width: 'auto', maxWidth: 'none', userSelect: 'none', mask, maskComposite: 'intersect', ...style }}
    />
  );
}

/** What a character says. */
export function SpeechBubble({ children, size = 14, ...rest }: { children: string; size?: number; 'data-testid'?: string }) {
  const m = useMetrics();
  return (
    <Box
      {...rest}
      sx={{
        px: `${m(size * 1.07)}px`,
        py: `${m(size * 0.64)}px`,
        borderRadius: `${m(size * 1.28)}px`,
        background: '#fff',
        border: `${m(2)}px solid #ffb3cc`,
        boxShadow: `0 ${m(3)}px ${m(12)}px ${alpha(PLUM, 0.22)}`,
        color: PLUM,
        fontSize: m(size),
        fontWeight: 800,
        lineHeight: 1.25,
        textAlign: 'center',
        '@keyframes bubble-in': { from: { opacity: 0, transform: 'scale(.6)' } },
        animation: 'bubble-in .3s cubic-bezier(.3,1.5,.6,1)',
        transformOrigin: '50% 100%',
      }}
    >
      {children}
    </Box>
  );
}
