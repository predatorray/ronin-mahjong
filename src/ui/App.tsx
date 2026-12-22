import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Snackbar, Typography } from '@mui/material';
import { GameSession, TestHooks } from '../session/session';
import { Settings } from '../session/settings';
import { hashParams, navigate, useHashRoute, useSession, useSettings } from './hooks';
import { Home } from './Home';
import { Lobby } from './lobby/Lobby';
import { Table } from './table/Table';
import { SettingsDialog } from './SettingsDialog';
import { LangProvider, useT } from './i18n';
import { TileStyleProvider } from './tiles/TileFace';
import { resolveLang } from '../i18n';
import { configureVoice } from './voice';
import { MENU_BG } from './skin';

declare global {
  interface Window {
    __ronin?: GameSession;
    __roninRig?: TestHooks['rig'];
    __roninSettings?: Partial<Settings>;
    __roninTestBots?: TestHooks['bots'];
  }
}

function effectiveSettings(s: Settings): Settings {
  const p = hashParams();
  let out = s;
  if (window.__roninSettings) {
    const t = window.__roninSettings;
    out = { ...out, ...t, rules: { ...out.rules, ...t.rules }, network: { ...out.network, ...t.network }, ai: { ...out.ai, ...t.ai } };
  }
  if (p.has('botDelay')) out = { ...out, botDelayMs: Number(p.get('botDelay')) };
  return out;
}

export function App() {
  const route = useHashRoute();
  const [settings, setSettings] = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [session, setSession] = useState<GameSession | null>(null);
  const key = route.join('/');

  useEffect(() => {
    const [kind, code] = route;
    if (kind !== 'local' && !(kind === 'host' && code) && !(kind === 'room' && code)) {
      setSession(null);
      return;
    }
    const test = hashParams().has('test') ? { rig: window.__roninRig, bots: window.__roninTestBots } : undefined;
    const s = effectiveSettings(settings);
    const created =
      kind === 'local' ? GameSession.local(s, test) : GameSession.online(s, code!, kind === 'host', test);
    if (test) window.__ronin = created;
    setSession(created);
    return () => created.close();
    // settings are captured once per session on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    session?.updateSettings(effectiveSettings(settings));
  }, [session, settings]);

  useEffect(() => configureVoice({ enabled: settings.voice, volume: settings.voiceVolume }), [settings.voice, settings.voiceVolume]);

  return (
    <LangProvider lang={resolveLang(effectiveSettings(settings).language)}>
    <TileStyleProvider value={effectiveSettings(settings).tileStyle}>
    <Box
      sx={{
        minHeight: '100dvh',
        background: MENU_BG,
      }}
    >
      {!session ? (
        <Home settings={settings} onSettings={setSettings} onOpenSettings={() => setSettingsOpen(true)} />
      ) : (
        <GameScreen session={session} settings={settings} onOpenSettings={() => setSettingsOpen(true)} />
      )}
      <SettingsDialog open={settingsOpen} settings={settings} onClose={() => setSettingsOpen(false)} onSave={setSettings} />
    </Box>
    </TileStyleProvider>
    </LangProvider>
  );
}

function GameScreen({ session, settings, onOpenSettings }: { session: GameSession; settings: Settings; onOpenSettings: () => void }) {
  useSession(session);
  const { t } = useT();
  const st = session.state;
  const [errorOpen, setErrorOpen] = useState(false);
  const lastError = session.errors[session.errors.length - 1];
  useEffect(() => {
    if (lastError) setErrorOpen(true);
  }, [lastError, session.errors.length]);

  let body;
  if (session.mode === 'online' && !session.meshStatus?.ready) {
    body = (
      <Box sx={{ display: 'grid', placeItems: 'center', alignContent: 'center', minHeight: '100dvh', gap: 3, p: 2 }} data-testid="connecting">
        <CircularProgress color="secondary" />
        <Typography>{t('app.connecting', { code: session.room ?? '' })}</Typography>
        {session.meshStatus?.error && <Alert severity="warning">{session.meshStatus.error}</Alert>}
        <Button variant="outlined" color="secondary" onClick={() => navigate('/')} data-testid="connecting-back">
          {t('common.back')}
        </Button>
      </Box>
    );
  } else if (st.phase === 'lobby') {
    body = <Lobby session={session} settings={settings} onLeave={() => navigate('/')} onOpenSettings={onOpenSettings} />;
  } else {
    body = <Table session={session} settings={settings} onLeave={() => navigate('/')} onOpenSettings={onOpenSettings} />;
  }
  return (
    <>
      {body}
      <Snackbar open={errorOpen && !!lastError} autoHideDuration={5000} onClose={() => setErrorOpen(false)}>
        <Alert severity="warning" variant="filled" onClose={() => setErrorOpen(false)}>
          {lastError}
        </Alert>
      </Snackbar>
    </>
  );
}
