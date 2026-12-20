/**
 * Parametric anime-style portrait (original art, drawn in SVG; viewBox 200x200).
 */
import { memo, useId } from 'react';
import { Character, Expression, HairStyle, characterById } from './characters';

const mirror = (d: string) =>
  d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)} ${y}`);

const BACK_HAIR: Record<HairStyle, string> = {
  long: 'M50 84 C42 140 38 186 42 200 L158 200 C162 186 158 140 150 84 C148 44 126 28 100 28 C74 28 52 44 50 84 Z',
  hime: 'M52 80 L48 200 L152 200 L148 80 C146 42 126 28 100 28 C74 28 54 42 52 80 Z',
  wavy: 'M50 84 C40 120 52 140 40 165 C34 185 46 200 50 200 L150 200 C154 200 166 185 160 165 C148 140 160 120 150 84 C148 44 126 28 100 28 C74 28 52 44 50 84 Z',
  bob: 'M54 84 C50 112 52 136 62 146 L138 146 C148 136 150 112 146 84 C144 44 124 30 100 30 C76 30 56 44 54 84 Z',
  short: 'M56 86 C54 110 58 124 64 128 L136 128 C142 124 146 110 144 86 C142 44 124 30 100 30 C76 30 58 44 56 86 Z',
  ponytail: 'M56 86 C54 110 58 124 64 128 L136 128 C142 124 146 110 144 86 C142 44 124 30 100 30 C76 30 58 44 56 86 Z',
  twintails: 'M56 86 C54 110 58 124 64 128 L136 128 C142 124 146 110 144 86 C142 44 124 30 100 30 C76 30 58 44 56 86 Z',
  sidetail: 'M54 84 C50 112 52 136 62 146 L138 146 C148 136 150 112 146 84 C144 44 124 30 100 30 C76 30 56 44 54 84 Z',
};

const TAILS: Partial<Record<HairStyle, string[]>> = {
  ponytail: ['M126 42 C172 36 182 92 172 140 C166 168 152 190 140 198 C152 160 158 118 138 66 Z'],
  twintails: [
    'M62 56 C28 66 20 120 28 172 C31 188 40 196 46 194 C38 152 44 102 66 74 Z',
    mirror('M62 56 C28 66 20 120 28 172 C31 188 40 196 46 194 C38 152 44 102 66 74 Z'),
  ],
  sidetail: ['M66 58 C28 64 22 112 32 152 C36 172 48 184 54 180 C44 142 50 100 72 76 Z'],
};

const BANGS: Record<'spiky' | 'blunt' | 'swept', string> = {
  spiky: 'M56 92 C52 52 72 34 100 34 C128 34 148 52 144 92 L138 78 L134 90 L124 70 L114 88 L104 68 L94 88 L84 70 L74 88 L66 78 L62 92 Z',
  blunt: 'M58 86 C56 48 76 34 100 34 C124 34 144 48 142 86 L58 86 Z',
  swept: 'M56 92 C52 50 74 32 104 34 C130 36 148 54 144 92 C138 76 124 66 110 62 C100 72 84 82 68 98 Z',
};

const SIDE_LOCK = 'M60 80 C55 108 57 130 63 146 C67 128 67 104 70 84 Z';
const HIME_LOCK = 'M58 82 L55 144 L69 144 L67 86 Z';

const FACE = 'M60 88 C60 60 78 44 100 44 C122 44 140 60 140 88 C140 112 128 132 112 143 C106 148 94 148 88 143 C72 132 60 112 60 88 Z';
const BODY = 'M26 200 C30 174 58 162 86 158 L114 158 C142 162 170 174 174 200 Z';

function bangsFor(style: HairStyle) {
  if (style === 'hime') return BANGS.blunt;
  if (style === 'bob' || style === 'short' || style === 'sidetail') return BANGS.swept;
  return BANGS.spiky;
}

function Eye({ x, flip, c, gid, expr, side }: { x: number; flip: boolean; c: Character; gid: string; expr: Expression; side: 'l' | 'r' }) {
  const y = 101;
  const closed = expr === 'happy' || (expr === 'wink' && side === 'r');
  const t = `translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`;
  const lash = '#2a1f2a';
  if (closed) {
    return (
      <g transform={t}>
        <path d="M-11 2 Q0 -9 11 1" fill="none" stroke={lash} strokeWidth={3.2} strokeLinecap="round" />
        <path d="M-11 2 L-14 0" stroke={lash} strokeWidth={2.5} strokeLinecap="round" />
      </g>
    );
  }
  const irisR = expr === 'surprised' ? 6 : 8;
  return (
    <g transform={t}>
      <ellipse cx={0} cy={1} rx={10.5} ry={12} fill="#ffffff" />
      <ellipse cx={0} cy={2} rx={irisR} ry={irisR * 1.3} fill={`url(#${gid})`} />
      <ellipse cx={0} cy={3} rx={irisR * 0.5} ry={irisR * 0.68} fill={c.hairShade === '#aab8d0' ? '#1e3060' : '#24131c'} opacity={0.85} />
      <circle cx={-3} cy={-3} r={expr === 'sad' ? 2.2 : 3.2} fill="#fff" />
      <circle cx={3.5} cy={6} r={1.6} fill="#fff" opacity={0.9} />
      {expr === 'smug' && <path d="M-12 -10 L12 -10 L12 -1 Q0 -5 -12 -2 Z" fill={c.skin} />}
      <path
        d={expr === 'smug' ? 'M-12 -2 Q-1 -6 11 -1' : 'M-12 -6 Q-2 -14 11 -8'}
        fill="none"
        stroke={lash}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
      <path d={expr === 'smug' ? 'M-12 -2 L-15 1' : 'M-12 -6 L-16 -2'} stroke={lash} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-6 13 Q0 14.5 6 13" stroke={lash} strokeWidth={1} opacity={0.5} fill="none" />
    </g>
  );
}

