/** Over the screen while the connection to the room is missing. */
import { Box } from '@mui/material';
import WifiOffRounded from '@mui/icons-material/WifiOffRounded';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton } from './candy';
import { safe, useMetrics } from './metrics';

export function ConnectionNotice() {
  const m = useMetrics();
  const { t } = useT();
  const { reconnect } = useApp();
  return (
    <Box
      role="alert"
      data-testid="connection-lost"
      sx={{
        position: 'fixed',
        zIndex: 30,
        top: safe.top(m(10)),
        left: '50%',
        transform: 'translateX(-50%)',
        boxSizing: 'border-box',
        width: 'max-content',
        maxWidth: `calc(100% - ${m(20)}px)`,
        display: 'flex',
        alignItems: 'center',
        gap: `${m(12)}px`,
        px: `${m(18)}px`,
        py: `${m(8)}px`,
        borderRadius: `${m(28)}px`,
        background: '#b23a52',
        boxShadow: '0 4px 14px rgba(0,0,0,.3)',
        color: '#fff',
        lineHeight: 1.2,
      }}
    >
      <WifiOffRounded sx={{ fontSize: m(24) }} />
      <Box>
        <Box sx={{ fontSize: m(15), fontWeight: 800 }}>{t('table.lost')}</Box>
        <Box sx={{ fontSize: m(12), fontWeight: 600 }}>{t('table.lostText')}</Box>
      </Box>
      <CandyButton candy="honey" size={13} onClick={reconnect} data-testid="reconnect">
        {t('table.reconnect')}
      </CandyButton>
    </Box>
  );
}
