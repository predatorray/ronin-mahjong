/**
 * Character portraits: painted anime-style art (public/characters/<id>/), one face crop per
 * expression plus talking ("half") and blink frames, and a transparent bust for call cut-ins.
 */
import { memo, useEffect, useState } from 'react';
import { Expression, characterById } from './characters';

type Frame = Expression | 'blink' | 'half';
const FRAMES: Frame[] = ['neutral', 'happy', 'wink', 'sad', 'surprised', 'smug', 'blink', 'half'];

const base = () => import.meta.env.BASE_URL ?? './';
export const frameUrl = (id: string, f: Frame) => `${base()}characters/${characterById(id).id}/${f}.webp`;
export const bustUrl = (id: string) => `${base()}characters/${characterById(id).id}/bust.webp`;

const preloaded = new Set<string>();
/** Fetch every frame of a character once so expression changes never flash. */
export function preloadCharacter(id: string) {
  const cid = characterById(id).id;
  if (preloaded.has(cid) || typeof Image === 'undefined') return;
  preloaded.add(cid);
  for (const f of FRAMES) new Image().src = frameUrl(cid, f);
  new Image().src = bustUrl(cid);
}

/** Mouth flaps while talking: neutral → half → open (happy) → half … */
const TALK = ['half', 'happy', 'half', 'neutral', 'happy', 'half'] as const;

export const Avatar = memo(function Avatar({
  id,
  size = 96,
  expression = 'neutral',
  talking = false,
  idle = false,
  square = false,
}: {
  id: string;
  size?: number;
  expression?: Expression;
  /** animate the mouth (while a voice line plays) */
  talking?: boolean;
  /** blink now and then */
  idle?: boolean;
  /** fill a square instead of a circle, for frames that clip their own shape */
  square?: boolean;
}) {
  const c = characterById(id);
  const [tick, setTick] = useState(0);
  const [blink, setBlink] = useState(false);

  useEffect(() => preloadCharacter(c.id), [c.id]);

  useEffect(() => {
    if (!talking) return;
    const t = setInterval(() => setTick((n) => n + 1), 95);
    return () => clearInterval(t);
  }, [talking]);

  useEffect(() => {
    if (!idle) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        setBlink(true);
        timer = setTimeout(() => {
          setBlink(false);
          next();
        }, 140);
      }, 2400 + Math.random() * 3600);
    };
    next();
    return () => clearTimeout(timer);
  }, [idle]);

  let frame: Frame = expression;
  if (talking) frame = TALK[tick % TALK.length];
  else if (blink && expression === 'neutral') frame = 'blink';

  return (
    <div
      data-avatar={c.id}
      data-expression={expression}
      data-talking={talking || undefined}
      role="img"
      aria-label={`${c.name} (${expression})`}
      style={{
        width: size,
        height: size,
        borderRadius: square ? 0 : '50%',
        overflow: 'hidden',
        flexShrink: 0,
        background: `radial-gradient(circle at 50% 30%, ${c.bg[0]}, ${c.bg[1]})`,
      }}
    >
      <img
        src={frameUrl(c.id, frame)}
        alt=""
        draggable={false}
        width={size}
        height={size}
        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', userSelect: 'none' }}
      />
    </div>
  );
});