function Brows({ c, expr }: { c: Character; expr: Expression }) {
  const up = expr === 'surprised' ? -4 : 0;
  const left = expr === 'sad' ? `M72 ${83 + up} Q82 ${82 + up} 90 ${78 + up}` : `M72 ${82 + up} Q81 ${78 + up} 90 ${81 + up}`;
  return (
    <g stroke={c.hairShade} strokeWidth={2.4} strokeLinecap="round" fill="none">
      <path d={left} />
      <path d={mirror(left)} />
    </g>
  );
}

function Mouth({ expr }: { expr: Expression }) {
  const col = '#b5485a';
  switch (expr) {
    case 'happy':
    case 'wink':
      return (
        <g>
          <path d="M92 124 Q100 137 108 124 Z" fill={col} />
          <ellipse cx={100} cy={131} rx={3.5} ry={2} fill="#ff9fae" />
        </g>
      );
    case 'sad':
      return <path d="M94 130 Q100 125 106 130" stroke={col} strokeWidth={2} fill="none" strokeLinecap="round" />;
    case 'surprised':
      return <ellipse cx={100} cy={129} rx={3.6} ry={4.6} fill={col} />;
    case 'smug':
      return <path d="M92 125 Q96 130 100 125 Q104 130 108 125" stroke={col} strokeWidth={2} fill="none" strokeLinecap="round" />;
    default:
      return <path d="M94 126 Q100 131 106 126" stroke={col} strokeWidth={2} fill="none" strokeLinecap="round" />;
  }
}

