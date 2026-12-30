/** Who sits here? A friend who still has to come, a bot or an AI agent. For the host; changes apply at once. */
import { useId } from 'react';
import { Box, ButtonBase } from '@mui/material';
import CheckRounded from '@mui/icons-material/CheckRounded';
import PersonOffRounded from '@mui/icons-material/PersonOffRounded';
import QrCode2Rounded from '@mui/icons-material/QrCode2Rounded';
import { ANTHROPIC_MODELS } from '../../ai/providers';
import type { BotLevel } from '../../bots/bot';
import type { SeatInfo } from '../../game/types';
import type { GameSession } from '../../session/session';
import type { Settings } from '../../session/settings';
import { useApp } from '../AppContext';
import { ModelDownload } from '../ModelDownload';
import { Avatar } from '../avatars/Avatar';
import { CHARACTERS } from '../avatars/characters';
import { useT } from '../i18n';
import { CandyButton } from '../kit/candy';
import { GOLD, PLUM, ROSE, alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { ChoiceBar, CuteField, FormRow, Panel } from '../kit/panel';

type Provider = NonNullable<SeatInfo['ai']>['provider'];
type Kind = 'open' | 'bot' | 'ai';
export const BOT_LEVELS: BotLevel[] = ['easy', 'normal', 'hard'];

/** Whether an AI seat lacks the API key it needs */
export function missingKey(s: SeatInfo | null, settings: Settings): boolean {
  if (s?.kind !== 'ai') return false;
  return (s.ai?.provider === 'openai' && !settings.ai.openaiKey) || (s.ai?.provider === 'anthropic' && !settings.ai.anthropicKey);
}

export function MissingKey() {
  const m = useMetrics();
  const { t } = useT();
  const { open } = useApp();
  return (
    <Box
      role="alert"
      sx={{ display: 'flex', alignItems: 'center', gap: `${m(10)}px`, p: `${m(9)}px ${m(12)}px`, borderRadius: `${m(14)}px`, background: alpha(GOLD, 0.28), fontSize: m(12), fontWeight: 600, lineHeight: 1.3 }}
    >
      <Box sx={{ flex: 1 }}>{t('lobby.missingKey')}</Box>
      <CandyButton candy="milk" size={12} onClick={() => open({ kind: 'settings', tab: 'ai' })}>
        {t('lobby.aiSettings')}
      </CandyButton>
    </Box>
  );
}

export function SeatPanel({ session, index }: { session: GameSession; index: number }) {
  const m = useMetrics();
  const { t } = useT();
  const { close } = useApp();
  const seat = session.state.lobbySeats[index];
  return (
    <Panel title={`${t('lobby.seatTitle', { wind: t(`wind.${index}` as 'wind.0') })} · ${t('lobby.who')}`} width={560} close={close} data-testid="seat-panel">
      <Box sx={{ p: `${m(16)}px`, display: 'grid', gap: `${m(12)}px` }}>
        {seat?.kind === 'human' ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(12)}px` }}>
            <Avatar id={seat.avatar} size={m(56)} expression="happy" />
            <Box sx={{ flex: 1, minWidth: 0, fontSize: m(18), fontWeight: 800, overflowWrap: 'anywhere' }}>{seat.name}</Box>
            <CandyButton
              candy="cherry"
              size={14}
              icon={PersonOffRounded}
              data-testid="remove-player"
              onClick={() => {
                void session.removePlayer(index);
                close();
              }}
            >
              {t('lobby.removePlayer')}
            </CandyButton>
          </Box>
        ) : (
          <Choices session={session} index={index} seat={seat} />
        )}
      </Box>
    </Panel>
  );
}

function Choices({ session, index, seat }: { session: GameSession; index: number; seat: SeatInfo | null }) {
  const m = useMetrics();
  const { t, character } = useT();
  const { settings, open, close, play } = useApp();
  const models = useId();
  const online = session.mode === 'online';
  const avatar = seat?.avatar ?? session.unusedAvatar();
  const kind: Kind = !seat ? 'open' : seat.kind === 'ai' ? 'ai' : 'bot';
  const taken = session.state.lobbySeats.filter((s, i) => s && i !== index).map((s) => s!.avatar);

  const sit = (next: SeatInfo | null) => void session.setSeat(index, next);
  const agent = (p: Provider) => sit(session.aiSeat(avatar, p, p === 'openai' ? settings.ai.openaiModel : p === 'anthropic' ? settings.ai.anthropicModel : undefined));
  const choose = (k: Kind) => (k === 'open' ? sit(null) : k === 'bot' ? sit(session.botSeat(avatar, settings.botLevel)) : agent('languageModel'));

  return (
    <>
      <ChoiceBar
        label={t('lobby.who')}
        wide
        options={[
          ...(online ? [{ value: 'open' as const, title: t('lobby.friend') }] : []),
          { value: 'bot' as const, title: t('lobby.bot') },
          { value: 'ai' as const, title: t('lobby.ai') },
        ]}
        value={kind}
        onChange={choose}
        testId="seat-kind"
      />
      {!seat && (
        <FormRow title={t('lobby.invite')} help={t('lobby.friendText')}>
          <CandyButton candy="mint" size={14} icon={QrCode2Rounded} onClick={() => open({ kind: 'invite' })}>
            {t('lobby.showQR')}
          </CandyButton>
        </FormRow>
      )}
      {seat && (
        <Box role="radiogroup" aria-label={t('lobby.character')} sx={{ display: 'grid', gridTemplateColumns: `repeat(${m.portrait ? 4 : 8}, minmax(0, 1fr))`, gap: `${m(8)}px` }}>
          {CHARACTERS.map(({ id }) => {
            const on = id === avatar;
            const { name } = character(id);
            return (
              <ButtonBase
                key={id}
                disableRipple
                role="radio"
                aria-checked={on}
                aria-label={name}
                disabled={!on && taken.includes(id)}
                data-testid={`avatar-${id}`}
                onClick={() => {
                  play('tap');
                  sit({ ...seat, avatar: id, name: name + (seat.kind === 'ai' ? ' (AI)' : '') });
                }}
                sx={{
                  display: 'grid',
                  justifyItems: 'center',
                  gap: `${m(3)}px`,
                  borderRadius: `${m(12)}px`,
                  fontFamily: 'inherit',
                  fontSize: m(11),
                  fontWeight: on ? 900 : 600,
                  color: on ? ROSE : PLUM,
                  '&.Mui-disabled': { opacity: 0.35 },
                  '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` },
                }}
              >
                <Box sx={{ borderRadius: '50%', border: `${m(3)}px solid ${on ? ROSE : '#fff'}` }}>
                  <Avatar id={id} size={m(48)} expression={on ? 'happy' : 'neutral'} />
                </Box>
                {name}
              </ButtonBase>
            );
          })}
        </Box>
      )}
      {seat?.kind === 'bot' && (
        <FormRow title={t('lobby.difficulty')}>
          <ChoiceBar
            label={t('lobby.difficulty')}
            options={BOT_LEVELS.map((value) => ({ value, title: t(`level.${value}`) }))}
            value={seat.botLevel ?? 'normal'}
            onChange={(botLevel) => sit({ ...seat, botLevel })}
            testId="seat-level"
          />
        </FormRow>
      )}
      {seat?.kind === 'ai' && (
        <>
          <FormRow title={t('lobby.provider')} help={t('lobby.aiText')}>
            <ChoiceBar<Provider>
              label={t('lobby.provider')}
              options={[
                { value: 'languageModel', title: t('lobby.aiBuiltin') },
                { value: 'openai', title: 'OpenAI' },
                { value: 'anthropic', title: 'Anthropic' },
              ]}
              value={seat.ai?.provider ?? 'languageModel'}
              onChange={agent}
              testId="seat-provider"
            />
          </FormRow>
          {seat.ai?.provider === 'languageModel' && <ModelDownload verbose />}
          {seat.ai?.provider === 'anthropic' && (
            <FormRow title={t('settings.model')}>
              <Box sx={{ width: m(230), maxWidth: '100%' }}>
                <CuteField
                  label={t('settings.model')}
                  list={models}
                  value={seat.ai.model ?? settings.ai.anthropicModel}
                  onChange={(e) => sit({ ...seat, ai: { provider: 'anthropic', model: e.target.value } })}
                />
              </Box>
              <datalist id={models}>
                {ANTHROPIC_MODELS.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </FormRow>
          )}
          {missingKey(seat, settings) && <MissingKey />}
        </>
      )}
      <Box sx={{ display: 'grid', justifyItems: 'center' }}>
        <CandyButton size={16} icon={CheckRounded} onClick={close} data-testid="seat-done">
          {t('common.done')}
        </CandyButton>
      </Box>
    </>
  );
}
