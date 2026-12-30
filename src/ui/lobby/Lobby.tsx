/** The room before the game: who sits where, the invitation, and the rules. */
import { ReactNode } from 'react';
import { Box, ButtonBase, CircularProgress } from '@mui/material';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import AutoFixHighRounded from '@mui/icons-material/AutoFixHighRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import ListAltRounded from '@mui/icons-material/ListAltRounded';
import OpenInFullRounded from '@mui/icons-material/OpenInFullRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import QrCode2Rounded from '@mui/icons-material/QrCode2Rounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import type { SeatInfo } from '../../game/types';
import type { GameSession } from '../../session/session';
import { inviteLink } from '../../session/invite';
import type { MessageKey } from '../../i18n/en';
import { useApp } from '../AppContext';
import { ModelDownload } from '../ModelDownload';
import { useT } from '../i18n';
import { CandyButton, Pill, RoundButton } from '../kit/candy';
import { BLUSH, CREAM, GOLD, JADE, PLUM, PLUM_SOFT, ROSE, alpha } from '../kit/colors';
import { safe, useMetrics } from '../kit/metrics';
import { ChoiceBar } from '../kit/panel';
import { QRCode } from '../kit/QRCode';
import { Bust, Scenery } from '../kit/scenery';
import { Connected, RoomCode, ShareButton } from './Invite';
import { windLetter } from '../table/CenterPanel';
import { isStandard, useRules } from './RulesPanel';
import { BOT_LEVELS, MissingKey, missingKey } from './SeatPanel';

export function Lobby({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { settings } = useApp();
  const seats = session.state.lobbySeats;
  const mine = seats.findIndex((s) => s?.kind === 'human' && s.controller === session.peer);
  const firstOpen = seats.findIndex((s) => !s);
  return (
    <Box component="main" data-testid="lobby" sx={{ position: 'fixed', inset: 0 }}>
      <Scenery character={settings.avatar} focus={{ x: m.portrait ? 0.5 : 0.35, y: 0.45 }} />
      <Box sx={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
        <Box
          sx={{
            boxSizing: 'border-box',
            minHeight: '100%',
            maxWidth: m(1000),
            mx: 'auto',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: m.portrait ? 'flex-start' : 'center',
            gap: `${m(12)}px`,
            pt: safe.top(m(12)),
            pb: safe.bottom(m(14)),
            pl: safe.left(m(14)),
            pr: safe.right(m(14)),
          }}
        >
          <Header session={session} open={firstOpen >= 0} />
          <Box sx={{ display: 'flex', flexDirection: m.portrait ? 'column' : 'row', gap: `${m(14)}px`, height: m.portrait ? undefined : Math.min(m(410), m.h - m(84)) }}>
            <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: `repeat(${m.portrait ? 2 : 4}, minmax(0, 1fr))`, gridAutoRows: m.portrait ? m(196) : '100%', gap: `${m(10)}px` }}>
              {seats.map((seat, i) => (
                <SeatCard key={i} session={session} index={i} seat={seat} isMe={i === mine} invites={session.mode === 'online' && i === firstOpen} />
              ))}
            </Box>
            <Box sx={{ width: m.portrait ? '100%' : m(252), flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: `${m(9)}px`, overflowY: m.portrait ? undefined : 'auto' }}>
              {session.isHost ? <HostSide session={session} /> : <GuestSide session={session} seated={mine >= 0} full={firstOpen < 0} />}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function Header({ session, open }: { session: GameSession; open: boolean }) {
  const m = useMetrics();
  const { t, character } = useT();
  const { settings, leave, open: show } = useApp();
  const online = session.mode === 'online';
  const others = (session.meshStatus?.peers.length ?? 1) > 1;
  const settingsButton = (
    <Box sx={{ ml: 'auto' }}>
      <RoundButton icon={SettingsRounded} label={t('common.settings')} size={36} onClick={() => show({ kind: 'settings' })} data-testid="open-settings" />
    </Box>
  );
  return (
    <Box component="header" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: `${m(10)}px` }}>
      <RoundButton
        icon={ChevronLeftRounded}
        label={online ? t('lobby.leave') : t('common.back')}
        size={36}
        onClick={() => (online && session.isHost && others ? show({ kind: 'leaveLobby' }) : leave())}
        data-testid="lobby-leave"
      />
      {online ? (
        <>
          <RoomCode room={session.room!} />
          {m.portrait && settingsButton}
          <ShareButton room={session.room!} />
          {open && <RoundButton icon={QrCode2Rounded} label={t('lobby.showQR')} candy="mint" size={36} onClick={() => show({ kind: 'invite' })} data-testid="show-qr" />}
          <Connected session={session} />
        </>
      ) : (
        <Box component="h1" sx={{ m: 0, fontSize: m(22), fontWeight: 900, color: character(settings.avatar).accent, textShadow: `0 ${m(2)}px 0 #fff` }}>
          {t('lobby.newGame')}
        </Box>
      )}
      {!m.portrait && <Box sx={{ flex: 1 }} />}
      {session.isHost && (!m.portrait || !online) && (
        <Box sx={{ px: `${m(12)}px`, py: `${m(4)}px`, borderRadius: 99, background: 'rgba(255,255,255,.75)', fontSize: m(12), fontWeight: 700 }}>{t('lobby.tapSeat')}</Box>
      )}
      {!(m.portrait && online) && settingsButton}
    </Box>
  );
}

