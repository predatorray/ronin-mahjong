/** The home page: the player's character in front of a landscape, and the ways into a game. */
import { useEffect, useRef, useState } from 'react';
import { Box, Menu, MenuItem } from '@mui/material';
import AutorenewRounded from '@mui/icons-material/AutorenewRounded';
import CalculateRounded from '@mui/icons-material/CalculateRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import InstallMobileRounded from '@mui/icons-material/InstallMobileRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import MenuBookRounded from '@mui/icons-material/MenuBookRounded';
import LanguageRounded from '@mui/icons-material/LanguageRounded';
import PlayCircleFilledRounded from '@mui/icons-material/PlayCircleFilledRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import { LANGUAGES, Lang, LangPreference } from '../../i18n';
import { useApp } from '../AppContext';
import { bustUrl } from '../avatars/Avatar';
import { useT } from '../i18n';
import { artUrl, logoUrl } from '../kit/art';
import { CandyButton, CandySurface, RoundButton } from '../kit/candy';
import { CANDY, CandyName, PLUM_SOFT, alpha } from '../kit/colors';
import { safe, useMetrics } from '../kit/metrics';
import { Scenery } from '../kit/scenery';
import { showSiteText } from '../siteText';
import { hasAsked, isStandalone, timeToAsk, useInstall } from '../pwa/install';
import { tileArtUrl, tileBodyUrl } from '../tiles/TileFace';
import { CharacterStage } from './CharacterStage';

/** one honor tile per way to play */
const CHUN = 132;
const HATSU = 128;
const TON = 108;

/** Everything the page shows, to be loaded before it opens. */
export function homeArt(character: string, lang: Lang): string[] {
  return [
    ...['rays.webp', 'hills.webp', 'emblem.webp', 'clouds.webp', 'branch.webp', 'petal1.png', 'petal2.png'].map((f) => artUrl(`art_${f}`)),
    bustUrl(character),
    logoUrl(lang),
    tileBodyUrl('regular'),
    ...[CHUN, HATSU, TON].map((t) => tileArtUrl('regular', t)),
  ];
}

export function Home() {
  const m = useMetrics();
  const { settings } = useApp();
  const focus = m.portrait ? { x: 0.5, y: 0.36 } : { x: m.roomy ? 0.29 : 0.3, y: 0.45 };
  return (
    // as high as the window; the text of the site is below it
    <Box component="main" data-testid="home" sx={{ position: 'relative', height: '100svh', overflow: 'hidden' }}>
      <Scenery character={settings.avatar} focus={focus} />
      <CharacterStage key={settings.avatar} character={settings.avatar} centre={focus.x} />
      <Corner />
      <Install />
      <Ways />
    </Box>
  );
}

