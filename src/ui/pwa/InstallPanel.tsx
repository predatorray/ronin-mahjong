/** How to put the game on the home screen: a button where the browser can do it, or else the steps. */
import { Box } from '@mui/material';
import AddBoxOutlined from '@mui/icons-material/AddBoxOutlined';
import CheckRounded from '@mui/icons-material/CheckRounded';
import InstallMobileRounded from '@mui/icons-material/InstallMobileRounded';
import IosShareRounded from '@mui/icons-material/IosShareRounded';
import MoreVertRounded from '@mui/icons-material/MoreVertRounded';
import type { MessageKey } from '../../i18n/en';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton, Icon } from '../kit/candy';
import { BLUSH, PLUM_SOFT, ROSE } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { Panel } from '../kit/panel';
import { Phone, promptInstall, useInstall } from './install';

const STEPS: Record<Phone, { icon: Icon; text: MessageKey }[]> = {
  ios: [
    { icon: IosShareRounded, text: 'install.iosShare' },
    { icon: AddBoxOutlined, text: 'install.iosAdd' },
    { icon: CheckRounded, text: 'install.iosConfirm' },
  ],
  android: [
    { icon: MoreVertRounded, text: 'install.androidMenu' },
    { icon: InstallMobileRounded, text: 'install.androidAdd' },
  ],
};

export function InstallPanel() {
  const m = useMetrics();
  const { t } = useT();
  const { close } = useApp();
  const { phone, inApp, canPrompt } = useInstall();
  if (!phone) return null;
  const note = { fontSize: m(11.5), fontWeight: 500, lineHeight: 1.4, color: PLUM_SOFT };
  return (
    <Panel title={t('install.title')} width={420} close={close} data-testid="install-panel">
      <Box sx={{ p: `${m(16)}px`, display: 'grid', gap: `${m(12)}px` }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(12)}px` }}>
          <img src="./apple-touch-icon.png" alt="" style={{ width: m(58), height: m(58), borderRadius: m(13), flexShrink: 0 }} />
          <Box sx={{ fontSize: m(13), fontWeight: 600, lineHeight: 1.4 }}>{t('install.text')}</Box>
        </Box>
        {inApp ? (
          <Box data-testid="install-in-app" sx={{ fontSize: m(13.5), fontWeight: 700, lineHeight: 1.4 }}>
            {t('install.inApp', { browser: phone === 'ios' ? 'Safari' : 'Chrome' })}
          </Box>
        ) : canPrompt ? null : (
          <Box component="ol" data-testid={`install-steps-${phone}`} sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: `${m(6)}px` }}>
            {STEPS[phone].map(({ icon: Symbol, text }) => (
              <Box
                component="li"
                key={text}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: `${m(12)}px`,
                  p: `${m(8)}px ${m(12)}px`,
                  borderRadius: `${m(14)}px`,
                  background: '#fff',
                  border: `1.5px solid ${BLUSH}`,
                  fontSize: m(13),
                  fontWeight: 700,
                  lineHeight: 1.3,
                }}
              >
                <Symbol sx={{ fontSize: m(24), color: ROSE, flexShrink: 0 }} />
                {t(text)}
              </Box>
            ))}
          </Box>
        )}
        {phone === 'ios' && !inApp && <Box sx={note}>{t('install.iosNote')}</Box>}
        <Box sx={{ display: 'flex', gap: `${m(12)}px`, '& > div': { flex: 1, minWidth: 0 } }}>
          <div>
            <CandyButton candy="milk" size={15} wide onClick={close} data-testid="install-later">
              {t(canPrompt ? 'install.later' : 'common.close')}
            </CandyButton>
          </div>
          {canPrompt && !inApp && (
            <div>
              <CandyButton size={15} wide icon={InstallMobileRounded} onClick={() => void promptInstall().then(close)} data-testid="install-now">
                {t('install.now')}
              </CandyButton>
            </div>
          )}
        </Box>
      </Box>
    </Panel>
  );
}
