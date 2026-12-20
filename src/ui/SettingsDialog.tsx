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
import { ANTHROPIC_MODELS, OPENAI_MODELS, languageModelAvailability } from '../ai/providers';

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
  const [lmStatus, setLmStatus] = useState<string>('checking…');
  useEffect(() => {
    if (open) {
      setDraft(settings);
      void languageModelAvailability().then(setLmStatus);
    }
  }, [open, settings]);
  const net = draft.network;
  const ai = draft.ai;
  const setNet = (p: Partial<Settings['network']>) => setDraft({ ...draft, network: { ...net, ...p } });
  const setAi = (p: Partial<Settings['ai']>) => setDraft({ ...draft, ai: { ...ai, ...p } });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" data-testid="settings-dialog">
      <DialogTitle>Settings</DialogTitle>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
        <Tab label="Gameplay" />
        <Tab label="Network" />
        <Tab label="AI agents" data-testid="settings-ai-tab" />
      </Tabs>
      <DialogContent dividers sx={{ minHeight: 320 }}>
        {tab === 0 && (
          <Stack spacing={2}>
            <FormControlLabel
              control={<Switch checked={draft.showTileLabels} onChange={(e) => setDraft({ ...draft, showTileLabels: e.target.checked })} />}
              label="Show tile labels (e.g. 5m) on tiles"
            />
            <FormControlLabel
              control={
                <Switch checked={draft.autoRiichiDiscard} onChange={(e) => setDraft({ ...draft, autoRiichiDiscard: e.target.checked })} />
              }
              label="Auto-discard after riichi when nothing else is possible"
            />
            <Box>
              <Typography gutterBottom>Bot thinking time: {draft.botDelayMs} ms</Typography>
              <Slider min={0} max={2000} step={100} value={draft.botDelayMs} onChange={(_, v) => setDraft({ ...draft, botDelayMs: v as number })} />
            </Box>
          </Stack>
        )}
        {tab === 1 && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Peers find each other through a PeerJS signalling server (default: the free PeerJS cloud). Game traffic flows
              directly between browsers over WebRTC. Add a TURN server if players are behind strict NATs.
            </Typography>
            <Stack direction="row" spacing={1}>
              <TextField label="PeerJS host" placeholder="0.peerjs.com" value={net.peerHost ?? ''} onChange={(e) => setNet({ peerHost: e.target.value })} fullWidth size="small" />
              <TextField label="Port" type="number" value={net.peerPort ?? ''} onChange={(e) => setNet({ peerPort: e.target.value ? Number(e.target.value) : undefined })} sx={{ width: 110 }} size="small" />
            </Stack>
            <Stack sx={{ alignItems: "center" }} direction="row" spacing={1}>
              <TextField label="Path" placeholder="/" value={net.peerPath ?? ''} onChange={(e) => setNet({ peerPath: e.target.value })} size="small" fullWidth />
              <FormControlLabel control={<Switch checked={net.peerSecure ?? true} onChange={(e) => setNet({ peerSecure: e.target.checked })} />} label="TLS" />
            </Stack>
            <TextField label="TURN URL" placeholder="turn:turn.example.com:3478" value={net.turnUrl ?? ''} onChange={(e) => setNet({ turnUrl: e.target.value })} size="small" />
            <Stack direction="row" spacing={1}>
              <TextField label="TURN username" value={net.turnUsername ?? ''} onChange={(e) => setNet({ turnUsername: e.target.value })} size="small" fullWidth />
              <TextField label="TURN credential" type="password" value={net.turnCredential ?? ''} onChange={(e) => setNet({ turnCredential: e.target.value })} size="small" fullWidth />
            </Stack>
          </Stack>
        )}
        {tab === 2 && (
          <Stack spacing={2}>
            <Alert severity={lmStatus === 'available' ? 'success' : 'info'} data-testid="lm-status">
              Built-in browser model (LanguageModel / Prompt API): <b>{lmStatus}</b>. It is free and runs on your device
              (Chrome with Gemini Nano). Without it, AI seats fall back to the rule-based bot.
            </Alert>
            <Typography variant="subtitle2">OpenAI</Typography>
            <TextField label="OpenAI API key" type="password" value={ai.openaiKey} onChange={(e) => setAi({ openaiKey: e.target.value })} size="small" slotProps={{ htmlInput: { 'data-testid': 'openai-key' } }} />
            <Stack direction="row" spacing={1}>
              <Autocomplete
                freeSolo
                options={OPENAI_MODELS}
                value={ai.openaiModel}
                onInputChange={(_, v) => setAi({ openaiModel: v })}
                renderInput={(p) => <TextField {...p} label="Model" size="small" />}
                sx={{ flex: 1 }}
              />
              <TextField label="Base URL (optional)" value={ai.openaiBaseUrl} onChange={(e) => setAi({ openaiBaseUrl: e.target.value })} size="small" sx={{ flex: 1 }} />
            </Stack>
            <Typography variant="subtitle2">Anthropic</Typography>
            <TextField label="Anthropic API key" type="password" value={ai.anthropicKey} onChange={(e) => setAi({ anthropicKey: e.target.value })} size="small" slotProps={{ htmlInput: { 'data-testid': 'anthropic-key' } }} />
            <Autocomplete
              freeSolo
              options={ANTHROPIC_MODELS}
              value={ai.anthropicModel}
              onInputChange={(_, v) => setAi({ anthropicModel: v })}
              renderInput={(p) => <TextField {...p} label="Model" size="small" />}
            />
            <Typography variant="caption" color="text.secondary">
              Keys are stored only in this browser (localStorage) and sent directly to the provider when an AI seat you host
              makes a decision. Only the host's keys are used.
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          data-testid="settings-save"
          onClick={() => {
            onSave(draft);
            onClose();
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
