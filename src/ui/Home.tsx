/** Main menu: the player's character on one side, the three ways to play on the other. */
import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import EditIcon from '@mui/icons-material/Edit';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Settings } from '../session/settings';
import { normalizeRoom, randomRoomCode } from '../net/mesh';
import { LANGUAGES, LangPreference } from '../i18n';
import { navigate } from './hooks';
import { ProfileDialog } from './ProfileDialog';
import { bustUrl } from './avatars/Avatar';
import { useT } from './i18n';
import { TileFace } from './tiles/TileFace';
import { CREAM, GOLD, darkButton, dialogPaper, lacquer } from './skin';

/** one honor tile per way to play */
const CHUN = 132;
const HATSU = 128;
const TON = 108;

/** Room code from what the player typed: a code, or a pasted invite link */
export function roomFromInput(text: string): string {
  return normalizeRoom(/#\/(?:room|host)\/([^/?#\s]+)/.exec(text)?.[1] ?? text);
}

export function Home({
  settings,
  onSettings,
  onOpenSettings,
}: {
  settings: Settings;
  onSettings: (s: Settings) => void;
  onOpenSettings: () => void;
}) {
  const [dialog, setDialog] = useState<'profile' | 'join' | 'about' | null>(null);
  const close = () => setDialog(null);
  const { t, character } = useT();
  const c = character(settings.avatar);
  const name = settings.name || c.name;
  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', maxWidth: 1180, mx: 'auto', px: { xs: 2, md: 4 }, py: 2 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
        <Select
          size="small"
          value={settings.language}
          onChange={(e) => onSettings({ ...settings, language: e.target.value as LangPreference })}
          inputProps={{ 'aria-label': t('common.language'), 'data-testid': 'language-select' }}
          sx={{ minWidth: 120, color: CREAM }}
        >
          <MenuItem value="auto">{t('lang.auto')}</MenuItem>
          {LANGUAGES.map((l) => (
            <MenuItem key={l.id} value={l.id}>
              {l.label}
            </MenuItem>
          ))}
        </Select>
        <Tooltip title={t('home.about')}>
          <IconButton onClick={() => setDialog('about')} aria-label={t('home.about')} sx={darkButton}>
            <InfoOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={t('common.settings')}>
          <IconButton onClick={onOpenSettings} aria-label="settings" data-testid="open-settings" sx={darkButton}>
            <SettingsIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'center',
          justifyContent: 'center',
          gap: { xs: 3, md: 8 },
          py: 2,
        }}
      >
        <Stack sx={{ alignItems: 'center', order: { xs: 2, md: 1 }, flexShrink: 0 }}>
          <Box
            sx={{
              ...lacquer,
              display: { xs: 'none', md: 'block' },
              position: 'relative',
              px: 2.5,
              py: 1.25,
              mb: 2.5,
              background: '#fff6ec',
              color: '#4a2230',
              fontWeight: 600,
              '&::after': {
                content: '""',
                position: 'absolute',
                left: '50%',
                bottom: -10,
                ml: '-10px',
                border: '10px solid transparent',
                borderBottom: 0,
                borderTopColor: '#fff6ec',
              },
            }}
          >
            {t('home.greeting', { name })}
          </Box>
          <ButtonBase
            onClick={() => setDialog('profile')}
            aria-label={t('home.editProfile')}
            data-testid="open-profile"
            sx={{
              fontFamily: 'inherit',
              flexDirection: 'column',
              borderRadius: 4,
              '&:hover .portrait': { transform: 'translateY(-4px)' },
              '&.Mui-focusVisible': { outline: `2px solid ${GOLD}`, outlineOffset: 6 },
            }}
          >
            <Box
              component="img"
              className="portrait"
              src={bustUrl(c.id)}
              alt=""
              draggable={false}
              sx={{ display: 'block', height: { xs: 200, md: 430 }, aspectRatio: '613 / 760', objectFit: 'contain', maskImage: 'linear-gradient(#000 78%, transparent 98%)', transition: 'transform .2s', filter: 'drop-shadow(0 10px 24px rgba(0,0,0,.45))' }}
            />
            <Box sx={{ ...lacquer, mt: { xs: -2, md: -4 }, position: 'relative', minWidth: { xs: 180, md: 240 }, px: 2, py: 1 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'center' }}>
                <Typography data-testid="profile-name" noWrap sx={{ fontWeight: 800, fontSize: { xs: 16, md: 20 }, color: '#fff', maxWidth: 220 }}>
                  {name}
                </Typography>
                <EditIcon sx={{ fontSize: 16, color: GOLD }} />
              </Stack>
              <Typography sx={{ fontSize: 13, color: GOLD }}>{c.title}</Typography>
            </Box>
          </ButtonBase>
        </Stack>

        <Box sx={{ order: { xs: 1, md: 2 }, width: '100%', maxWidth: 470, display: 'contents', '@media (min-width:900px)': { display: 'block' } }}>
          <Box sx={{ order: 1, textAlign: { xs: 'center', md: 'left' }, mb: { md: 4 } }}>
            <Typography sx={{ color: GOLD, letterSpacing: 10, fontSize: { xs: 16, md: 22 }, fontWeight: 700 }}>浪人麻雀</Typography>
            <Typography component="h1" sx={{ fontSize: { xs: 38, md: 58 }, fontWeight: 800, lineHeight: 1.05 }}>
              Ronin Mahjong
            </Typography>
          </Box>
          <Stack spacing={1.5} sx={{ order: 3, width: '100%', maxWidth: 470 }}>
            <ModeButton tile={CHUN} color="#a52c45" title={t('home.playLocal')} text={t('home.playLocalText')} onClick={() => navigate('/local')} testId="play-local" large />
            <ModeButton tile={HATSU} color="#2f6b4f" title={t('home.host')} text={t('home.hostText')} onClick={() => navigate(`/host/${randomRoomCode()}`)} testId="host-room" />
            <ModeButton tile={TON} color="#354a8c" title={t('home.joinRoom')} text={t('home.joinRoomText')} onClick={() => setDialog('join')} testId="open-join" />
          </Stack>
        </Box>
      </Box>

      <ProfileDialog open={dialog === 'profile'} settings={settings} onSettings={onSettings} onClose={close} />
      <JoinDialog open={dialog === 'join'} onClose={close} />
      <Dialog slotProps={dialogPaper} open={dialog === 'about'} onClose={close} maxWidth="xs">
        <DialogTitle>Ronin Mahjong</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>{t('home.tagline')}</Typography>
          <Typography variant="body2" color="text.secondary">
            {t('home.footer')}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>{t('common.ok')}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function ModeButton({
  tile,
  color,
  title,
  text,
  onClick,
  testId,
  large,
}: {
  tile: number;
  color: string;
  title: string;
  text: string;
  onClick: () => void;
  testId: string;
  large?: boolean;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      data-testid={testId}
      sx={{
        ...lacquer,
        fontFamily: 'inherit',
        width: '100%',
        justifyContent: 'flex-start',
        textAlign: 'left',
        gap: 2,
        px: 2,
        py: large ? 2 : 1.25,
        background: `linear-gradient(100deg, ${color} 0%, ${color}cc 45%, #241c2c 130%)`,
        transition: 'transform .15s, border-color .15s',
        '&:hover': { transform: 'translateX(6px)', borderColor: GOLD },
        '&.Mui-focusVisible': { outline: `2px solid ${GOLD}`, outlineOffset: 2 },
      }}
    >
      <Box aria-hidden sx={{ width: large ? 48 : 36, height: large ? 64 : 48, flexShrink: 0, transform: 'rotate(-6deg)', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.45))' }}>
        <TileFace tile={tile} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box data-testid={`${testId}-title`} sx={{ fontWeight: 800, fontSize: large ? 24 : 18, lineHeight: 1.25 }}>
          {title}
        </Box>
        <Box sx={{ fontSize: 14, color: CREAM, mt: 0.25 }}>{text}</Box>
      </Box>
      <ChevronRightIcon sx={{ color: GOLD }} />
    </ButtonBase>
  );
}

function JoinDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const [text, setText] = useState('');
  const code = roomFromInput(text);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (code.length >= 3) navigate(`/room/${code}`);
  };
  return (
    <Dialog slotProps={dialogPaper} open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>{t('home.joinRoom')}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {t('home.joinHelp')}
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label={t('home.roomCode')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            sx={{ mt: 0.5 }}
            slotProps={{ htmlInput: { 'data-testid': 'room-code', autoCapitalize: 'none', autoComplete: 'off', spellCheck: false } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={code.length < 3} data-testid="join-room">
            {t('home.join')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
