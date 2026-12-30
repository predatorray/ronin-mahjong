/** The winning hand with its yaku and value: at the end of a hand, and in the score calculator. */
import { Box } from '@mui/material';
import type { ScoreResult } from '../../engine/yaku';
import type { TileId } from '../../engine/tiles';
import { BLUSH, PLUM_SOFT, ROSE } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { useT } from '../i18n';
import { DoraProvider } from './dora';
import { HandRow, LaidMeld } from './FlatTile';

export function WinDetails({
  hand,
  winTile,
  melds,
  seat,
  score,
  points,
  doraIndicators,
  uraIndicators,
  liable,
}: {
  hand: readonly TileId[];
  winTile: TileId;
  melds: readonly LaidMeld[];
  seat?: number;
  score: ScoreResult;
  points: number;
  doraIndicators: readonly TileId[];
  uraIndicators: readonly TileId[];
  /** who had to pay for the others */
  liable?: string;
}) {
  const m = useMetrics();
  const { t, yaku, limit } = useT();
  const yakuman = score.yakumanMultiplier > 0;
  const lines = score.yaku.map((y) => ({
    id: y.id,
    name: yaku(y.id, y.name),
    value: y.yakuman ? t(y.yakuman > 1 ? 'result.doubleYakuman' : 'result.yakuman') : t('result.han', { n: y.han }),
  }));
  if (!yakuman) {
    for (const id of ['dora', 'aka', 'ura'] as const) if (score[id] > 0) lines.push({ id, name: t(`result.${id}`), value: t('result.han', { n: score[id] }) });
  }
  const large = lines.length <= 8;
  return (
    <Box sx={{ display: 'grid', gap: `${m(large ? 14 : 8)}px` }}>
      {/* the ones under the wall only count after riichi */}
      <DoraProvider indicators={score.ura > 0 ? [...doraIndicators, ...uraIndicators] : [...doraIndicators]}>
        <HandRow hand={hand} win={winTile} melds={melds} seat={seat} max={m(large ? 36 : 29)} />
      </DoraProvider>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: `${m(12)}px` }}>
        <Box
          data-testid="yaku-list"
          sx={{ flex: '1 1 0', minWidth: `min(100%, ${m(260)}px)`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${m(4)}px ${m(8)}px` }}
        >
          {lines.map((l) => (
            <Box
              key={l.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: `${m(4)}px`,
                minWidth: 0,
                minHeight: m(large ? 27 : 23),
                px: `${m(large ? 11 : 8)}px`,
                borderRadius: 99,
                background: BLUSH,
                fontSize: m(large ? 13.5 : 12),
                fontWeight: 700,
                lineHeight: 1.1,
              }}
            >
              <span>{l.name}</span>
              <Box component="span" sx={{ color: ROSE, whiteSpace: 'nowrap' }}>
                {l.value}
              </Box>
            </Box>
          ))}
        </Box>
        <Box data-testid="result-points" sx={{ ml: 'auto', textAlign: 'right', whiteSpace: 'nowrap', lineHeight: 1.15 }}>
          {!yakuman && <Box sx={{ fontSize: m(13), fontWeight: 700 }}>{t('result.hanFu', { han: score.han, fu: score.fu })}</Box>}
          {score.limit && <Box sx={{ fontSize: m(17), fontWeight: 800, color: ROSE, textTransform: 'capitalize' }}>{limit(score.limit)}</Box>}
          <PointsText points={points} size={large ? 36 : 30} />
          {liable && <Box sx={{ fontSize: m(10), fontWeight: 600, color: PLUM_SOFT }}>{t('result.pao', { name: liable })}</Box>}
        </Box>
      </Box>
    </Box>
  );
}

/** What a hand is worth, in large digits. */
export function PointsText({ points, size }: { points: number; size: number }) {
  const m = useMetrics();
  const { t } = useT();
  const n = points.toLocaleString('en');
  const [before, after] = t('result.points', { points: '|' }).split('|');
  return (
    <Box
      sx={{
        fontSize: m(size),
        fontWeight: 900,
        lineHeight: 1.1,
        color: 'transparent',
        background: 'linear-gradient(#ff9a3d, #e8356f)',
        backgroundClip: 'text',
        '& small': { fontSize: '.42em', fontWeight: 800 },
      }}
    >
      {before && <small>{before}</small>}
      {n}
      <small>{after}</small>
    </Box>
  );
}