function Corner() {
  const m = useMetrics();
  const { t, lang } = useT();
  const { settings, update, open } = useApp();
  const [languages, setLanguages] = useState<HTMLElement | null>(null);
  return (
    <Box
      component="nav"
      sx={{ position: 'absolute', zIndex: 2, top: safe.top(m(14)), left: safe.left(m(14)), display: 'grid', gap: `${m(9)}px` }}
    >
      <RoundButton icon={SettingsRounded} label={t('common.settings')} onClick={() => open({ kind: 'settings' })} data-testid="open-settings" />
      <RoundButton icon={InfoOutlined} label={t('home.about')} onClick={() => open({ kind: 'about' })} data-testid="open-about" />
      <RoundButton
        icon={LanguageRounded}
        label={t('settings.language')}
        aria-haspopup="menu"
        onClick={(e) => setLanguages(e.currentTarget)}
        data-testid="language-select"
      />
      <RoundButton icon={CalculateRounded} label={t('calc.title')} onClick={() => open({ kind: 'calculator' })} data-testid="open-calculator" />
      {!isStandalone() && <RoundButton icon={MenuBookRounded} label={t('home.guides')} onClick={() => showSiteText(lang)} data-testid="open-guides" />}
      <Menu open={!!languages} anchorEl={languages} onClose={() => setLanguages(null)} slotProps={{ list: { 'aria-label': t('settings.language') } }}>
        {[{ id: 'auto' as LangPreference, label: t('lang.auto') }, ...LANGUAGES].map((l) => (
          <MenuItem
            key={l.id}
            role="menuitemradio"
            aria-checked={settings.language === l.id}
            selected={settings.language === l.id}
            lang={l.id === 'auto' ? undefined : l.id}
            onClick={() => {
              update({ language: l.id });
              setLanguages(null);
            }}
          >
            {l.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}

/** how long the home page is shown before it suggests the installation (ms) */
const ASK_AFTER = 1500;

/** On a phone, until the game is on the home screen: opens the way to put it there. */
function Install() {
  const m = useMetrics();
  const { t } = useT();
  const { panel, open } = useApp();
  const { phone, installed } = useInstall();
  const latest = useRef({ panel, open });
  latest.current = { panel, open };

  useEffect(() => {
    if (!timeToAsk()) return;
    const timer = setTimeout(() => {
      // not in the way of what the player is doing; there is another visit
      if (latest.current.panel) return;
      hasAsked();
      latest.current.open({ kind: 'install' });
    }, ASK_AFTER);
    return () => clearTimeout(timer);
  }, []);

  if (!phone || installed) return null;
  return (
    <Box sx={{ position: 'absolute', zIndex: 2, top: safe.top(m(14)), right: safe.right(m(14)) }}>
      {m.portrait ? (
        // the logo leaves no room for a text
        <RoundButton candy="honey" icon={InstallMobileRounded} label={t('install.button')} onClick={() => open({ kind: 'install' })} data-testid="open-install" />
      ) : (
        <CandyButton candy="honey" size={13} icon={InstallMobileRounded} onClick={() => open({ kind: 'install' })} data-testid="open-install">
          {t('install.button')}
        </CandyButton>
      )}
    </Box>
  );
}

/** Name and character; opens the character picker. */
function Nameplate() {
  const m = useMetrics();
  const { t, character } = useT();
  const { settings, open } = useApp();
  const c = character(settings.avatar);
  return (
    <CandySurface
      candy="milk"
      radius={m(22)}
      depth={m(3)}
      onClick={() => open({ kind: 'characters' })}
      data-testid="open-profile"
      sx={{ gap: `${m(9)}px`, pl: `${m(16)}px`, pr: `${m(8)}px`, py: `${m(6)}px`, textAlign: 'left', maxWidth: '100%' }}
    >
      <Box sx={{ minWidth: 0, maxWidth: m(170), lineHeight: 1.15, '& > div': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }}>
        <Box data-testid="profile-name" sx={{ fontSize: m(17), fontWeight: 800 }}>
          {settings.name || c.name}
        </Box>
        <Box sx={{ fontSize: m(11), fontWeight: 600, color: PLUM_SOFT }}>{c.title}</Box>
      </Box>
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: `${m(4)}px`, px: `${m(10)}px`, py: `${m(6)}px`, borderRadius: 99, background: c.accent, color: '#fff', fontSize: m(11), whiteSpace: 'nowrap' }}
      >
        <AutorenewRounded sx={{ fontSize: m(14) }} />
        {t('home.changeCharacter')}
      </Box>
    </CandySurface>
  );
}

/** The logo and the ways into a game: on the right, or at the bottom of a phone that is held upright. */
function Ways() {
  const m = useMetrics();
  const { t, lang } = useT();
  const { saved, playLocal, host, resume, open } = useApp();
  const width = m.portrait ? Math.min(m(372), m.w - m(28)) : Math.min(m(372), m.w * 0.46);
  const logo = (
    <Box sx={{ lineHeight: 0, fontSize: 0 }}>
      <img
        src={logoUrl(lang)}
        alt={t('app.name')}
        draggable={false}
        style={{ maxWidth: width * (m.portrait ? 0.72 : 0.86), maxHeight: m(m.portrait ? 104 : m.roomy ? 190 : 118), filter: `drop-shadow(0 ${m(4)}px ${m(6)}px rgba(91,34,69,.25))` }}
      />
    </Box>
  );
  return (
    <>
      {m.portrait && <Box sx={{ position: 'absolute', top: safe.top(m(12)), left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>{logo}</Box>}
      {!m.portrait && (
        <Box sx={{ position: 'absolute', zIndex: 2, left: safe.left(m(14)), bottom: safe.bottom(m(12)), maxWidth: '50%' }}>
          <Nameplate />
        </Box>
      )}
      <Box
        sx={{
          position: 'absolute',
          zIndex: 1,
          width,
          display: 'grid',
          gap: `${m(12)}px`,
          justifyItems: 'center',
          ...(m.portrait
            ? { left: '50%', ml: `${-width / 2}px`, bottom: safe.bottom(m(14)) }
            : { right: `calc(${safe.right(m(14))} + ${m(m.roomy ? 20 : 4)}px)`, top: 0, bottom: 0, alignContent: 'center' }),
          '@keyframes arrive': { from: { opacity: 0, transform: `translateX(${width * 0.4}px)` } },
          animation: 'arrive .55s cubic-bezier(.2,1.2,.4,1) .1s backwards',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        {m.portrait ? <Nameplate /> : logo}
        {saved && (
          <CandySurface
            candy="honey"
            radius={m(21)}
            depth={m(4)}
            onClick={resume}
            data-testid="continue-game"
            sx={{ width: '100%', minHeight: m(42), px: `${m(18)}px`, gap: `${m(8)}px`, fontSize: m(16) }}
          >
            <PlayCircleFilledRounded sx={{ fontSize: m(24) }} />
            <span>{saved.mode === 'online' ? t('home.continueRoom', { code: saved.room.toUpperCase() }) : t('home.continue')}</span>
          </CandySurface>
        )}
        <WayButton big candy="pink" tile={CHUN} title={t('home.playLocal')} text={t('home.playLocalText')} onClick={playLocal} testId="play-local" />
        <Box sx={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${m(12)}px` }}>
          <WayButton candy="mint" tile={HATSU} title={t('home.host')} text={t('home.hostText')} onClick={host} testId="host-room" />
          <WayButton candy="sky" tile={TON} title={t('home.joinRoom')} text={t('home.joinRoomText')} onClick={() => open({ kind: 'join' })} testId="open-join" />
        </Box>
      </Box>
    </>
  );
}

/** A big button for a way to play, with a mahjong tile as its picture. */
function WayButton({ title, text, tile, candy, big, onClick, testId }: { title: string; text: string; tile: number; candy: CandyName; big?: boolean; onClick: () => void; testId: string }) {
  const m = useMetrics();
  const { lip } = CANDY[candy];
  const w = m(big ? 46 : 31);
  return (
    <CandySurface
      candy={candy}
      radius={m(big ? 26 : 22)}
      depth={m(5)}
      onClick={onClick}
      data-testid={testId}
      sx={{ width: '100%', minHeight: m(big ? 84 : 62), px: `${m(big ? 20 : 11)}px`, gap: `${m(big ? 16 : 9)}px`, justifyContent: 'flex-start', textAlign: 'left' }}
    >
      {/* always the ivory tile, whatever the game is played with */}
      <Box
        aria-hidden
        sx={{ width: w, height: (w * 4) / 3, flexShrink: 0, transform: `rotate(${big ? -9 : -7}deg)`, filter: `drop-shadow(${-m(2)}px ${m(2.5)}px 0 ${alpha(lip, 0.7)})`, '& img': { position: 'absolute' } }}
      >
        <img src={tileBodyUrl('regular')} alt="" style={{ width: '100%', height: '100%' }} />
        <img src={tileArtUrl('regular', tile)} alt="" style={{ left: '10%', top: '10%', width: '80%', height: '80%' }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box data-testid={`${testId}-title`} sx={{ fontSize: m(big ? 24 : 15.5), fontWeight: 900, lineHeight: 1.15, textShadow: `0 ${m(1.5)}px 0 ${alpha(lip, 0.75)}` }}>
          {title}
        </Box>
        <Box sx={{ fontSize: m(big ? 13 : 10.5), fontWeight: 700, lineHeight: 1.2, opacity: 0.95 }}>{text}</Box>
      </Box>
      {big && <ChevronRightRounded sx={{ fontSize: m(28), opacity: 0.85 }} />}
    </CandySurface>
  );
}
