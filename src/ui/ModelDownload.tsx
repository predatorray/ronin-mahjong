/** Status and download progress of the browser's built-in AI model. */
import { useEffect, useSyncExternalStore } from 'react';
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material';
import { BuiltinModelState, builtinModel } from '../ai/builtinModel';
import type { MessageKey } from '../i18n/en';
import { useT } from './i18n';

const POLL_MS = 5000;

/** Current state of the built-in model; checks it while the component is shown. */
export function useBuiltinModel(): BuiltinModelState {
  const state = useSyncExternalStore(builtinModel.subscribe, builtinModel.getState);
  useEffect(() => void builtinModel.refresh(), []);
  // no events arrive for a download that another tab started
  const elsewhere = state.status === 'downloadingElsewhere';
  useEffect(() => {
    if (!elsewhere) return;
    const timer = setInterval(() => void builtinModel.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [elsewhere]);
  return state;
}

/** One-word status for the settings */
export function statusKey({ status }: BuiltinModelState): MessageKey {
  if (status === 'downloadingElsewhere' || status === 'preparing') return 'lmStatus.downloading';
  return `lmStatus.${status}`;
}

const OFFER = {
  downloadable: { text: 'lm.downloadable', button: 'lm.download' },
  downloadingElsewhere: { text: 'lm.elsewhere', button: 'lm.showProgress' },
  failed: { text: 'lm.failed', button: 'lm.retry' },
} as const;

/** Offers the download and shows how far along it is; empty when there is nothing to download. */
export function ModelDownload({ verbose }: { /** also say when the model is ready or cannot run */ verbose?: boolean }) {
  const { t } = useT();
  const { status, percent } = useBuiltinModel();

  if (status === 'downloading' || status === 'preparing') {
    const text = status === 'preparing' ? t('lm.preparing') : percent === null ? t('lm.starting') : t('lm.downloading', { percent });
    return (
      <Box data-testid="model-download" data-status={status}>
        <Typography sx={{ fontSize: 14, fontWeight: 700, mb: 0.75, fontVariantNumeric: 'tabular-nums' }}>{text}</Typography>
        <LinearProgress
          color="secondary"
          aria-label={text}
          variant={percent === null ? 'indeterminate' : 'determinate'}
          value={percent ?? undefined}
          sx={{ height: 8, borderRadius: 4 }}
        />
        <Typography sx={{ fontSize: 12, mt: 0.75, opacity: 0.85 }}>{t('lm.meanwhile')}</Typography>
      </Box>
    );
  }
  if (status === 'downloadable' || status === 'downloadingElsewhere' || status === 'failed') {
    const { text, button } = OFFER[status];
    return (
      <Box data-testid="model-download" data-status={status}>
        <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{t(text)}</Typography>
        <Typography sx={{ fontSize: 12, my: 0.75, opacity: 0.85 }}>{t('lm.meanwhile')}</Typography>
        <Button size="small" variant="outlined" color="secondary" onClick={() => void builtinModel.download()} data-testid="model-download-start">
          {t(button)}
        </Button>
      </Box>
    );
  }
  if (!verbose || status === 'checking') return null;
  return (
    <Alert severity={status === 'available' ? 'success' : 'warning'} data-testid="model-download" data-status={status}>
      {t(status === 'available' ? 'lm.ready' : 'lm.unusable')}
    </Alert>
  );
}
