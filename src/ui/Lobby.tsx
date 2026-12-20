import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SettingsIcon from '@mui/icons-material/Settings';
import { GameSession } from '../session/session';
import { Settings } from '../session/settings';
import { SeatInfo } from '../game/types';
import { RuleConfig } from '../engine/rules';
import { ANTHROPIC_MODELS } from '../ai/providers';
import { Avatar } from './avatars/Avatar';
import { CHARACTERS, characterById } from './avatars/characters';

const WINDS = ['East', 'South', 'West', 'North'];

type SeatChoice = 'open' | 'bot:easy' | 'bot:normal' | 'bot:hard' | 'ai:languageModel' | 'ai:openai' | 'ai:anthropic';

function choiceOf(s: SeatInfo | null): SeatChoice | 'human' {
  if (!s) return 'open';
  if (s.kind === 'human') return 'human';
  if (s.kind === 'bot') return `bot:${s.botLevel ?? 'normal'}` as SeatChoice;
  return `ai:${s.ai?.provider ?? 'languageModel'}` as SeatChoice;
}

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
  const host = session.isHost;
  const link = session.room ? `${location.origin}${location.pathname}#/room/${session.room}` : '';
  const [copied, setCopied] = useState(false);

  const apply = (i: number, choice: SeatChoice) => {
    const cur = st.lobbySeats[i];
    const avatar = cur && cur.kind !== 'human' ? cur.avatar : session.unusedAvatar();
    if (choice === 'open') return session.setSeat(i, null);
    const [kind, sub] = choice.split(':');
    if (kind === 'bot') return session.setSeat(i, session.botSeat(avatar, sub as 'easy' | 'normal' | 'hard'));
    const provider = sub as 'languageModel' | 'openai' | 'anthropic';
    const model = provider === 'openai' ? settings.ai.openaiModel : provider === 'anthropic' ? settings.ai.anthropicModel : undefined;
    return session.setSeat(i, session.aiSeat(avatar, provider, model));
  };

  const rules = st.rules;
  const setRule = <K extends keyof RuleConfig>(k: K, v: RuleConfig[K]) => session.setRules({ ...rules, [k]: v });
  const usedAvatars = st.lobbySeats.filter(Boolean).map((s) => s!.avatar);
  const missingKey = st.lobbySeats.some(
    (s) => s?.kind === 'ai' && ((s.ai?.provider === 'openai' && !settings.ai.openaiKey) || (s.ai?.provider === 'anthropic' && !settings.ai.anthropicKey)),
  );

  return (
    <Container maxWidth="lg" sx={{ py: 3 }} data-testid="lobby">
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 2 }}>
        <IconButton onClick={onLeave} aria-label="leave">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" sx={{ flex: 1 }}>
          {session.mode === 'local' ? 'New game' : `Room ${session.room}`}
        </Typography>
        <IconButton onClick={onOpenSettings} aria-label="settings">
          <SettingsIcon />
        </IconButton>
      </Stack>

      {session.mode === 'online' && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Stack sx={{ alignItems: { sm: 'center' } }} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Typography sx={{ flex: 1 }}>
                Invite friends with this link or the code <b data-testid="room-code-label">{session.room}</b>
                {` · ${session.meshStatus?.peers.length ?? 1} connected`}
              </Typography>
              <TextField size="small" value={link} sx={{ minWidth: 280 }} slotProps={{ htmlInput: { readOnly: true, 'data-testid': 'invite-link' } }} />
              <Tooltip title={copied ? 'Copied!' : 'Copy link'}>
                <IconButton
                  onClick={() => {
                    void navigator.clipboard?.writeText(link);
                    setCopied(true);
                  }}
                  aria-label="copy invite link"
                >
                  <ContentCopyIcon />
                </IconButton>
              </Tooltip>
            </Stack>
          </CardContent>
        </Card>
      )}

      <Grid container spacing={2}>
        {[0, 1, 2, 3].map((i) => {
          const seat = st.lobbySeats[i];
          const choice = choiceOf(seat);
          const isMe = seat?.controller === session.peer && seat.kind === 'human';
          return (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
              <Card data-testid={`seat-card-${i}`} sx={{ height: '100%', outline: isMe ? '2px solid' : 'none', outlineColor: 'secondary.main' }}>
                <CardContent>
                  <Typography variant="overline" color="text.secondary">
                    Seat {i + 1} · starts {WINDS[i]}
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'center', my: 1 }}>
                    <Box sx={{ borderRadius: '50%', overflow: 'hidden', width: 96, height: 96, opacity: seat ? 1 : 0.25 }}>
                      <Avatar id={seat?.avatar ?? 'sakura'} size={96} expression={seat ? 'neutral' : 'sad'} />
                    </Box>
                  </Box>
                  <Typography align="center" variant="h6" noWrap data-testid={`seat-name-${i}`}>
                    {seat ? seat.name : 'Open seat'}
                  </Typography>
                  <Box sx={{ textAlign: 'center', mb: 1 }}>
                    {seat && (
                      <Chip
                        size="small"
                        label={seat.kind === 'human' ? (isMe ? 'You' : 'Player') : seat.kind === 'bot' ? `Bot · ${seat.botLevel}` : `AI · ${seat.ai?.provider}`}
                        color={seat.kind === 'human' ? 'secondary' : seat.kind === 'ai' ? 'primary' : 'default'}
                      />
                    )}
                    {!seat && <Chip size="small" label="Waiting for a player" variant="outlined" />}
                  </Box>
                  {host && choice !== 'human' && (
                    <Stack spacing={1}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>Occupant</InputLabel>
                        <Select
                          label="Occupant"
                          value={choice}
                          onChange={(e) => void apply(i, e.target.value as SeatChoice)}
                          inputProps={{ 'data-testid': `seat-select-${i}` }}
                        >
                          <MenuItem value="open" disabled={session.mode !== 'online'}>
                            Open for a player
                          </MenuItem>
                          <MenuItem value="bot:easy">Bot · easy</MenuItem>
                          <MenuItem value="bot:normal">Bot · normal</MenuItem>
                          <MenuItem value="bot:hard">Bot · hard</MenuItem>
                          <MenuItem value="ai:languageModel">AI · built-in browser model</MenuItem>
                          <MenuItem value="ai:openai">AI · OpenAI</MenuItem>
                          <MenuItem value="ai:anthropic">AI · Anthropic</MenuItem>
                        </Select>
                      </FormControl>
                      {seat && seat.kind !== 'human' && (
                        <FormControl size="small" fullWidth>
                          <InputLabel>Character</InputLabel>
                          <Select
                            label="Character"
                            value={seat.avatar}
                            onChange={(e) => {
                              const avatar = e.target.value;
                              const name = characterById(avatar).name + (seat.kind === 'ai' ? ' (AI)' : '');
                              void session.setSeat(i, { ...seat, avatar, name });
                            }}
                          >
                            {CHARACTERS.map((c) => (
                              <MenuItem key={c.id} value={c.id} disabled={usedAvatars.includes(c.id) && c.id !== seat.avatar}>
                                {c.name} — {c.title}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                      {seat?.kind === 'ai' && seat.ai?.provider === 'anthropic' && (
                        <FormControl size="small" fullWidth>
                          <InputLabel>Model</InputLabel>
                          <Select label="Model" value={seat.ai.model ?? settings.ai.anthropicModel} onChange={(e) => void session.setSeat(i, { ...seat, ai: { provider: 'anthropic', model: e.target.value } })}>
                            {ANTHROPIC_MODELS.map((m) => (
                              <MenuItem key={m} value={m}>
                                {m}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    </Stack>
                  )}
                  {host && choice === 'human' && !isMe && (
                    <Button size="small" fullWidth color="warning" onClick={() => void session.setSeat(i, null)}>
                      Remove player
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Rules
          </Typography>
          <Stack sx={{ alignItems: "center", flexWrap: "wrap", gap: 2 }} direction="row">
            <FormControl size="small" sx={{ minWidth: 170 }} disabled={!host} data-testid="rule-length-control">
              <InputLabel>Length</InputLabel>
              <Select label="Length" value={rules.length} onChange={(e) => void setRule('length', e.target.value as RuleConfig['length'])} inputProps={{ 'data-testid': 'rule-length' }}>
                <MenuItem value="east">East only (tonpuusen)</MenuItem>
                <MenuItem value="hanchan">East + South (hanchan)</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 150 }} disabled={!host}>
              <InputLabel>Turn timer</InputLabel>
              <Select label="Turn timer" value={rules.turnSeconds} onChange={(e) => void setRule('turnSeconds', Number(e.target.value))}>
                {[0, 10, 20, 30, 60].map((s) => (
                  <MenuItem key={s} value={s}>
                    {s ? `${s} s` : 'Unlimited'}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {(
              [
                ['redFives', 'Red fives'],
                ['openTanyao', 'Open tanyao'],
                ['doubleRon', 'Double ron'],
                ['abortiveDraws', 'Abortive draws'],
                ['nagashiMangan', 'Nagashi mangan'],
                ['doubleYakuman', 'Double yakuman'],
                ['kiriageMangan', 'Kiriage mangan'],
                ['agariYame', 'Agari-yame'],
                ['bust', 'Bust ends game'],
              ] as [keyof RuleConfig, string][]
            ).map(([k, label]) => (
              <FormControlLabel
                key={k}
                disabled={!host}
                control={<Switch size="small" checked={Boolean(rules[k])} onChange={(e) => void setRule(k, e.target.checked as never)} />}
                label={label}
              />
            ))}
          </Stack>
          <Typography variant="caption" color="text.secondary">
            {rules.startingPoints.toLocaleString()} start · {rules.targetPoints.toLocaleString()} target · uma {rules.uma.join('/')} · fair deal with {rules.sraBits}-bit SRA primes
          </Typography>
        </CardContent>
      </Card>

      {missingKey && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          An AI seat needs an API key (Settings → AI agents). Without one it will play as a rule-based bot.
        </Alert>
      )}

      <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2 }}>
        {host ? (
          <Button variant="contained" size="large" disabled={!session.canStart()} onClick={() => void session.start()} data-testid="lobby-start">
            Start game
          </Button>
        ) : (
          <Typography color="text.secondary" data-testid="waiting-host">
            Waiting for the host to start…
          </Typography>
        )}
      </Stack>
    </Container>
  );
}
