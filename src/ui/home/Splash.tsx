/** Shown while the pictures of the home page are loaded: the logo, and a blossom that turns. */
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { artUrl, logoUrl, preloadArt } from '../kit/art';
import { PLUM } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { homeArt } from './Home';

/** not so short that it only flickers, and not forever on a bad connection (ms) */
const SHORTEST = 900;
const LONGEST = 6000;

export function Splash({ done }: { done: () => void }) {
  const m = useMetrics();
  const { t, lang } = useT();
  const { settings } = useApp();
  // the page has shown the same logo while the game was loading
  const [open, setOpen] = useState(() => !!document.querySelector<HTMLImageElement>('#shell-logo')?.complete);
  // as large as in the scenery of the home page, and in the page before the game has loaded (site/site.css)
  const size = Math.min(m.h, m.w * 1.25) * 1.16;

  useEffect(() => {
    let live = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    void preloadArt([logoUrl(lang), artUrl('art_blossom.png'), artUrl('art_emblem.webp')]).then(() => live && setOpen(true));
    void Promise.race([Promise.all([preloadArt(homeArt(settings.avatar, lang)), wait(SHORTEST)]), wait(LONGEST)]).then(() => live && done());
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Box
      role="img"
      aria-label={t('app.name')}
      data-testid="splash"
      sx={{
        // in the page, because somebody may already read the text below
        position: 'relative',
        height: '100svh',
        overflow: 'hidden',
        background: '#ffd9e6',
        '& img': { position: 'absolute', opacity: open ? 1 : 0, transition: 'opacity .3s, scale .5s cubic-bezier(.3,1.5,.6,1)' },
        '@keyframes splash-turn': { to: { transform: 'rotate(360deg)' } },
        '@media (prefers-reduced-motion: reduce)': { '& img': { animation: 'none !important' } },
      }}
    >
      <img src={artUrl('art_emblem.webp')} alt="" style={{ width: size, left: (m.w - size) / 2, top: (m.h - size) / 2, animation: 'splash-turn 180s linear infinite reverse' }} />
      <Box
        component="img"
        src={logoUrl(lang)}
        alt=""
        sx={{
          left: '50%',
          top: '43%',
          translate: '-50% -50%',
          scale: open ? '1' : '.5',
          maxWidth: Math.min(m(330), m.w * (m.portrait ? 0.76 : 0.5)),
          maxHeight: m.h * 0.46,
          filter: `drop-shadow(0 ${m(4)}px ${m(6)}px rgba(91,34,69,.25))`,
        }}
      />
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: m.portrait ? '66%' : '70%', px: 2, textAlign: 'center', fontSize: 18, lineHeight: 1.3, fontWeight: 800, color: PLUM }}>{t('app.tagline')}</Box>
      <img src={artUrl('art_blossom.png')} alt="" style={{ width: m(46), left: (m.w - m(46)) / 2, top: m.h * 0.79 - m(23), animation: 'splash-turn 2.4s linear infinite' }} />
    </Box>
  );
}
