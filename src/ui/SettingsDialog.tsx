import { useEffect, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Slider,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Settings } from '../session/settings';
import { ANTHROPIC_MODELS, OPENAI_MODELS } from '../ai/providers';
import { LANGUAGES, LangPreference } from '../i18n';
import { ModelDownload, statusKey, useBuiltinModel } from './ModelDownload';
import { useT } from './i18n';
import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';

export function SettingsDialog({
  open,
  settings,
  onClose,
  onSave,
}: {
  open: boolean;
  settings: Settings;
  onClose: () => void;
  onSave: (s: Settings) => void;
}) {
  const [tab, setTab] = useState(0);
  const [draft, setDraft] = useState(settings);
  const { t } = useT();
  const model = useBuiltinModel();
  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);
  const net = draft.network;
  const ai = draft.ai;
  const setNet = (p: Partial<Settings['network']>) => setDraft({ ...draft, network: { ...net, ...p } });
  const setAi = (p: Partial<Settings['ai']>) => setDraft({ ...draft, ai: { ...ai, ...p } });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" data-testid="settings-dialog">
      <DialogTitle>{t('common.settings')}</DialogTitle>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
        <Tab label={t('settings.tabGameplay')} />
        <Tab label={t('settings.tabNetwork')} />
        <Tab label={t('settings.tabAi')} data-testid="settings-ai-tab" />
      </Tabs>
      <DialogContent dividers sx={{ minHeight: 320 }}>
        {tab === 0 && (
          <Stack spacing={2}>
            <FormControl size="small">
              <InputLabel>{t('common.language')}</InputLabel>
              <Select
                label={t('common.language')}
                value={draft.language}
                onChange={(e) => setDraft({ ...draft, language: e.target.value as LangPreference })}
              >
                <MenuItem value="auto">{t('lang.auto')}</MenuItem>
                {LANGUAGES.map((l) => (
                  <MenuItem key={l.id} value={l.id}>
                    {l.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small">
              <InputLabel>{t('settings.tileStyle')}</InputLabel>
              <Select
                label={t('settings.tileStyle')}
                value={draft.tileStyle}
                onChange={(e) => setDraft({ ...draft, tileStyle: e.target.value as Settings['tileStyle'] })}
                inputProps={{ 'data-testid': 'tile-style' }}
              >
                <MenuItem value="regular">{t('settings.tileRegular')}</MenuItem>
                <MenuItem value="black">{t('settings.tileBlack')}</MenuItem>
              </Select>
            </FormControl>
            <FormControlLabel
              control={<Switch checked={draft.showTileLabels} onChange={(e) => setDraft({ ...draft, showTileLabels: e.target.checked })} />}
              label={t('settings.tileLabels')}
            />
            <FormControlLabel
              control={
                <Switch checked={draft.autoRiichiDiscard} onChange={(e) => setDraft({ ...draft, autoRiichiDiscard: e.target.checked })} />
              }
              label={t('settings.autoRiichi')}
            />
            <FormControlLabel
              control={<Switch checked={draft.voice} onChange={(e) => setDraft({ ...draft, voice: e.target.checked })} data-testid="voice-switch" />}
              label="Character voices on calls (Japanese)"
            />
            <Box>
              <Typography gutterBottom>Voice volume: {Math.round(draft.voiceVolume * 100)}%</Typography>
              <Slider
                min={0}
                max={1}
                step={0.05}
                disabled={!draft.voice}
                value={draft.voiceVolume}
                onChange={(_, v) => setDraft({ ...draft, voiceVolume: v as number })}
              />
            </Box>
            <Box>
              <Typography gutterBottom>{t('settings.botDelay', { ms: draft.botDelayMs })}</Typography>
              <Slider min={0} max={2000} step={100} value={draft.botDelayMs} onChange={(_, v) => setDraft({ ...draft, botDelayMs: v as number })} />
            </Box>
          </Stack>
        )}
        {tab === 1 && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              {t('settings.networkHelp')}
            </Typography>
            <Stack direction="row" spacing={1}>
              <TextField label={t('settings.peerHost')} placeholder="0.peerjs.com" value={net.peerHost ?? ''} onChange={(e) => setNet({ peerHost: e.target.value })} fullWidth size="small" />
              <TextField label={t('settings.port')} type="number" value={net.peerPort ?? ''} onChange={(e) => setNet({ peerPort: e.target.value ? Number(e.target.value) : undefined })} sx={{ width: 110 }} size="small" />
            </Stack>
            <Stack sx={{ alignItems: "center" }} direction="row" spacing={1}>
              <TextField label={t('settings.path')} placeholder="/" value={net.peerPath ?? ''} onChange={(e) => setNet({ peerPath: e.target.value })} size="small" fullWidth />
              <FormControlLabel control={<Switch checked={net.peerSecure ?? true} onChange={(e) => setNet({ peerSecure: e.target.checked })} />} label={t('settings.tls')} />
            </Stack>
            <TextField label={t('settings.turnUrl')} placeholder="turn:turn.example.com:3478" value={net.turnUrl ?? ''} onChange={(e) => setNet({ turnUrl: e.target.value })} size="small" />
            <Stack direction="row" spacing={1}>
              <TextField label={t('settings.turnUser')} value={net.turnUsername ?? ''} onChange={(e) => setNet({ turnUsername: e.target.value })} size="small" fullWidth />
              <TextField label={t('settings.turnCredential')} type="password" value={net.turnCredential ?? ''} onChange={(e) => setNet({ turnCredential: e.target.value })} size="small" fullWidth />
            </Stack>
          </Stack>
        )}
        {tab === 2 && (
          <Stack spacing={2}>
            <Alert severity={model.status === 'available' ? 'success' : 'info'} data-testid="lm-status">
              {t('settings.lmStatus', { status: t(statusKey(model)) })}
            </Alert>
            <ModelDownload />
            <Typography variant="subtitle2">OpenAI</Typography>
            <TextField label={t('settings.openaiKey')} type="password" value={ai.openaiKey} onChange={(e) => setAi({ openaiKey: e.target.value })} size="small" slotProps={{ htmlInput: { 'data-testid': 'openai-key' } }} />
            <Stack direction="row" spacing={1}>
              <Autocomplete
                freeSolo
                options={OPENAI_MODELS}
                value={ai.openaiModel}
                onInputChange={(_, v) => setAi({ openaiModel: v })}
                renderInput={(p) => <TextField {...p} label={t('settings.model')} size="small" />}
                sx={{ flex: 1 }}
              />
              <TextField label={t('settings.baseUrl')} value={ai.openaiBaseUrl} onChange={(e) => setAi({ openaiBaseUrl: e.target.value })} size="small" sx={{ flex: 1 }} />
            </Stack>
            <Typography variant="subtitle2">Anthropic</Typography>
            <TextField label={t('settings.anthropicKey')} type="password" value={ai.anthropicKey} onChange={(e) => setAi({ anthropicKey: e.target.value })} size="small" slotProps={{ htmlInput: { 'data-testid': 'anthropic-key' } }} />
            <Autocomplete
              freeSolo
              options={ANTHROPIC_MODELS}
              value={ai.anthropicModel}
              onInputChange={(_, v) => setAi({ anthropicModel: v })}
              renderInput={(p) => <TextField {...p} label={t('settings.model')} size="small" />}
            />
            <Typography variant="caption" color="text.secondary">
              {t('settings.keysNote')}
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          data-testid="settings-save"
          onClick={() => {
            onSave(draft);
            onClose();
          }}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
