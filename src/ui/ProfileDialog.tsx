import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { Settings } from '../session/settings';
import { AvatarPicker } from './AvatarPicker';
import { Portrait } from './widgets';
import { useT } from './i18n';
import { dialogPaper } from './skin';

/** Name and character of the local player. Changes are saved as they are made. */
export function ProfileDialog({
  open,
  settings,
  onSettings,
  onClose,
}: {
  open: boolean;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onClose: () => void;
}) {
  const { t, character } = useT();
  const c = character(settings.avatar);
  return (
    <Dialog slotProps={dialogPaper} open={open} onClose={onClose} fullWidth maxWidth="xs" data-testid="profile-dialog">
      <DialogTitle>{t('home.profile')}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 150, pt: 0.5 }}>
            <Portrait id={c.id} expression="happy" />
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6">{c.name}</Typography>
            <Typography variant="body2" color="secondary">
              {c.title}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {t('home.chooseCharacter')}
          </Typography>
          <AvatarPicker value={settings.avatar} onChange={(avatar) => onSettings({ ...settings, avatar })} size={64} />
          <TextField
            label={t('home.yourName')}
            value={settings.name}
            placeholder={c.name}
            onChange={(e) => onSettings({ ...settings, name: e.target.value.slice(0, 20) })}
            fullWidth
            size="small"
            slotProps={{ htmlInput: { 'data-testid': 'name-input' }, inputLabel: { shrink: true } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose} data-testid="profile-done">
          {t('common.done')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
