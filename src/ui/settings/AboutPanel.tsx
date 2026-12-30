/** What this game is. */
import { Box, Link } from '@mui/material';
import { version } from '../../../package.json';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { logoUrl } from '../kit/art';
import { PLUM_SOFT, ROSE } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { Panel } from '../kit/panel';
import { useOfflineReady } from '../pwa/offline';

const SOURCE = 'https://github.com/predatorray/ronin-mahjong';

export function AboutPanel() {
  const m = useMetrics();
  const { t, lang } = useT();
  const { close } = useApp();
  const offline = useOfflineReady();
  return (
    <Panel title={t('home.about')} width={520} close={close} data-testid="about-panel">
      <Box sx={{ p: `${m(18)}px`, display: 'grid', justifyItems: 'center', gap: `${m(12)}px` }}>
        <img src={logoUrl(lang)} alt={t('app.name')} style={{ height: m(84), maxWidth: '100%' }} />
        <Box sx={{ fontSize: m(13), fontWeight: 600, lineHeight: 1.45 }}>{t('about.text')}</Box>
        <Box sx={{ width: '100%', display: 'grid', gap: `${m(6)}px`, fontSize: m(11), fontWeight: 500, lineHeight: 1.4, color: PLUM_SOFT }}>
          <div>{t('about.tech')}</div>
          <div>{t('about.credits')}</div>
          {offline && <div data-testid="offline-ready">{t('about.offline')}</div>}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Link href={SOURCE} target="_blank" rel="noopener" sx={{ color: ROSE, fontWeight: 700 }}>
              {t('about.source')}
            </Link>
            <span>{t('about.version', { v: version })}</span>
          </Box>
        </Box>
      </Box>
    </Panel>
  );
}
