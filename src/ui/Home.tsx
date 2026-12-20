import { useState } from 'react';
import { Box, Button, Card, CardContent, Container, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import WifiIcon from '@mui/icons-material/Wifi';
import LoginIcon from '@mui/icons-material/Login';
import { Settings } from '../session/settings';
import { normalizeRoom, randomRoomCode } from '../net/mesh';
import { navigate } from './hooks';
import { AvatarPicker } from './AvatarPicker';
import { Avatar } from './avatars/Avatar';
import { characterById } from './avatars/characters';
import { TileFace } from './tiles/TileFace';

export function Home({
  settings,
  onSettings,
  onOpenSettings,
}: {
  settings: Settings;
  onSettings: (s: Settings) => void;
  onOpenSettings: () => void;
}) {
  const [code, setCode] = useState('');
  const c = characterById(settings.avatar);
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
      <Stack sx={{ alignItems: "center", justifyContent: "space-between" }} direction="row">
        <Box>
          <Typography variant="overline" color="secondary" sx={{ letterSpacing: 4 }}>
            浪人麻雀
          </Typography>
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: 40, md: 56 }, lineHeight: 1 }}>
            Ronin Mahjong
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Fair, serverless, peer-to-peer Japanese Riichi Mahjong. No dealer to trust — the wall is shuffled with
            mental-poker cryptography.
          </Typography>
        </Box>
        <Tooltip title="Settings">
          <IconButton onClick={onOpenSettings} aria-label="settings" data-testid="open-settings">
            <SettingsIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction="row" spacing={0.5} sx={{ my: 3, height: 44 }} aria-hidden>
        {[0, 4, 8, 36, 40, 44, 72, 76, 80, 108, 124, 128, 132, 16].map((t) => (
          <Box key={t} sx={{ width: 33, height: 44 }}>
            <TileFace tile={t} />
          </Box>
        ))}
      </Stack>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack sx={{ alignItems: "center" }} direction={{ xs: 'column', sm: 'row' }} spacing={3}>
            <Box sx={{ borderRadius: '50%', overflow: 'hidden', width: 112, height: 112, flexShrink: 0 }}>
              <Avatar id={settings.avatar} expression="happy" size={112} />
            </Box>
            <Box sx={{ flex: 1, width: '100%' }}>
              <TextField
                label="Your name"
                value={settings.name}
                placeholder={c.name}
                onChange={(e) => onSettings({ ...settings, name: e.target.value.slice(0, 20) })}
                fullWidth
                size="small"
                slotProps={{ htmlInput: { 'data-testid': 'name-input' } }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, mb: 0.5 }}>
                Choose your character
              </Typography>
              <AvatarPicker value={settings.avatar} onChange={(avatar) => onSettings({ ...settings, avatar })} />
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6">Play now</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              You against three bots or AI agents, right in this browser.
            </Typography>
            <Button variant="contained" size="large" fullWidth startIcon={<SmartToyIcon />} onClick={() => navigate('/local')} data-testid="play-local">
              Play vs bots
            </Button>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6">Play online</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Host a room and share the link, or join with a code.
            </Typography>
            <Button
              variant="contained"
              color="secondary"
              fullWidth
              startIcon={<WifiIcon />}
              onClick={() => navigate(`/host/${randomRoomCode()}`)}
              data-testid="host-room"
            >
              Host a room
            </Button>
            <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
              <TextField
                size="small"
                placeholder="Room code"
                value={code}
                onChange={(e) => setCode(normalizeRoom(e.target.value))}
                slotProps={{ htmlInput: { 'data-testid': 'room-code' } }}
                fullWidth
              />
              <Button variant="outlined" startIcon={<LoginIcon />} disabled={code.length < 3} onClick={() => navigate(`/room/${code}`)} data-testid="join-room">
                Join
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 4, textAlign: 'center' }}>
        Networking: WebRTC via dandelion-mesh (Raft) · Fair deal: mental-poker-toolkit (SRA) · Rules: Tenhou/Mahjong Soul style
      </Typography>
    </Container>
  );
}