function Card({ children, ...rest }: { children: ReactNode; 'data-testid'?: string }) {
  const m = useMetrics();
  return (
    <Box {...rest} sx={{ p: `${m(10)}px`, display: 'grid', gap: `${m(7)}px`, borderRadius: `${m(18)}px`, background: alpha(CREAM, 0.94), boxShadow: `0 ${m(3)}px ${m(6)}px ${alpha(PLUM, 0.18)}` }}>
      {children}
    </Box>
  );
}

function RulesRow({ standard }: { standard: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  const { open } = useApp();
  return (
    <ButtonBase
      disableRipple
      onClick={() => open({ kind: 'rules' })}
      data-testid="open-rules"
      sx={{
        gap: `${m(7)}px`,
        minHeight: m(34),
        px: `${m(12)}px`,
        borderRadius: 99,
        background: BLUSH,
        fontFamily: 'inherit',
        fontSize: m(13),
        fontWeight: 700,
        color: PLUM,
        '@media (hover: hover)': { '&:hover': { background: '#ffd6e4' } },
        '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` },
      }}
    >
      <ListAltRounded sx={{ fontSize: m(18) }} />
      <Box sx={{ flex: 1, textAlign: 'left' }}>{t('lobby.rules')}</Box>
      <Box data-testid="rules-summary" sx={{ color: PLUM_SOFT }}>
        {t(standard ? 'lobby.rulesStandard' : 'lobby.rulesCustom')}
      </Box>
      <ChevronRightRounded sx={{ fontSize: m(18), color: PLUM_SOFT }} />
    </ButtonBase>
  );
}

function HostSide({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t } = useT();
  const { settings, update } = useApp();
  const [rules, change] = useRules(session);
  const seats = session.state.lobbySeats;
  const open = seats.filter((s) => !s).length;
  const setting = (title: MessageKey, control: ReactNode) => (
    <Box>
      <Box sx={{ mb: `${m(2)}px`, fontSize: m(11), fontWeight: 700, color: PLUM_SOFT }}>{t(title)}</Box>
      {control}
    </Box>
  );
  return (
    <>
      <Box sx={{ display: 'grid', gap: `${m(9)}px` }}>
        <Card>
          {setting(
            'lobby.length',
            <ChoiceBar
              label={t('lobby.length')}
              wide
              options={(['east', 'hanchan'] as const).map((value) => ({ value, title: t(`lobby.${value}`) }))}
              value={rules.length}
              onChange={(length) => change({ length })}
              testId="rule-length"
            />,
          )}
          {setting(
            'lobby.difficulty',
            <ChoiceBar
              label={t('lobby.difficulty')}
              wide
              options={BOT_LEVELS.map((value) => ({ value, title: t(`level.${value}`) }))}
              value={settings.botLevel}
              onChange={(botLevel) => {
                update({ botLevel });
                void session.setBotLevel(botLevel);
              }}
              testId="bot-level"
            />,
          )}
          <RulesRow standard={isStandard(rules)} />
        </Card>
        {seats.some((s) => missingKey(s, settings)) && (
          <Card>
            <MissingKey />
          </Card>
        )}
        {session.usesBuiltinModel() && <ModelDownload />}
      </Box>
      <Box sx={{ display: 'grid', gap: `${m(7)}px` }}>
        {open > 0 && (
          <>
            <Box data-testid="open-seats" sx={{ justifySelf: 'center', px: `${m(12)}px`, py: `${m(3)}px`, borderRadius: 99, background: 'rgba(255,255,255,.75)', fontSize: m(12), fontWeight: 700 }}>
              {t('lobby.waitingMore', { n: open })}
            </Box>
            <CandyButton wide candy="grape" size={14} icon={AutoFixHighRounded} onClick={() => void session.fillWithBots(settings.botLevel)} data-testid="fill-bots">
              {t('lobby.fillBots')}
            </CandyButton>
          </>
        )}
        <CandyButton wide size={20} icon={PlayArrowRounded} disabled={!session.canStart()} onClick={() => void session.start()} data-testid="lobby-start">
          {t('lobby.start')}
        </CandyButton>
        {session.mode === 'online' && <Box sx={{ px: `${m(6)}px`, fontSize: m(10.5), fontWeight: 600, lineHeight: 1.3, textAlign: 'center' }}>{t('lobby.keepOpen')}</Box>}
      </Box>
    </>
  );
}

function GuestSide({ session, seated, full }: { session: GameSession; seated: boolean; full: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  const { rules } = session.state;
  const fact = (title: MessageKey, value: string) => (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: `${m(8)}px`, px: `${m(12)}px`, fontSize: m(13), fontWeight: 700 }}>
      <Box sx={{ color: PLUM_SOFT }}>{t(title)}</Box>
      {value}
    </Box>
  );
  return (
    <>
      <Card>
        {fact('lobby.length', t(`lobby.${rules.length}`))}
        {fact('lobby.turnTimer', rules.turnSeconds ? t('lobby.seconds', { s: rules.turnSeconds }) : t('lobby.unlimited'))}
        <RulesRow standard={isStandard(rules)} />
      </Card>
      <Card>
        <Box role="status" data-testid="waiting-host" sx={{ display: 'flex', alignItems: 'center', gap: `${m(10)}px`, fontSize: m(13), fontWeight: 800, lineHeight: 1.3 }}>
          <CircularProgress size={m(20)} thickness={5} sx={{ flexShrink: 0 }} />
          <span>
            {t(seated ? 'lobby.waitingHost' : 'lobby.notSeated')}
            {!seated && full && <Box sx={{ mt: `${m(2)}px`, fontWeight: 600, color: PLUM_SOFT }}>{t('error.full')}</Box>}
          </span>
        </Box>
      </Card>
    </>
  );
}

