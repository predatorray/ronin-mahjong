import { useEffect, useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { GameSession } from '../../session/session';
import { Avatar } from '../avatars/Avatar';
import { useT } from '../i18n';
import { speak } from '../voice';

export function FinalDialog({ session, onLeave }: { session: GameSession; onLeave: () => void }) {
  const st = session.state;
  const { t, character } = useT();
  const final = st.final!;
  const winner = st.seats[final[0].seat];
  const lastSeat = final[final.length - 1].seat;
  const [talking, setTalking] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const say = async (seat: number, line: 'win' | 'lose') => {
      const ms = await speak(st.seats[seat].avatar, line);
      if (!live) return 0;
      if (ms > 0) {
        setTalking(seat);
        await new Promise((r) => timers.push(setTimeout(r, ms)));
        if (live) setTalking(null);
      }
      return ms;
    };
    timers.push(
      setTimeout(async () => {
        await say(final[0].seat, 'win');
        if (live) timers.push(setTimeout(() => void say(lastSeat, 'lose'), 350));
      }, 400),
    );
    return () => {
      live = false;
      timers.forEach(clearTimeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog open maxWidth="sm" fullWidth data-testid="final-dialog">
      <DialogTitle>
        <Typography component="div" variant="h5">{t('final.title')}</Typography>
        <Typography component="div" color="secondary">“{character(winner.avatar).lines.win}” — {winner.name}</Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5}>
          {final.map((f) => (
            <Stack sx={{ alignItems: "center" }} key={f.seat} direction="row" spacing={2} data-testid={`final-rank-${f.rank}`}>
              <Typography variant="h4" sx={{ width: 36, color: f.rank === 1 ? 'secondary.main' : 'text.secondary' }}>
                {f.rank}
              </Typography>
              <Box sx={{ borderRadius: '50%', overflow: 'hidden', width: 56, height: 56 }}>
                <Avatar id={st.seats[f.seat].avatar} size={56} expression={f.rank === 1 ? 'happy' : f.rank === 4 ? 'sad' : 'neutral'} talking={talking === f.seat} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 700 }}>{st.seats[f.seat].name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('final.points', { n: f.score.toLocaleString() })}
                </Typography>
              </Box>
              <Typography variant="h6" sx={{ color: f.points >= 0 ? 'success.main' : 'error.main' }}>
                {f.points > 0 ? '+' : ''}
                {f.points.toFixed(1)}
              </Typography>
            </Stack>
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
          {t('final.caption', { n: st.history.length, uma: st.rules.uma.join('/') })}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onLeave} data-testid="final-home">
          {t('final.home')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
