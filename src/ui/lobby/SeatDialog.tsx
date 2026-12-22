import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Select, Stack, Typography } from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { ANTHROPIC_MODELS } from '../../ai/providers';
import { BotLevel } from '../../bots/bot';
import { SeatInfo } from '../../game/types';
import { GameSession } from '../../session/session';
import { Settings } from '../../session/settings';
import { AvatarPicker } from '../AvatarPicker';
import { ModelDownload } from '../ModelDownload';
import { useT } from '../i18n';
import { Choice, ChoiceRow } from '../widgets';
import { GOLD, dialogPaper } from '../skin';

type Provider = 'languageModel' | 'openai' | 'anthropic';
type Kind = 'open' | 'bot' | 'ai';

/** Whether an AI seat lacks the API key it needs */
export function missingKey(s: SeatInfo | null, settings: Settings): boolean {
  if (s?.kind !== 'ai') return false;
  return (s.ai?.provider === 'openai' && !settings.ai.openaiKey) || (s.ai?.provider === 'anthropic' && !settings.ai.anthropicKey);
}

/** Host only: who sits in a seat. Changes apply right away. */
export function SeatDialog({
  session,
  settings,
  index,
  onClose,
  onOpenSettings,
}: {
  session: GameSession;
  settings: Settings;
  index: number;
  onClose: () => void;
  onOpenSettings: () => void;
}) {
  const { t, character } = useT();
  const seats = session.state.lobbySeats;
  const seat = seats[index];
  const human = seat?.kind === 'human';
  const avatar = seat && !human ? seat.avatar : session.unusedAvatar();
  const kind: Kind = !seat ? 'open' : seat.kind === 'ai' ? 'ai' : 'bot';
  const others = seats.filter((s, i) => s && i !== index).map((s) => s!.avatar);

  const setProvider = (p: Provider) => {
    const model = p === 'openai' ? settings.ai.openaiModel : p === 'anthropic' ? settings.ai.anthropicModel : undefined;
    return session.setSeat(index, session.aiSeat(avatar, p, model));
  };
  const setKind = (k: Kind) => {
    if (k === 'open') return session.setSeat(index, null);
    if (k === 'bot') return session.setSeat(index, session.botSeat(avatar, 'normal'));
    return setProvider('languageModel');
  };
  const kinds: Choice<Kind>[] = [
    { value: 'bot', label: t('lobby.bot'), icon: <SmartToyIcon /> },
    { value: 'ai', label: t('lobby.ai'), icon: <PsychologyIcon /> },
  ];
  if (session.mode === 'online') kinds.unshift({ value: 'open', label: t('lobby.friend'), icon: <PersonAddIcon /> });

  return (
    <Dialog slotProps={dialogPaper} open onClose={onClose} fullWidth maxWidth="xs" data-testid="seat-dialog">
      <DialogTitle>{t('lobby.seatTitle', { wind: t(`wind.${index}` as 'wind.0') })}</DialogTitle>
      <DialogContent>
        {human ? (
          <Stack spacing={2}>
            <Typography>{seat.name}</Typography>
            <Button
              variant="outlined"
              color="warning"
              data-testid="remove-player"
              onClick={() => {
                void session.removePlayer(index);
                onClose();
              }}
            >
              {t('lobby.removePlayer')}
            </Button>
          </Stack>
        ) : (
          <Stack spacing={2.5}>
            <ChoiceRow label={t('lobby.who')} testId="seat-kind" value={kind} options={kinds} onChange={(k) => void setKind(k)} />
            {kind === 'open' && <Typography color="text.secondary">{t('lobby.friendText')}</Typography>}
            {seat?.kind === 'bot' && (
              <ChoiceRow
                label={t('lobby.difficulty')}
                testId="seat-level"
                value={seat.botLevel ?? 'normal'}
                options={(['easy', 'normal', 'hard'] as BotLevel[]).map((value) => ({ value, label: t(`level.${value}`) }))}
                onChange={(botLevel) => void session.setSeat(index, { ...seat, botLevel })}
              />
            )}
            {seat?.kind === 'ai' && (
              <>
                <Typography color="text.secondary">{t('lobby.aiText')}</Typography>
                <ChoiceRow<Provider>
                  label={t('lobby.provider')}
                  testId="seat-provider"
                  value={seat.ai?.provider ?? 'languageModel'}
                  options={[
                    { value: 'languageModel', label: t('lobby.aiBuiltin') },
                    { value: 'openai', label: 'OpenAI' },
                    { value: 'anthropic', label: 'Anthropic' },
                  ]}
                  onChange={(p) => void setProvider(p)}
                />
                {seat.ai?.provider === 'languageModel' && <ModelDownload verbose />}
                {seat.ai?.provider === 'anthropic' && (
                  <FormControl size="small" fullWidth>
                    <InputLabel>{t('settings.model')}</InputLabel>
                    <Select
                      label={t('settings.model')}
                      value={seat.ai.model ?? settings.ai.anthropicModel}
                      onChange={(e) => void session.setSeat(index, { ...seat, ai: { provider: 'anthropic', model: e.target.value } })}
                    >
                      {[...new Set([...ANTHROPIC_MODELS, seat.ai.model ?? settings.ai.anthropicModel])].map((m) => (
                        <MenuItem key={m} value={m}>
                          {m}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
                {missingKey(seat, settings) && (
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
              </>
            )}
            {seat && (
              <Box>
                <Box sx={{ color: GOLD, fontSize: 13, fontWeight: 700, mb: 1 }}>{t('lobby.character')}</Box>
                <AvatarPicker
                  value={seat.avatar}
                  disabled={others}
                  size={60}
                  onChange={(a) => void session.setSeat(index, { ...seat, avatar: a, name: character(a).name + (seat.kind === 'ai' ? ' (AI)' : '') })}
                />
              </Box>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant={human ? 'text' : 'contained'} onClick={onClose} data-testid="seat-done">
          {t(human ? 'common.cancel' : 'common.done')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