const WIND = ['wind.0', 'wind.1', 'wind.2', 'wind.3'] as const;

/** A seat at the table with the character who sits there. */
function SeatCard({ session, index, seat, isMe, invites }: { session: GameSession; index: number; seat: SeatInfo | null; isMe: boolean; /** shows the QR code of the room */ invites: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  const { open } = useApp();
  const editable = session.isHost && !isMe;
  const label = `${t('lobby.seatTitle', { wind: t(WIND[index]) })}: ${seat?.name ?? t('lobby.openSeat')}`;
  return (
    <Box
      data-testid={`seat-card-${index}`}
      sx={{
        position: 'relative',
        minWidth: 0,
        height: '100%',
        borderRadius: `${m(20)}px`,
        border: `${m(3)}px solid ${isMe ? GOLD : '#fff'}`,
        overflow: 'hidden',
        background: alpha(CREAM, 0.8),
        boxShadow: `0 ${m(4)}px ${m(10)}px ${alpha(PLUM, 0.25)}`,
        transition: 'transform .15s',
        '@media (hover: hover)': editable ? { '&:hover': { transform: `translateY(${-m(3)}px)` } } : {},
      }}
    >
      {seat ? <Taken seat={seat} index={index} isMe={isMe} /> : null}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: m(8),
          left: m(8),
          width: m(27),
          height: m(27),
          display: 'grid',
          placeItems: 'center',
          borderRadius: '50%',
          fontSize: m(15),
          fontWeight: 900,
          color: index === 0 ? '#fff' : PLUM,
          background: index === 0 ? ROSE : '#fff',
          boxShadow: '0 1px 4px rgba(0,0,0,.2)',
        }}
      >
        {windLetter(t(WIND[index]))}
      </Box>
      {editable && (
        <ButtonBase
          aria-label={t('lobby.changeSeat', { name: label })}
          onClick={() => open({ kind: 'seat', seat: index })}
          data-testid={`seat-edit-${index}`}
          sx={{ position: 'absolute', inset: 0, borderRadius: `${m(17)}px`, '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 3px ${PLUM}` } }}
        />
      )}
      {!seat && <Open session={session} index={index} invites={invites} />}
    </Box>
  );
}

function Taken({ seat, index, isMe }: { seat: SeatInfo; index: number; isMe: boolean }) {
  const m = useMetrics();
  const { t, character } = useT();
  const c = character(seat.avatar);
  return (
    <Box sx={{ position: 'absolute', inset: 0, containerType: 'size', background: `linear-gradient(${c.bg[0]}, ${c.bg[1]})` }}>
      <Box sx={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)' }}>
        <Bust character={c.id} height={m.portrait ? 'max(118cqh, 128cqw)' : 'max(98cqh, 150cqw)'} />
      </Box>
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          p: `${m(30)}px ${m(6)}px ${m(10)}px`,
          display: 'grid',
          justifyItems: 'center',
          gap: `${m(3)}px`,
          background: `linear-gradient(${alpha(c.accent, 0)}, ${alpha(c.accent, 0.88)})`,
        }}
      >
        <Box
          data-testid={`seat-name-${index}`}
          sx={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: m(15), fontWeight: 900, lineHeight: 1.2, color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,.5)' }}
        >
          {seat.name}
        </Box>
        {seat.kind === 'human' && (
          <Pill icon={isMe ? FavoriteRounded : PersonRounded} color={isMe ? ROSE : JADE}>
            {t(isMe ? 'lobby.you' : 'lobby.friend')}
          </Pill>
        )}
        {seat.kind === 'bot' && <Pill color={alpha(PLUM, 0.75)}>{t('lobby.botChip', { level: t(`level.${seat.botLevel ?? 'normal'}`) })}</Pill>}
        {seat.kind === 'ai' && (
          <Pill icon={AutoAwesomeRounded} color="#8a58e0">
            {t('lobby.aiChip', { provider: providerName(seat, t('lobby.aiBuiltin')) })}
          </Pill>
        )}
      </Box>
    </Box>
  );
}

