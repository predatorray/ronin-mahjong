/** A player at the table: portrait, name, riichi and connection, and what they just called. */
import { useEffect, useState } from 'react';
import { Box, ButtonBase } from '@mui/material';
import WifiOffRounded from '@mui/icons-material/WifiOffRounded';
import type { Bubble } from '../../session/session';
import type { SeatInfo } from '../../game/types';
import type { MessageKey } from '../../i18n/en';
import { speak } from '../audio/voice';
import { Avatar } from '../avatars/Avatar';
import { Expression, characterById } from '../avatars/characters';
import { useT } from '../i18n';
import { Pill } from '../kit/candy';
import { GOLD, PLUM, alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { BIG_CALLS } from './CallCutIn';
import type { Point } from './geometry';

export interface PlayerPlateProps {
  turn: number;
  player: SeatInfo;
  at: Point;
  mood: Expression;
  active: boolean;
  riichi: boolean;
  bubble?: Bubble;
  /** set for a player without a connection */
  offline?: () => void;
}

export function PlayerPlate({ turn, player, at, mood, active, riichi, bubble, offline }: PlayerPlateProps) {
  const m = useMetrics();
  const { t } = useT();
  const talking = useVoice(bubble);
  const size = m(turn === 0 ? 46 : 42);
  const call = bubble?.line && !BIG_CALLS.has(bubble.line) ? bubble.line : null;
  return (
    <Box
      data-testid={`seat-badge-${turn}`}
      sx={{ position: 'absolute', zIndex: 4, left: at.x, top: at.y, transform: 'translate(-50%, -50%)', display: 'grid', justifyItems: 'center' }}
    >
      <Box
        sx={{
          position: 'relative',
          borderRadius: '50%',
          border: `${m(3)}px solid ${active ? GOLD : '#fff'}`,
          boxShadow: active ? `0 0 ${m(9)}px ${m(3)}px ${alpha(GOLD, 0.75)}` : `0 ${m(2)}px ${m(6)}px rgba(0,0,0,.25)`,
          transition: 'border-color .2s, box-shadow .2s',
        }}
      >
        <Box sx={{ filter: offline ? 'grayscale(1)' : undefined }}>
          <Avatar id={player.avatar} size={size} expression={mood} talking={talking} idle />
        </Box>
        {riichi && (
          <Box
            sx={{
              position: 'absolute',
              // on a phone the player on the right sits at the edge of the screen
              ...(m.portrait && turn === 1 ? { right: '58%' } : { left: '58%' }),
              top: -m(5),
              px: `${m(5)}px`,
              py: `${m(1)}px`,
              borderRadius: 99,
              border: '1px solid #fff',
              background: '#e5283f',
              color: '#fff',
              fontSize: m(9),
              fontWeight: 800,
              lineHeight: 1.3,
              whiteSpace: 'nowrap',
            }}
          >
            {t('action.riichi')}
          </Box>
        )}
      </Box>
      <Box sx={{ position: 'relative', mt: `${-m(7)}px`, maxWidth: m(offline ? 120 : 86), lineHeight: 1 }}>
        {offline ? (
          <ButtonBase onClick={offline} data-testid={`offline-${turn}`} sx={{ fontFamily: 'inherit', borderRadius: 99, '&.Mui-focusVisible': { outline: '2px solid #fff' } }}>
            <Pill icon={WifiOffRounded} color="#b23a52" size={10}>
              {t('table.offline')}
            </Pill>
          </ButtonBase>
        ) : (
          <Pill color={alpha(PLUM, 0.88)} size={10.5}>
            {player.name}
          </Pill>
        )}
      </Box>
      {call && (
        <Box
          key={bubble!.id}
          data-testid={`bubble-${turn}`}
          sx={{
            position: 'absolute',
            zIndex: 1,
            // the player's own is above the play aids
            top: turn === 2 ? m(8) : turn === 0 ? -m(34) : -m(2),
            // towards the middle of the table
            ...(turn === 1 || (m.portrait && turn === 2) ? { right: '78%' } : { left: '78%' }),
            px: `${m(16)}px`,
            py: `${m(5)}px`,
            borderRadius: 99,
            border: `${m(3)}px solid #fff`,
            background: characterById(player.avatar).accent,
            boxShadow: '0 3px 8px rgba(0,0,0,.3)',
            color: '#fff',
            fontSize: m(24),
            fontWeight: 900,
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            textShadow: '0 1.5px 0 rgba(0,0,0,.25)',
            pointerEvents: 'none',
            transform: 'rotate(-5deg)',
            '@keyframes call-pop': { from: { transform: 'rotate(-5deg) scale(.3)', opacity: 0 } },
            '@keyframes call-out': { to: { opacity: 0 } },
            animation: 'call-pop .3s cubic-bezier(.3,1.6,.6,1), call-out .3s ease-in 1.7s forwards',
          }}
        >
          {t(`action.${call}` as MessageKey)}
        </Box>
      )}
    </Box>
  );
}

/** Speaks the line of a bubble once; true while the mouth should move. */
function useVoice(bubble?: Bubble): boolean {
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    if (!bubble?.line || !bubble.avatar) return;
    let off: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    void speak(bubble.avatar, bubble.line, bubble.id).then((ms) => {
      if (!live || ms <= 0) return;
      setTalking(true);
      off = setTimeout(() => setTalking(false), ms);
    });
    return () => {
      live = false;
      clearTimeout(off);
      setTalking(false);
    };
  }, [bubble?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return talking;
}