function Outfit({ c }: { c: Character }) {
  const { outfitColor: oc, outfitAccent: ac } = c;
  switch (c.outfit) {
    case 'offshoulder':
      return (
        <g>
          <path d={BODY} fill={c.skin} />
          <path d="M80 170 Q90 174 97 171 M103 171 Q110 174 120 170" stroke="#e2b29a" strokeWidth={1.4} fill="none" />
          <path d="M24 200 C26 186 40 178 56 176 C82 186 118 186 144 176 C160 178 174 186 176 200 Z" fill={oc} />
          <path d="M56 176 C82 186 118 186 144 176" stroke={ac} strokeWidth={4} fill="none" />
          <path d="M64 186 L66 200 M84 190 L85 200 M116 190 L115 200 M136 186 L134 200" stroke="#e6dccb" strokeWidth={1.5} />
        </g>
      );
    case 'qipao':
      return (
        <g>
          <path d={BODY} fill={oc} />
          <path d="M86 142 L114 142 L116 160 L84 160 Z" fill={oc} stroke={ac} strokeWidth={2} />
          <path d="M100 160 C112 166 126 170 140 172" stroke={ac} strokeWidth={2.5} fill="none" />
          <circle cx={116} cy={166} r={2.6} fill={ac} />
          <circle cx={130} cy={170} r={2.6} fill={ac} />
          <path d="M40 186 Q60 178 70 190 M150 182 Q140 192 160 196" stroke={ac} strokeWidth={1.5} fill="none" opacity={0.7} />
        </g>
      );
    case 'idol':
      return (
        <g>
          <path d={BODY} fill={oc} />
          {[70, 82, 94, 106, 118, 130].map((x) => (
            <circle key={x} cx={x} cy={163 + Math.abs(100 - x) / 6} r={7} fill={ac} />
          ))}
          <path d="M88 178 L100 184 L88 192 Z M112 178 L100 184 L112 192 Z" fill="#ffd34d" />
          <circle cx={100} cy={184} r={4} fill="#ffb800" />
        </g>
      );
    case 'sailor':
      return (
        <g>
          <path d={BODY} fill={oc} />
          <path d="M70 158 L100 196 L130 158 L156 170 L100 200 L44 170 Z" fill={ac} />
          <path d="M52 170 L100 196 L148 170" stroke={oc} strokeWidth={2} fill="none" />
          <path d="M92 186 L108 186 L100 200 Z" fill="#d6283b" />
        </g>
      );
    default: {
      // kimono / yukata / miko / ronin: crossed collar
      const under = c.outfit === 'ronin' ? '#f2ede0' : ac;
      return (
        <g>
          <path d={BODY} fill={oc} />
          <path d="M84 157 L104 200 L116 200 L93 157 Z" fill={under} />
          <path d="M116 157 L98 192 L104 200 L125 157 Z" fill={under} />
          {c.outfit === 'kimono' &&
            [
              [48, 186],
              [140, 182],
              [160, 194],
              [62, 198],
            ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={4} fill={ac} opacity={0.8} />)}
          {c.outfit === 'yukata' && <path d="M40 184 Q56 176 66 188 M136 180 Q150 190 164 184" stroke={ac} strokeWidth={3} fill="none" opacity={0.8} />}
          {c.outfit === 'miko' && <path d="M60 176 Q70 186 64 200 M140 176 Q130 186 136 200" stroke={ac} strokeWidth={4} fill="none" />}
          {c.outfit === 'ronin' && <path d="M34 190 C48 172 66 166 80 166 M166 190 C152 172 134 166 120 166" stroke="#121421" strokeWidth={6} fill="none" />}
        </g>
      );
    }
  }
}

function Accessories({ c, layer }: { c: Character; layer: 'back' | 'front' }) {
  return (
    <g>
      {c.accessories.map((a) => {
        if (layer === 'back' && a === 'foxears') {
          return (
            <g key={a}>
              <path d="M60 56 L54 10 L90 38 Z" fill={c.hair} />
              <path d="M64 48 L60 22 L80 38 Z" fill="#fff3e6" />
              <path d={mirror('M60 56 L54 10 L90 38 Z')} fill={c.hair} />
              <path d={mirror('M64 48 L60 22 L80 38 Z')} fill="#fff3e6" />
            </g>
          );
        }
        if (layer !== 'front') return null;
        switch (a) {
          case 'kanzashi':
            return (
              <g key={a} transform="translate(138 50)">
                {[0, 72, 144, 216, 288].map((r) => (
                  <ellipse key={r} cx={0} cy={-7} rx={5} ry={7} fill="#ff9fc0" transform={`rotate(${r})`} />
                ))}
                <circle r={3.5} fill="#ffd34d" />
                <path d="M4 6 L10 30 M8 4 L16 26" stroke="#d4a017" strokeWidth={1.2} />
                <circle cx={10} cy={31} r={2.4} fill="#e33a6a" />
                <circle cx={16} cy={27} r={2.4} fill="#e33a6a" />
              </g>
            );
          case 'snowflake':
            return (
              <g key={a} transform="translate(64 52)" stroke="#7fb0ff" strokeWidth={2.2} strokeLinecap="round">
                {[0, 60, 120].map((r) => (
                  <line key={r} x1={-9} y1={0} x2={9} y2={0} transform={`rotate(${r})`} />
                ))}
                <circle r={2.5} fill="#fff" />
              </g>
            );
          case 'hachimaki':
            return (
              <g key={a}>
                <path d="M55 70 C80 60 120 60 145 70 L145 79 C120 70 80 70 55 79 Z" fill="#c8242b" />
                <path d="M144 70 L176 60 L170 74 Z M144 76 L172 86 L160 92 Z" fill="#c8242b" />
                <circle cx={100} cy={70} r={5} fill="#fff" />
                <circle cx={100} cy={70} r={3} fill="#c8242b" />
              </g>
            );
          case 'star':
            return (
              <path
                key={a}
                d="M140 40 L144 50 L155 51 L147 58 L150 69 L140 63 L130 69 L133 58 L125 51 L136 50 Z"
                fill="#ffd34d"
                stroke="#e39b00"
                strokeWidth={1.5}
              />
            );
          case 'glasses':
            return (
              <g key={a} fill="none" stroke="#3b2752" strokeWidth={2}>
                <rect x={68} y={90} width={28} height={22} rx={7} />
                <rect x={104} y={90} width={28} height={22} rx={7} />
                <path d="M96 99 Q100 96 104 99" />
              </g>
            );
          case 'ribbon':
            return (
              <g key={a} transform="translate(64 40)">
                <path d="M0 0 L-22 -12 L-20 12 Z M0 0 L22 -12 L20 12 Z" fill={c.outfitAccent} />
                <circle r={5} fill="#e35d7a" />
              </g>
            );
          case 'clip':
            return (
              <g key={a} stroke="#ffd34d" strokeWidth={3} strokeLinecap="round">
                <line x1={124} y1={56} x2={140} y2={66} />
                <line x1={128} y1={66} x2={142} y2={58} />
              </g>
            );
          default:
            return null;
        }
      })}
    </g>
  );
}

