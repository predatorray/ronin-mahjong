/** On the way into a room. */
import { useEffect, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import type { GameSession } from '../../session/session';
import { useApp } from '../AppContext';
import { Avatar } from '../avatars/Avatar';
import { useT } from '../i18n';
import { CandyButton } from '../kit/candy';
import { useMetrics } from '../kit/metrics';
import { Scenery } from '../kit/scenery';

/** After this long, say what may be wrong (ms). */
const PATIENCE = 9000;

export function Connecting({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t } = useT();
  const { settings, leave } = useApp();
  const [long, setLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLong(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  // whoever has reached the signalling server, but not the host, probably has the wrong code
  const { ready, error } = session.meshStatus ?? {};
  return (
    <Box data-testid="connecting" sx={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
      <Scenery character={settings.avatar} focus={{ x: 0.5, y: 0.45 }} />
      <Box sx={{ position: 'absolute', inset: 0, p: `${m(16)}px`, display: 'grid', justifyItems: 'center', alignContent: 'center', gap: `${m(14)}px`, textAlign: 'center' }}>
        <Box sx={{ borderRadius: '50%', border: `${m(4)}px solid #fff`, boxShadow: `0 ${m(4)}px ${m(14)}px rgba(91,34,69,.3)` }}>
          <Avatar id={settings.avatar} size={m(120)} expression="wink" />
        </Box>
        <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: `${m(10)}px`, fontSize: m(18), fontWeight: 800 }}>
          <CircularProgress size={m(20)} thickness={5} />
          {t('app.connecting', { code: (session.room ?? '').toUpperCase() })}
        </Box>
        {(long || error) && (
          <Box data-testid="connecting-hint" sx={{ maxWidth: m(420), px: `${m(16)}px`, py: `${m(8)}px`, borderRadius: `${m(16)}px`, background: 'rgba(255,250,245,.92)', fontSize: m(13), fontWeight: 600, lineHeight: 1.4 }}>
            {t(ready ? 'error.notFound' : 'error.network')}
            {!ready && error && <Box sx={{ fontSize: m(11), opacity: 0.75, overflowWrap: 'anywhere' }}>{error}</Box>}
          </Box>
        )}
        <CandyButton candy="milk" size={15} onClick={leave} data-testid="connecting-back">
          {t('common.cancel')}
        </CandyButton>
      </Box>
    </Box>
  );
}
