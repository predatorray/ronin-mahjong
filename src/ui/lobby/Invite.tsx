/** The ways to bring friends into the room: the code, the link, and a QR code of it. */
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import CheckRounded from '@mui/icons-material/CheckRounded';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import IosShareRounded from '@mui/icons-material/IosShareRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import type { GameSession } from '../../session/session';
import { inviteLink } from '../../session/invite';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton, CandySurface, Pill } from '../kit/candy';
import { PLUM, ROSE, alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { CuteField, Panel } from '../kit/panel';
import { QRCode } from '../kit/QRCode';

/** 'copied' for a moment after copying; 'failed' where the page may not write to the clipboard */
function useCopy(): ['idle' | 'copied' | 'failed', (text: string) => void, () => void] {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(timer);
  }, [state]);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  };
  return [state, (text) => void copy(text), () => setState('idle')];
}

/** The code of the room. A tap copies it. */
export function RoomCode({ room }: { room: string }) {
  const m = useMetrics();
  const { t } = useT();
  const [state, copy] = useCopy();
  const Symbol = state === 'copied' ? CheckRounded : ContentCopyRounded;
  return (
    <CandySurface
      candy="milk"
      radius={m(18)}
      depth={m(3)}
      onClick={() => copy(room.toUpperCase())}
      title={t('lobby.copyCode')}
      data-testid="room-code-label"
      sx={{ minHeight: m(36), px: `${m(15)}px`, gap: `${m(7)}px`, fontSize: m(17), fontWeight: 900, color: ROSE, whiteSpace: 'nowrap' }}
    >
      <span>{state === 'copied' ? t('lobby.copied') : t('lobby.room', { code: room.toUpperCase() })}</span>
      <Symbol sx={{ fontSize: m(15) }} />
    </CandySurface>
  );
}

/** Sends the link to the room with another app, or copies it where the browser has no share sheet. */
export function ShareButton({ room, wide }: { room: string; wide?: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  const [state, copy, reset] = useCopy();
  const link = inviteLink(room);
  // desktop browsers have a share sheet too, but there a link in the clipboard is quicker
  const share = !!navigator.share && matchMedia('(pointer: coarse)').matches;
  const send = () => {
    if (!share) return copy(link);
    navigator.share({ title: t('app.name'), text: t('lobby.shareText', { code: room.toUpperCase() }), url: link }).catch((e: unknown) => {
      // closed without choosing an app is not a failure
      if (!(e instanceof DOMException && e.name === 'AbortError')) copy(link);
    });
  };
  return (
    <>
      <CandyButton candy="sky" size={15} wide={wide} icon={share ? IosShareRounded : state === 'copied' ? CheckRounded : LinkRounded} onClick={send} data-testid="copy-invite">
        {t(state === 'copied' ? 'lobby.copied' : share ? 'lobby.share' : 'lobby.copy')}
      </CandyButton>
      {state === 'failed' && (
        <Panel title={t('lobby.invite')} width={440} close={reset}>
          <Box sx={{ p: `${m(18)}px`, display: 'grid', gap: `${m(12)}px`, fontSize: m(14), fontWeight: 600, textAlign: 'center' }}>
            {t('lobby.linkFailed')}
            <CuteField label={t('lobby.invite')} testId="invite-link" value={link} readOnly autoFocus onFocus={(e) => e.target.select()} />
          </Box>
        </Panel>
      )}
    </>
  );
}

export function Connected({ session }: { session: GameSession }) {
  const { t } = useT();
  return (
    <Pill icon={PeopleAltRounded} color={alpha(PLUM, 0.7)} size={12} data-testid="connected">
      {t('lobby.connected', { n: Math.max(1, session.meshStatus?.peers.length ?? 1) })}
    </Pill>
  );
}

/** The QR code of the room, large enough to be scanned from across a table, and the other ways to invite a friend. */
export function InvitePanel({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t } = useT();
  const { close } = useApp();
  const room = session.room!;
  const full = session.state.lobbySeats.every(Boolean);
  useEffect(() => {
    if (full) close();
  }, [full]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Panel title={t('lobby.invite')} width={640} height={m.portrait ? undefined : 370} close={close} data-testid="invite-panel">
      <Box sx={{ height: '100%', p: `${m(16)}px`, display: 'flex', flexDirection: m.portrait ? 'column' : 'row', alignItems: 'center', gap: `${m(18)}px` }}>
        <Box sx={{ width: m(m.portrait ? 240 : 284), flexShrink: 0, p: `${m(12)}px`, borderRadius: `${m(18)}px`, background: '#fff' }}>
          <QRCode text={inviteLink(room)} />
        </Box>
        <Box sx={{ flex: 1, width: '100%', display: 'grid', justifyItems: 'center', gap: `${m(12)}px`, textAlign: 'center' }}>
          <Box sx={{ fontSize: m(36), fontWeight: 900, lineHeight: 1, color: ROSE, overflowWrap: 'anywhere' }}>{room.toUpperCase()}</Box>
          <Box sx={{ fontSize: m(13), fontWeight: 600, lineHeight: 1.4 }}>{t('lobby.inviteHelp')}</Box>
          <Connected session={session} />
          <ShareButton room={room} wide />
        </Box>
      </Box>
    </Panel>
  );
}