export const Avatar = memo(function Avatar({
  id,
  expression = 'neutral',
  size = 96,
  title,
}: {
  id: string;
  expression?: Expression;
  size?: number;
  title?: string;
}) {
  const c = characterById(id);
  const uid = useId().replace(/:/g, '');
  const gid = `eye${uid}`;
  const bg = `bg${uid}`;
  const clip = `clip${uid}`;
  const style = c.style;
  return (
    <svg
      viewBox="18 14 164 164"
      width={size}
      height={size}
      role="img"
      aria-label={title ?? c.name}
      data-avatar={c.id}
      data-expression={expression}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1020" />
          <stop offset="0.45" stopColor={c.eyes} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.9} />
        </linearGradient>
        <radialGradient id={bg} cx="0.5" cy="0.35" r="0.8">
          <stop offset="0" stopColor={c.bg[0]} />
          <stop offset="1" stopColor={c.bg[1]} />
        </radialGradient>
        <clipPath id={clip}>
          <circle cx={100} cy={100} r={100} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width={200} height={200} fill={`url(#${bg})`} />
        {(TAILS[style] ?? []).map((d, i) => (
          <path key={i} d={d} fill={c.hairShade} />
        ))}
        <path d={BACK_HAIR[style]} fill={c.hairShade} />
        <Accessories c={c} layer="back" />
        <path d="M90 134 L90 162 L110 162 L110 134 Z" fill={c.skin} />
        <ellipse cx={100} cy={140} rx={13} ry={5} fill="#e9b9a3" opacity={0.7} />
        <Outfit c={c} />
        <path d={FACE} fill={c.skin} stroke="#e8b9a0" strokeWidth={1} />
        <ellipse cx={77} cy={117} rx={9} ry={4} fill="#ff8a9a" opacity={expression === 'happy' || expression === 'wink' ? 0.6 : 0.38} />
        <ellipse cx={123} cy={117} rx={9} ry={4} fill="#ff8a9a" opacity={expression === 'happy' || expression === 'wink' ? 0.6 : 0.38} />
        <Brows c={c} expr={expression} />
        <Eye x={82} flip={false} c={c} gid={gid} expr={expression} side="l" />
        <Eye x={118} flip c={c} gid={gid} expr={expression} side="r" />
        {expression === 'sad' && <path d="M126 112 Q123 119 126 121 Q129 119 126 112 Z" fill="#8fd0ff" />}
        <path d="M100 111 L98.6 115" stroke="#dca089" strokeWidth={1.5} strokeLinecap="round" />
        <Mouth expr={expression} />
        {(style === 'long' || style === 'wavy' || style === 'ponytail' || style === 'twintails') && (
          <>
            <path d={SIDE_LOCK} fill={c.hair} />
            <path d={mirror(SIDE_LOCK)} fill={c.hair} />
          </>
        )}
        {style === 'hime' && (
          <>
            <path d={HIME_LOCK} fill={c.hair} />
            <path d={mirror(HIME_LOCK)} fill={c.hair} />
          </>
        )}
        <path d={bangsFor(style)} fill={c.hair} />
        <path d="M78 46 Q96 38 116 44" stroke="#ffffff" strokeWidth={3} opacity={0.35} fill="none" strokeLinecap="round" />
        <Accessories c={c} layer="front" />
      </g>
    </svg>
  );
});
