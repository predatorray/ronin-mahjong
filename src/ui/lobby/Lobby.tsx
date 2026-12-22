/**
 * The table before the game: four seats around the cloth, and a side panel with the few choices
 * that matter (length, bot strength) and the start button. Everything else is one tap away, in the
 * seat and rules dialogs.
 */
import { useState } from 'react';
import { Alert, Box, Button, ButtonBase, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckIcon from '@mui/icons-material/Check';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditIcon from '@mui/icons-material/Edit';
import SettingsIcon from '@mui/icons-material/Settings';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { BotLevel } from '../../bots/bot';
import { GameSession } from '../../session/session';
import { Settings } from '../../session/settings';
import { SeatInfo } from '../../game/types';
import { useT } from '../i18n';
import { ModelDownload } from '../ModelDownload';
import { ChoiceRow, Portrait } from '../widgets';
import { CREAM, GOLD, PLANE_BG, WIND_KANJI, darkButton, lacquer } from '../skin';
import { SeatDialog, missingKey } from './SeatDialog';
import { RulesDialog, isStandard } from './RulesDialog';

/** grid area of each seat relative to the viewer: self, right, across, left (turn order) */
const AREAS = ['bottom', 'right', 'top', 'left'];

export function Lobby({
  session,
  settings,
  onLeave,
  onOpenSettings,
}: {
  session: GameSession;
  settings: Settings;
  onLeave: () => void;
  onOpenSettings: () => void;
}) {
  const st = session.state;
  const { t } = useT();
  const host = session.isHost;
  const online = session.mode === 'online';
  const [editing, setEditing] = useState<number | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const seats = st.lobbySeats;
  const mine = seats.findIndex((s) => s?.kind === 'human' && s.controller === session.peer);
  const view = Math.max(0, mine);
  const open = seats.filter((s) => !s).length;
  const levels = new Set(seats.filter((s) => s?.kind === 'bot').map((s) => s!.botLevel ?? 'normal'));
  const level = levels.size === 1 ? [...levels][0] : null;

  return (
    <Box data-testid="lobby" sx={{ maxWidth: 1180, mx: 'auto', px: { xs: 1.5, md: 3 }, py: 2 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
        <Tooltip title={t('common.back')}>
          <IconButton onClick={onLeave} aria-label="leave" sx={darkButton}>
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Typography component="h1" sx={{ flex: 1, fontSize: 22, fontWeight: 800 }}>
          {online ? t('lobby.room', { code: session.room ?? '' }) : t('lobby.newGame')}
        </Typography>
        <Tooltip title={t('common.settings')}>
          <IconButton onClick={onOpenSettings} aria-label="settings" sx={darkButton}>
            <SettingsIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 360px' }, gap: { xs: 2, md: 4 }, alignItems: 'center' }}>
        <Box sx={{ width: '100%', maxWidth: { xs: 520, md: 'min(100%, max(420px, calc(100dvh - 130px)))' }, mx: 'auto' }}>
          <Box
            sx={{
              containerType: 'inline-size',
              aspectRatio: '1',
              borderRadius: '18px',
              border: '12px solid #4a2b19',
              boxShadow: '0 0 0 2px #22130b, 0 18px 40px rgba(0,0,0,.5)',
              background: PLANE_BG,
            }}
          >
            <Box
              sx={{
                height: '100%',
                boxShadow: 'inset 0 0 0 3px #b98a4e, inset 0 0 0 6px #6f4b8b',
                borderRadius: '6px',
                p: '3cqw',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(3, minmax(0, 1fr))',
                gridTemplateAreas: '". top ." "left center right" ". bottom ."',
                placeItems: 'center',
              }}
            >
              {AREAS.map((area, rel) => {
                const i = (view + rel) % 4;
                return (
                  <SeatPlate
                    key={area}
                    area={area}
                    index={i}
                    seat={seats[i]}
                    isMe={i === mine}
                    onEdit={host && i !== mine ? () => setEditing(i) : undefined}
                  />
                );
              })}
              <Box
                sx={{
                  ...lacquer,
                  gridArea: 'center',
                  width: '88%',
                  aspectRatio: '1',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  color: CREAM,
                }}
              >
                <Box aria-hidden sx={{ fontSize: '9cqw', fontWeight: 800, lineHeight: 1.1, color: GOLD }}>
                  {st.rules.length === 'east' ? '東' : '東南'}
                </Box>
                <Box sx={{ fontSize: 'max(11px, 2.8cqw)', fontWeight: 700 }}>{t(`lobby.${st.rules.length}`)}</Box>
                <Box sx={{ fontSize: 'max(11px, 2.6cqw)', opacity: 0.85 }}>{t('final.points', { n: st.rules.startingPoints.toLocaleString() })}</Box>
              </Box>
            </Box>
          </Box>
          {host && (
            <Typography align="center" sx={{ mt: 1.5, fontSize: 14, color: CREAM }}>
              {t('lobby.tapSeat')}
            </Typography>
          )}
        </Box>

        <Stack spacing={2.5} sx={{ ...lacquer, p: 2.5 }}>
          {online && <Invite session={session} />}
          <ChoiceRow
            label={t('lobby.length')}
            testId="rule-length"
            value={st.rules.length}
            disabled={!host}
            options={[
              { value: 'east', label: t('lobby.east'), hint: t('lobby.eastText') },
              { value: 'hanchan', label: t('lobby.hanchan'), hint: t('lobby.hanchanText') },
            ]}
            onChange={(length) => void session.setRules({ ...st.rules, length })}
          />
          {host && levels.size > 0 && (
            <ChoiceRow
              label={t('lobby.difficulty')}
              testId="bot-level"
              value={level}
              options={(['easy', 'normal', 'hard'] as BotLevel[]).map((value) => ({ value, label: t(`level.${value}`) }))}
              onChange={(v) => void session.setBotLevel(v)}
            />
          )}
          <ButtonBase
            onClick={() => setRulesOpen(true)}
            data-testid="open-rules"
            sx={{
              fontFamily: 'inherit',
              justifyContent: 'flex-start',
              minHeight: 44,
              px: 1.5,
              borderRadius: '8px',
              border: '1px solid rgba(224,180,90,.25)',
              '&:hover': { borderColor: GOLD },
              '&.Mui-focusVisible': { outline: `2px solid ${GOLD}`, outlineOffset: 2 },
            }}
          >
            <Box sx={{ color: GOLD, fontSize: 13, fontWeight: 700, flex: 1, textAlign: 'left' }}>{t('lobby.rules')}</Box>
            <Box data-testid="rules-summary" sx={{ fontSize: 14 }}>
              {t(isStandard(st.rules) ? 'lobby.rulesStandard' : 'lobby.rulesCustom')}
            </Box>
            <ChevronRightIcon sx={{ color: GOLD, ml: 0.5 }} />
          </ButtonBase>

          {host && seats.some((s) => missingKey(s, settings)) && (
            <Alert
              severity="warning"
              action={
                <Button color="inherit" size="small" onClick={onOpenSettings}>
                  {t('lobby.aiSettings')}
                </Button>
              }
            >
              {t('lobby.missingKey')}
            </Alert>
          )}

          {session.usesBuiltinModel() && <ModelDownload />}

          {host ? (
            <Stack spacing={1.25}>
              {open > 0 && (
                <>
                  <Typography align="center" sx={{ fontSize: 14 }} data-testid="open-seats">
                    {t('lobby.waitingMore', { n: open })}
                  </Typography>
                  <Button variant="outlined" color="secondary" startIcon={<SmartToyIcon />} onClick={() => void session.fillWithBots(level ?? 'normal')} data-testid="fill-bots">
                    {t('lobby.fillBots')}
                  </Button>
                </>
              )}
              <Button
                variant="contained"
                size="large"
                disabled={!session.canStart()}
                onClick={() => void session.start()}
                data-testid="lobby-start"
                sx={{ py: 1.5, fontSize: 20, fontWeight: 800 }}
              >
                {t('lobby.start')}
              </Button>
            </Stack>
          ) : (
            <Typography align="center" data-testid="waiting-host">
              {t(mine < 0 ? 'lobby.notSeated' : 'lobby.waitingHost')}
            </Typography>
          )}
        </Stack>
      </Box>

      {editing !== null && (
        <SeatDialog session={session} settings={settings} index={editing} onClose={() => setEditing(null)} onOpenSettings={onOpenSettings} />
      )}
      <RulesDialog open={rulesOpen} rules={st.rules} editable={host} onChange={(r) => void session.setRules(r)} onClose={() => setRulesOpen(false)} />
    </Box>
  );
}

function SeatPlate({ area, index, seat, isMe, onEdit }: { area: string; index: number; seat: SeatInfo | null; isMe: boolean; onEdit?: () => void }) {
  const { t } = useT();
  const name = seat ? seat.name : t('lobby.openSeat');
  const role = !seat
    ? t('lobby.waitingPlayer')
    : seat.kind === 'human'
      ? t(isMe ? 'lobby.you' : 'lobby.player')
      : seat.kind === 'bot'
        ? t('lobby.botChip', { level: t(`level.${seat.botLevel ?? 'normal'}`) })
        : t('lobby.aiChip', { provider: providerLabel(seat, t('lobby.aiBuiltin')) });
  const sx = {
    gridArea: area,
    fontFamily: 'inherit',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    borderRadius: '10px',
  } as const;
  const body = (
    <>
      <Box className="portrait" sx={{ position: 'relative', width: '17cqw', transition: 'transform .15s' }}>
        {seat ? (
          <Portrait id={seat.avatar} expression={isMe ? 'happy' : 'neutral'} />
        ) : (
          <Box sx={{ width: '100%', aspectRatio: '1', borderRadius: '50%', border: '3px dashed #8a4a62', display: 'grid', placeItems: 'center', color: '#8a4a62', background: 'rgba(255,255,255,.4)' }}>
            <AddIcon sx={{ fontSize: '8cqw' }} />
          </Box>
        )}
        <Box
          aria-label={t(`wind.${index}` as 'wind.0')}
          sx={{
            position: 'absolute',
            left: '-14%',
            top: '-4%',
            width: 'max(22px, 5.4cqw)',
            height: 'max(22px, 5.4cqw)',
            borderRadius: '6px',
            display: 'grid',
            placeItems: 'center',
            fontSize: 'max(13px, 3.3cqw)',
            fontWeight: 800,
            color: '#fff',
            background: index === 0 ? '#b8283f' : '#3b3440',
            border: `1px solid ${GOLD}`,
          }}
        >
          {WIND_KANJI[index]}
        </Box>
        {onEdit && seat && (
          <Box sx={{ position: 'absolute', right: '-10%', bottom: '10%', width: 'clamp(18px, 4.6cqw, 24px)', aspectRatio: '1', borderRadius: '50%', display: 'grid', placeItems: 'center', background: GOLD, color: '#2a1a10' }}>
            <EditIcon sx={{ fontSize: 'clamp(11px, 2.7cqw, 14px)' }} />
          </Box>
        )}
      </Box>
      <Box
        sx={{
          ...lacquer,
          borderColor: isMe ? GOLD : undefined,
          position: 'relative',
          mt: '-1.4cqw',
          width: '100%',
          px: 0.75,
          py: 0.5,
          textAlign: 'center',
          color: '#fff',
        }}
      >
        <Box data-testid={`seat-name-${index}`} sx={{ fontWeight: 800, fontSize: 'max(12px, 3cqw)', lineHeight: 1.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {name}
        </Box>
        <Box sx={{ fontSize: 'max(11px, 2.3cqw)', lineHeight: 1.25, color: isMe ? GOLD : CREAM }}>{role}</Box>
      </Box>
    </>
  );
  if (!onEdit) {
    return (
      <Box data-testid={`seat-card-${index}`} sx={sx}>
        {body}
      </Box>
    );
  }
  return (
    <ButtonBase
      data-testid={`seat-card-${index}`}
      aria-label={t('lobby.changeSeat', { name })}
      onClick={onEdit}
      sx={{ ...sx, '&:hover .portrait': { transform: 'translateY(-3px)' }, '&.Mui-focusVisible': { outline: '3px solid #6f4b8b', outlineOffset: 4 } }}
    >
      {body}
    </ButtonBase>
  );
}

function providerLabel(seat: SeatInfo, builtin: string): string {
  return seat.ai?.provider === 'openai' ? 'OpenAI' : seat.ai?.provider === 'anthropic' ? 'Anthropic' : builtin;
}

/** Room code and invite link */
function Invite({ session }: { session: GameSession }) {
  const { t } = useT();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const link = `${location.origin}${location.pathname}#/room/${session.room}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
      setTimeout(() => setState('idle'), 2500);
    } catch {
      // no clipboard access (e.g. plain http): show the link so that it can be copied by hand
      setState('failed');
    }
  };
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}>
        <Box sx={{ color: GOLD, fontSize: 13, fontWeight: 700 }}>{t('lobby.inviteTitle')}</Box>
        <Box sx={{ fontSize: 13, color: CREAM }}>{t('lobby.connected', { n: Math.max(1, session.meshStatus?.peers.length ?? 1) })}</Box>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'stretch' }}>
        <Box
          data-testid="room-code-label"
          sx={{ flex: 1, minWidth: 0, display: 'grid', placeItems: 'center', borderRadius: '8px', background: '#fff6ec', color: '#4a2230', fontFamily: 'ui-monospace, monospace', fontWeight: 800, fontSize: 22, letterSpacing: 3, overflow: 'hidden' }}
        >
          {session.room}
        </Box>
        <Button variant="contained" color="secondary" startIcon={state === 'copied' ? <CheckIcon /> : <ContentCopyIcon />} onClick={() => void copy()} data-testid="copy-invite">
          {t(state === 'copied' ? 'lobby.copied' : 'lobby.copy')}
        </Button>
      </Stack>
      {state === 'failed' && (
        <TextField
          size="small"
          fullWidth
          value={link}
          sx={{ mt: 1 }}
          onFocus={(e) => e.target.select()}
          slotProps={{ htmlInput: { readOnly: true, 'aria-label': t('lobby.inviteTitle'), 'data-testid': 'invite-link' } }}
        />
      )}
    </Box>
  );
}
