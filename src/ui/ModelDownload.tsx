/** Status and download progress of the browser's built-in AI model. */
import { useEffect, useSyncExternalStore } from 'react';
import { Box, LinearProgress } from '@mui/material';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import { BuiltinModelState, builtinModel } from '../ai/builtinModel';
import type { MessageKey } from '../i18n/en';
import { useT } from './i18n';
import { CandyButton } from './kit/candy';
import { BLUSH, JADE, PLUM, PLUM_SOFT } from './kit/colors';
import { useMetrics } from './kit/metrics';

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
  const m = useMetrics();
  const { t } = useT();
  const { status, percent } = useBuiltinModel();
  const card = {
    p: `${m(10)}px ${m(14)}px`,
    borderRadius: `${m(14)}px`,
    background: '#fff',
    border: `1.5px solid ${BLUSH}`,
    color: PLUM,
    fontSize: m(13),
    fontWeight: 700,
    lineHeight: 1.3,
  } as const;
  const meanwhile = <Box sx={{ mt: `${m(6)}px`, fontSize: m(11), fontWeight: 500, color: PLUM_SOFT }}>{t('lm.meanwhile')}</Box>;

  if (status === 'downloading' || status === 'preparing') {
    const text = status === 'preparing' ? t('lm.preparing') : percent === null ? t('lm.starting') : t('lm.downloading', { percent });
    return (
      <Box data-testid="model-download" data-status={status} sx={card}>
        <Box sx={{ mb: `${m(6)}px`, fontVariantNumeric: 'tabular-nums' }}>{text}</Box>
        <LinearProgress aria-label={text} variant={percent === null ? 'indeterminate' : 'determinate'} value={percent ?? undefined} sx={{ height: 8, borderRadius: 4 }} />
        {meanwhile}
      </Box>
    );
  }
  if (status === 'downloadable' || status === 'downloadingElsewhere' || status === 'failed') {
    const { text, button } = OFFER[status];
    return (
      <Box data-testid="model-download" data-status={status} sx={card}>
        {t(text)}
        {meanwhile}
        <Box sx={{ mt: `${m(8)}px` }}>
          <CandyButton candy="grape" size={13} icon={DownloadRounded} onClick={() => void builtinModel.download()} data-testid="model-download-start">
            {t(button)}
          </CandyButton>
        </Box>
      </Box>
    );
  }
  if (!verbose || status === 'checking') return null;
  return (
    <Box data-testid="model-download" data-status={status} sx={{ ...card, color: status === 'available' ? JADE : PLUM }}>
      {t(status === 'available' ? 'lm.ready' : 'lm.unusable')}
    </Box>
  );
}
