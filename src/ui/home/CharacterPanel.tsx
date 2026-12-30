/** Choose a name and a character. */
import { useEffect, useState } from 'react';
import { Box, ButtonBase } from '@mui/material';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { speak } from '../audio/voice';
import { frameUrl, preloadCharacter } from '../avatars/Avatar';
import { CHARACTERS } from '../avatars/characters';
import { CandyButton } from '../kit/candy';
import { PLUM, alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { CuteField, Panel } from '../kit/panel';
import { Bust } from '../kit/scenery';

export function CharacterPanel() {
  const m = useMetrics();
  const { t, character } = useT();
  const { settings, update, close, play } = useApp();
  const [name, setName] = useState(settings.name);
  const [chosen, setChosen] = useState(settings.avatar);
  const c = character(chosen);
  useEffect(() => CHARACTERS.forEach((x) => preloadCharacter(x.id)), []);

  const done = () => {
    update({ name: name.trim(), avatar: chosen });
    close();
  };

  return (
    <Panel title={t('home.chooseCharacter')} width={720} height={m.portrait ? undefined : 370} close={done} data-testid="character-panel">
      <Box sx={{ height: '100%', display: 'grid', gridTemplateColumns: m.portrait ? '1fr' : `${m(236)}px 1fr` }}>
        <Box
          component="button"
          tabIndex={-1}
          onClick={() => void speak(c.id, 'win')}
          sx={{ all: 'unset', cursor: 'pointer', position: 'relative', overflow: 'hidden', height: m.portrait ? m(210) : '100%', background: `linear-gradient(${c.bg[0]}, ${c.bg[1]})` }}
        >
          <Box sx={{ position: 'absolute', top: m(4), left: '50%', transform: 'translateX(-50%)' }}>
            <Bust character={c.id} height={m(340)} />
          </Box>
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              pt: `${m(26)}px`,
              pb: `${m(8)}px`,
              textAlign: 'center',
              color: '#fff',
              lineHeight: 1.2,
              textShadow: '0 1px 3px rgba(0,0,0,.45)',
              background: `linear-gradient(${alpha(c.accent, 0)}, ${alpha(c.accent, 0.9)})`,
            }}
          >
            <Box sx={{ fontSize: m(20), fontWeight: 900 }}>{c.name}</Box>
            <Box sx={{ fontSize: m(12), fontWeight: 600 }}>{c.title}</Box>
          </Box>
        </Box>
        <Box
          component="form"
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            done();
          }}
          sx={{ minWidth: 0, p: `${m(12)}px`, display: 'grid', alignContent: 'space-between', gap: `${m(9)}px` }}
        >
          <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: `${m(10)}px`, fontSize: m(13), fontWeight: 800, whiteSpace: 'nowrap' }}>
            {t('home.yourName')}
            <CuteField label={t('home.yourName')} testId="name-input" value={name} placeholder={c.name} maxLength={16} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
          </Box>
          <Box role="radiogroup" aria-label={t('home.chooseCharacter')} sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: `${m(8)}px` }}>
            {CHARACTERS.map(({ id }) => {
              const x = character(id);
              const on = id === chosen;
              return (
                <ButtonBase
                  key={id}
                  disableRipple
                  role="radio"
                  aria-checked={on}
                  aria-label={x.name}
                  data-testid={`avatar-${id}`}
                  onClick={() => {
                    setChosen(id);
                    play('tap');
                    void speak(id, 'pon');
                  }}
                  sx={{
                    display: 'block',
                    fontFamily: 'inherit',
                    overflow: 'hidden',
                    borderRadius: `${m(15)}px`,
                    border: `${m(on ? 3 : 2)}px solid ${on ? x.accent : '#fff'}`,
                    boxShadow: `0 ${m(2)}px ${m(4)}px ${alpha(x.accent, on ? 0.4 : 0.15)}`,
                    background: `linear-gradient(${x.bg[0]}, ${x.bg[1]})`,
                    transition: 'transform .12s',
                    '@media (hover: hover)': { '&:hover': { transform: 'translateY(-2px)' } },
                    '&.Mui-focusVisible': { outline: `2px solid ${PLUM}`, outlineOffset: 1 },
                  }}
                >
                  <img src={frameUrl(id, on ? 'happy' : 'neutral')} alt="" draggable={false} style={{ display: 'block', width: '100%', height: m(65), objectFit: 'cover' }} />
                  <Box sx={{ height: m(21), fontSize: m(12), fontWeight: 800, lineHeight: `${m(21)}px`, color: on ? '#fff' : PLUM, background: on ? x.accent : '#fff' }}>{x.name}</Box>
                </ButtonBase>
              );
            })}
          </Box>
          <CandyButton wide icon={FavoriteRounded} size={17} type="submit" data-testid="profile-done">
            {t('home.select', { name: c.name })}
          </CandyButton>
        </Box>
      </Box>
    </Panel>
  );
}