function providerName(seat: SeatInfo, builtin: string): string {
  return seat.ai?.provider === 'openai' ? 'OpenAI' : seat.ai?.provider === 'anthropic' ? 'Anthropic' : builtin;
}

/** Lies on the button of the seat, because the QR code is a button of its own: it opens a larger one. */
function Open({ session, index, invites }: { session: GameSession; index: number; invites: boolean }) {
  const m = useMetrics();
  const { t } = useT();
  const { open } = useApp();
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        p: `${m(8)}px`,
        display: 'grid',
        alignContent: 'center',
        justifyItems: 'center',
        gap: `${m(m.portrait ? 4 : 8)}px`,
        textAlign: 'center',
        color: PLUM_SOFT,
        pointerEvents: 'none',
      }}
    >
      {invites ? (
        <ButtonBase
          disableRipple
          aria-label={t('lobby.showQR')}
          onClick={() => open({ kind: 'invite' })}
          data-testid="seat-qr"
          sx={{ pointerEvents: 'auto', display: 'grid', justifyItems: 'center', gap: `${m(5)}px`, fontFamily: 'inherit', fontSize: m(11), fontWeight: 600, color: 'inherit', borderRadius: `${m(8)}px`, '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` } }}
        >
          <Box sx={{ width: m(m.portrait ? 96 : 118), maxWidth: '100%', borderRadius: `${m(8)}px`, overflow: 'hidden' }}>
            <QRCode text={inviteLink(session.room!)} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(4)}px` }}>
            <OpenInFullRounded sx={{ fontSize: m(12) }} />
            {t('lobby.scan')}
          </Box>
        </ButtonBase>
      ) : (
        <AccountCircleOutlined sx={{ fontSize: m(44) }} />
      )}
      <Box sx={{ lineHeight: 1.2 }}>
        <Box data-testid={`seat-name-${index}`} sx={{ fontSize: m(13), fontWeight: 900, color: PLUM }}>
          {t('lobby.openSeat')}
        </Box>
        {!invites && <Box sx={{ fontSize: m(11), fontWeight: 700 }}>{t('lobby.waitingPlayer')}</Box>}
      </Box>
    </Box>
  );
}
