import { Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import { GameSession } from '../../session/session';
import { HumanPrompt } from '../../session/human';
import { Seat } from '../../game/types';
import { TileId } from '../../engine/tiles';
import { useNow } from '../hooks';
import { Tile } from './Tile';
import { tileLabel } from '../tiles/TileFace';
import { useT } from '../i18n';

function TileRow({ tiles, w }: { tiles: TileId[]; w: number }) {
  return (
    <Box sx={{ display: 'inline-flex', gap: '1px', ml: 0.5, verticalAlign: 'middle' }}>
      {tiles.map((t, i) => (
        <Tile key={i} tile={t} w={w} />
      ))}
    </Box>
  );
}

export function ActionBar({
  session,
  seat,
  prompt,
  riichiMode,
  setRiichiMode,
  S,
  bottom,
}: {
  session: GameSession;
  seat: Seat;
  prompt: HumanPrompt | null;
  riichiMode: boolean;
  setRiichiMode: (b: boolean) => void;
  S: number;
  /** distance from the bottom of the screen (px) */
  bottom?: number;
}) {
  const now = useNow(!!prompt?.deadline);
  const { t } = useT();
  if (!prompt) return null;
  const h = session.state.hand!;
  const faces = session.client.facesFor(seat);
  const tw = Math.max(16, S * 0.026);
  const tileOf = (i: number) => (h.faces[i] ?? faces(i)) as TileId;
  const total = prompt.deadline ? (prompt.kind === 'turn' ? session.state.rules.turnSeconds : session.state.rules.callSeconds) * 1000 : 0;
  const left = prompt.deadline ? Math.max(0, prompt.deadline - now) : 0;

  const buttons: React.ReactNode[] = [];
  let hint = '';
  if (prompt.kind === 'turn') {
    const o = prompt.options;
    hint = riichiMode ? t('action.hintRiichi') : t('action.hintTurn');
    if (o.tsumo)
      buttons.push(
        <Button key="tsumo" color="success" variant="contained" onClick={() => prompt.resolve({ type: 'tsumo' })} data-testid="action-tsumo">
          {t('action.tsumo')}
        </Button>,
      );
    if (o.riichi.length > 0)
      buttons.push(
        <Button key="riichi" color="secondary" variant={riichiMode ? 'outlined' : 'contained'} onClick={() => setRiichiMode(!riichiMode)} data-testid="action-riichi">
          {riichiMode ? t('action.cancelRiichi') : t('action.riichi')}
        </Button>,
      );
    o.ankan.forEach((g, i) =>
      buttons.push(
        <Button key={`ankan${i}`} variant="contained" onClick={() => prompt.resolve({ type: 'ankan', indices: g })} data-testid={`action-ankan-${i}`}>
          {t('action.kan')} <TileRow tiles={[tileOf(g[0])]} w={tw} />
        </Button>,
      ),
    );
    o.kakan.forEach((idx, i) =>
      buttons.push(
        <Button key={`kakan${i}`} variant="contained" onClick={() => prompt.resolve({ type: 'kakan', index: idx })} data-testid={`action-kakan-${i}`}>
          {t('action.kan')} <TileRow tiles={[tileOf(idx)]} w={tw} />
        </Button>,
      ),
    );
    if (o.kyuushu)
      buttons.push(
        <Button key="kyuushu" variant="outlined" color="warning" onClick={() => prompt.resolve({ type: 'kyuushu' })} data-testid="action-kyuushu">
          {t('action.kyuushu')}
        </Button>,
      );
  } else {
    const o = prompt.options;
    hint = t('action.hintCall', { tile: tileLabel(o.tile) });
    if (o.ron)
      buttons.push(
        <Button key="ron" color="success" variant="contained" onClick={() => prompt.resolve({ type: 'ron' })} data-testid="action-ron">
          {t('action.ron')}
        </Button>,
      );
    o.pon.forEach((p, i) =>
      buttons.push(
        <Button key={`pon${i}`} variant="contained" onClick={() => prompt.resolve({ type: 'pon', indices: p })} data-testid={`action-pon-${i}`}>
          {t('action.pon')} <TileRow tiles={p.map(tileOf)} w={tw} />
        </Button>,
      ),
    );
    o.kan.forEach((k, i) =>
      buttons.push(
        <Button key={`kan${i}`} variant="contained" onClick={() => prompt.resolve({ type: 'kan', indices: k })} data-testid={`action-kan-${i}`}>
          {t('action.kan')} <TileRow tiles={k.map(tileOf)} w={tw} />
        </Button>,
      ),
    );
    o.chi.forEach((c, i) =>
      buttons.push(
        <Button key={`chi${i}`} variant="contained" onClick={() => prompt.resolve({ type: 'chi', indices: c })} data-testid={`action-chi-${i}`}>
          {t('action.chi')} <TileRow tiles={c.map(tileOf)} w={tw} />
        </Button>,
      ),
    );
    buttons.push(
      <Button key="pass" variant="outlined" onClick={() => prompt.resolve({ type: 'pass' })} data-testid="action-pass" sx={{ bgcolor: 'rgba(0,0,0,.35)' }}>
        {t('action.pass')}
      </Button>,
    );
  }

  return (
    <Box
      data-testid="action-bar"
      data-kind={prompt.kind}
      sx={{
        position: 'absolute',
        left: '50%',
        bottom: bottom ?? Math.min(S * 0.054, 58) * 1.33 + (S < 560 ? 40 : 24),
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.75,
        zIndex: 5,
        maxWidth: S * 0.9,
      }}
    >
      <Typography
        sx={{ fontSize: Math.max(12, S * 0.017), color: '#fbe9c8', background: 'linear-gradient(#3b3440, #211d26)', border: '1px solid #8c7350', px: 1.5, py: 0.25, borderRadius: 999 }}
        data-testid="action-hint"
      >
        {hint}
      </Typography>
      {buttons.length > 0 && (
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{
            justifyContent: 'center',
            flexWrap: 'wrap',
            '& .MuiButton-root': {
              borderRadius: 999,
              px: 2.2,
              py: 0.7,
              minWidth: 72,
              fontWeight: 900,
              fontSize: Math.max(14, S * 0.02),
              color: '#fff',
              border: '2px solid #f6d58a',
              boxShadow: '0 4px 10px rgba(80,20,40,.35)',
              textShadow: '0 1px 0 rgba(0,0,0,.35)',
            },
            '& .MuiButton-containedPrimary': { background: 'linear-gradient(#ff7b98, #d6284f)' },
            '& .MuiButton-containedSecondary': { background: 'linear-gradient(#ffd56b, #e08a1c)' },
            '& .MuiButton-containedSuccess': { background: 'linear-gradient(#ffa04d, #e0382c)', fontSize: Math.max(16, S * 0.024), px: 3 },
            '& .MuiButton-outlined': { background: 'linear-gradient(#4a4150, #211d26)', color: '#f3e3c3', borderColor: '#8c7350' },
          }}
        >
          {buttons}
        </Stack>
      )}
      {prompt.deadline && (
        <LinearProgress variant="determinate" value={Math.min(100, Math.max(0, (left / total) * 100))} color={left < 3000 ? 'error' : 'secondary'} sx={{ width: 180, height: 5, borderRadius: 3 }} />
      )}
    </Box>
  );
}
