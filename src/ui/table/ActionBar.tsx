/** The decisions other than discarding: win, riichi, calls, pass. */
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import type { TileId } from '../../engine/tiles';
import type { MessageKey } from '../../i18n/en';
import type { HumanPrompt } from '../../session/human';
import { useApp } from '../AppContext';
import { useNow } from '../hooks';
import { useT } from '../i18n';
import { CandyButton, CandySurface } from '../kit/candy';
import { BLUSH, CREAM, CandyName, PLUM, ROSE } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { FlatTile } from '../tiles/FlatTile';
import { tileLabel } from '../tiles/TileFace';

interface Option {
  id: string;
  /** the tiles that the player puts in */
  tiles: TileId[];
  act: () => void;
}

export function ActionBar({ prompt, tileOf, riichi, setRiichi }: { prompt: HumanPrompt; tileOf: (index: number) => TileId; riichi: boolean; setRiichi: (on: boolean) => void }) {
  const m = useMetrics();
  const { t } = useT();
  const { play } = useApp();
  /** a call with several possible sets, being chosen from */
  const [choosing, setChoosing] = useState<string | null>(null);
  useEffect(() => setChoosing(null), [prompt.options]);

  const calls: { name: string; candy: CandyName; options: Option[] }[] = [];
  if (prompt.kind === 'turn') {
    const { ankan, kakan } = prompt.options;
    calls.push({
      name: 'kan',
      candy: 'grape',
      options: [
        ...ankan.map((indices, i) => ({ id: `ankan-${i}`, tiles: indices.map(tileOf), act: () => prompt.resolve({ type: 'ankan', indices }) })),
        ...kakan.map((index, i) => ({ id: `kakan-${i}`, tiles: [tileOf(index)], act: () => prompt.resolve({ type: 'kakan', index }) })),
      ],
    });
  } else {
    for (const [name, candy] of [['pon', 'sky'], ['chi', 'mint'], ['kan', 'grape']] as const) {
      calls.push({
        name,
        candy,
        options: prompt.options[name].map((indices, i) => ({ id: `${name}-${i}`, tiles: indices.map(tileOf), act: () => prompt.resolve({ type: name, indices }) })),
      });
    }
  }
  const button = (id: string, candy: CandyName, title: MessageKey, act: () => void, size = 19) => (
    <CandyButton key={id} candy={candy} size={size} onClick={act} data-testid={`action-${id}`}>
      {t(title)}
    </CandyButton>
  );
  const chosen = calls.find((c) => c.name === choosing)?.options ?? [];
  const called = prompt.kind === 'call' ? prompt.options.tile : undefined;
  const { options } = prompt;

  return (
    <Box sx={{ display: 'grid', justifyItems: 'end', gap: `${m(8)}px` }}>
      {chosen.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: `${m(10)}px` }}>
          {chosen.map((o) => (
            <CandySurface
              key={o.id}
              candy="milk"
              radius={m(12)}
              depth={m(3)}
              onClick={o.act}
              data-testid={`action-${o.id}`}
              aria-label={`${t(`action.${choosing}` as 'action.kan')}: ${o.tiles.map(tileLabel).join(' ')}`}
              sx={{ p: `${m(7)}px`, gap: '1px' }}
            >
              {o.tiles.map((tile) => (
                <FlatTile key={tile} tile={tile} w={m(27)} />
              ))}
              {called !== undefined && <FlatTile tile={called} w={m(27)} outlined style={{ marginLeft: m(5) }} />}
            </CandySurface>
          ))}
        </Box>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: `${m(10)}px` }}>
        {prompt.kind === 'turn' && prompt.options.tsumo && button('tsumo', 'cherry', 'action.tsumo', () => prompt.resolve({ type: 'tsumo' }), 23)}
        {prompt.kind === 'call' && prompt.options.ron && button('ron', 'cherry', 'action.ron', () => prompt.resolve({ type: 'ron' }), 23)}
        {prompt.kind === 'turn' &&
          prompt.options.riichi.length > 0 &&
          button('riichi', riichi ? 'milk' : 'honey', riichi ? 'action.cancelRiichi' : 'action.riichi', () => {
            play('tap');
            setRiichi(!riichi);
          })}
        {!riichi &&
          calls.map(({ name, candy, options }) => {
            if (options.length === 0) return null;
            const title = `action.${name}` as MessageKey;
            if (options.length === 1) return button(options[0].id, candy, title, options[0].act);
            return button(name, candy, title, () => {
              play('tap');
              setChoosing(choosing === name ? null : name);
            });
          })}
        {!riichi && prompt.kind === 'turn' && 'kyuushu' in options && options.kyuushu && button('kyuushu', 'milk', 'action.kyuushu', () => prompt.resolve({ type: 'kyuushu' }))}
        {prompt.kind === 'call' && button('pass', 'milk', 'action.pass', () => prompt.resolve({ type: 'pass' }))}
      </Box>
    </Box>
  );
}

/** Seconds left for a decision. */
export function Countdown({ deadline, total }: { deadline: number; /** seconds */ total: number }) {
  const m = useMetrics();
  const now = useNow(true);
  const left = Math.max(0, (deadline - now) / 1000);
  const share = Math.min(1, left / Math.max(1, total));
  const color = left <= 5 ? '#e5283f' : ROSE;
  return (
    <Box
      role="timer"
      data-testid="countdown"
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: m(36),
        height: m(36),
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        background: CREAM,
        boxShadow: '0 2px 5px rgba(0,0,0,.25)',
        color: left <= 5 ? color : PLUM,
        fontSize: m(16),
        fontWeight: 800,
        fontVariantNumeric: 'tabular-nums',
        '& svg': { position: 'absolute', inset: 0, transform: 'rotate(-90deg)' },
      }}
    >
      <svg viewBox="0 0 36 36" fill="none" strokeWidth="4" strokeLinecap="round">
        <circle cx="18" cy="18" r="16" stroke={BLUSH} />
        <circle cx="18" cy="18" r="16" stroke={color} pathLength="1" strokeDasharray={`${share} 2`} />
      </svg>
      <span style={{ position: 'relative' }}>{Math.ceil(left)}</span>
    </Box>
  );
}
