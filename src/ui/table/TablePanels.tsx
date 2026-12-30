/** The menu of the table, and the questions that follow from it. */
import { Box } from '@mui/material';
import FlagRounded from '@mui/icons-material/FlagRounded';
import HomeRounded from '@mui/icons-material/HomeRounded';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import type { Seat } from '../../game/types';
import type { GameSession } from '../../session/session';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton, Pill } from '../kit/candy';
import { JADE, PLUM_SOFT } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { Panel, QuestionPanel } from '../kit/panel';

/** Go on, settings, leave for now or for good. */
export function MenuPanel({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t } = useT();
  const { open, close, pause } = useApp();
  const online = session.mode === 'online';
  return (
    <Panel title={t('table.menu')} width={420} close={close} data-testid="table-menu">
      <Box sx={{ p: `${m(16)}px`, display: 'grid', gap: `${m(10)}px` }}>
        {online && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: `${m(6)}px`, fontSize: m(16), fontWeight: 800 }}>
            {t('lobby.room', { code: session.room!.toUpperCase() })}
            <Pill icon={PeopleAltRounded} color={JADE} size={12}>
              {t('lobby.connected', { n: Math.max(1, session.meshStatus?.peers.length ?? 1) })}
            </Pill>
          </Box>
        )}
        {online && session.isHost && <Box sx={{ fontSize: m(11.5), fontWeight: 600, lineHeight: 1.35, color: PLUM_SOFT }}>{t('lobby.keepOpen')}</Box>}
        <CandyButton wide size={16} icon={PlayArrowRounded} onClick={close} data-testid="menu-resume">
          {t('table.resume')}
        </CandyButton>
        <CandyButton wide size={16} candy="milk" icon={SettingsRounded} onClick={() => open({ kind: 'settings' })} data-testid="menu-settings">
          {t('common.settings')}
        </CandyButton>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${m(10)}px` }}>
          <CandyButton wide size={14} candy="mint" icon={HomeRounded} onClick={pause} data-testid="menu-pause">
            {t('table.pause')}
          </CandyButton>
          <CandyButton wide size={14} candy="cherry" icon={FlagRounded} onClick={() => open({ kind: 'endGame' })} data-testid="menu-end">
            {t('table.end')}
          </CandyButton>
        </Box>
        <Box sx={{ fontSize: m(11), fontWeight: 600, lineHeight: 1.35, textAlign: 'center', color: PLUM_SOFT }}>{t(online ? 'table.pauseOnlineText' : 'table.pauseText')}</Box>
      </Box>
    </Panel>
  );
}

export function EndGamePanel({ session }: { session: GameSession }) {
  const { t } = useT();
  const { open, leave } = useApp();
  const back = () => open({ kind: 'menu' });
  return (
    <QuestionPanel
      title={t('table.end')}
      text={t(session.mode === 'online' && session.isHost ? 'table.endHostText' : 'table.endText')}
      answers={[
        { title: t('common.cancel'), candy: 'milk', action: back },
        { title: t('table.end'), candy: 'cherry', action: leave, 'data-testid': 'end-yes' },
      ]}
      close={back}
      data-testid="end-question"
    />
  );
}

/** Host: a bot can go on for a player whose connection is gone. */
export function OfflinePanel({ session, seat }: { session: GameSession; seat: Seat }) {
  const { t } = useT();
  const { close } = useApp();
  return (
    <QuestionPanel
      title={t('table.offline')}
      text={t('table.replaceText', { name: session.state.seats[seat]?.name ?? '' })}
      answers={[
        { title: t('common.cancel'), candy: 'milk', action: close },
        {
          title: t('table.useBot'),
          candy: 'grape',
          action: () => {
            void session.replaceWithBot(seat);
            close();
          },
          'data-testid': 'use-bot',
        },
      ]}
      close={close}
      data-testid="offline-question"
    />
  );
}
