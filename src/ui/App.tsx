/** Holds what the screens share (see AppContext), and shows the screen and the panel that are open. */
import { useEffect, useMemo, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { ScoreSheet } from '../engine/scoreSheet';
import { Lang, resolveLang } from '../i18n';
import { randomRoomCode, normalizeRoom } from '../net/mesh';
import { SavedGame, clearGame, forgetRoom, loadGame, savedGame, savedRoom } from '../session/saved';
import { GameSession, TestHooks } from '../session/session';
import { Settings, loadSettings, saveSettings } from '../session/settings';
import { AppContext, AppState, PanelState, useApp } from './AppContext';
import { configureEffects, playEffect } from './audio/effects';
import { pauseMusic, playMusic } from './audio/music';
import { configureVoice } from './audio/voice';
import { CalculatorPage } from './home/CalculatorPage';
import { CalculatorPanel } from './home/CalculatorPanel';
import { CharacterPanel } from './home/CharacterPanel';
import { Connecting } from './home/Connecting';
import { Home } from './home/Home';
import { JoinPanel } from './home/JoinPanel';
import { ScanPanel } from './home/ScanPanel';
import { Splash } from './home/Splash';
import { hashParams, navigate, useHashRoute, useSession, useWakeLock } from './hooks';
import { LangProvider, useT } from './i18n';
import { ConnectionNotice } from './kit/ConnectionNotice';
import { MetricsProvider } from './kit/metrics';
import { QuestionPanel } from './kit/panel';
import { Scenery } from './kit/scenery';
import { InvitePanel } from './lobby/Invite';
import { Lobby } from './lobby/Lobby';
import { RulesPanel } from './lobby/RulesPanel';
import { SeatPanel } from './lobby/SeatPanel';
import { InstallPanel } from './pwa/InstallPanel';
import { AboutPanel } from './settings/AboutPanel';
import { SettingsPanel } from './settings/SettingsPanel';
import { PAGE, useSiteText } from './siteText';
import { Table } from './table/Table';
import { EndGamePanel, MenuPanel, OfflinePanel } from './table/TablePanels';
import { TileStyleProvider } from './tiles/TileFace';

declare global {
  interface Window {
    __ronin?: GameSession;
    __roninRig?: TestHooks['rig'];
    /** replaces some of the stored settings */
    __roninSettings?: Partial<Settings>;
    __roninTestBots?: TestHooks['bots'];
  }
}

function initialSettings(): Settings {
  const s = loadSettings();
  const o = window.__roninSettings;
  return o ? { ...s, ...o, rules: { ...s.rules, ...o.rules }, network: { ...s.network, ...o.network }, ai: { ...s.ai, ...o.ai } } : s;
}

/** Where the address leads to: a game on this device, a room, or the home page */
type Place = { kind: 'local' } | { kind: 'room'; room: string; host: boolean } | null;

function placeOf([kind, code]: string[]): Place {
  if (kind === 'local') return { kind };
  const room = kind === 'host' || kind === 'room' ? normalizeRoom(code ?? '') : '';
  return room ? { kind: 'room', room, host: kind === 'host' } : null;
}

function openSession(place: NonNullable<Place>, settings: Settings): GameSession {
  const test = hashParams().has('test') ? { rig: window.__roninRig, bots: window.__roninTestBots } : undefined;
  let session: GameSession;
  if (place.kind === 'room') {
    session = GameSession.online(settings, place.room, place.host, test);
  } else {
    // a test starts from the beginning and leaves nothing behind
    const stored = test ? null : loadGame();
    session = stored ? GameSession.resume(settings, stored) : GameSession.local(settings, test, !test);
  }
  if (test) window.__ronin = session;
  return session;
}

export function App() {
  const route = useHashRoute();
  const key = route.join('/');
  const place = useMemo(() => placeOf(key.split('/')), [key]);
  const [stored, setStored] = useState(initialSettings);
  const [session, setSession] = useState<GameSession | null>(null);
  const [saved, setSaved] = useState<SavedGame | null>(savedGame);
  const [panel, setPanel] = useState<PanelState | null>(null);
  const [splash, setSplash] = useState(() => !place && PAGE === 'home');
  const [sheet, setSheet] = useState(() => ScoreSheet.empty(stored.calculatorRules));
  const [musicPreview, setMusicPreview] = useState(false);
  /** counts up to connect to the same place again */
  const [attempt, setAttempt] = useState(0);
  /** the way to this room would end another game */
  const [conflict, setConflict] = useState<string | null>(null);
  useSession(session);
  const lang = resolveLang(stored.language);
  useSiteText(lang, !place);

  const pace = hashParams().get('botDelay');
  const settings = useMemo(() => (pace === null ? stored : { ...stored, botDelayMs: Number(pace) }), [stored, pace]);

  useEffect(() => {
    setPanel(null);
    setConflict(null);
    setSaved(savedGame());
    if (!place) return;
    if (place.kind === 'room') {
      const playing = savedRoom();
      if (playing && playing.room !== place.room) return setConflict(place.room);
    }
    const created = openSession(place, settings);
    setSession(created);
    return () => {
      created.close();
      setSession(null);
    };
    // the session gets later changes of the settings from the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, attempt]);

  useEffect(() => session?.updateSettings(settings), [session, settings]);
  useEffect(() => configureVoice({ enabled: settings.voice, volume: settings.voiceVolume }), [settings.voice, settings.voiceVolume]);
  useEffect(() => configureEffects({ sound: settings.effects, haptics: settings.haptics }), [settings.effects, settings.haptics]);

  const phase = session?.state.phase;
  const heard = settings.music && (musicPreview || phase === 'playing');
  useEffect(() => (heard ? playMusic(settings.musicTrack, settings.musicVolume) : pauseMusic()), [heard, settings.musicTrack, settings.musicVolume]);
  useWakeLock(!!session && phase !== 'ended');
  // the links to the other languages below the game choose the language of the game as well
  useEffect(() => {
    const choose = (e: Event) => {
      const language = (e.target as Element).closest<HTMLElement>('#about a[data-lang]')?.dataset.lang as Lang | undefined;
      if (language) saveSettings({ ...stored, language });
    };
    document.addEventListener('click', choose);
    return () => document.removeEventListener('click', choose);
  }, [stored]);
  // the lobby and the table have different panels
  useEffect(() => setPanel(null), [phase]);

  const app = useMemo<AppState>(() => {
    const go = (path: string) => {
      setPanel(null);
      navigate(path);
    };
    const host = () => {
      forgetRoom();
      go(`/host/${randomRoomCode()}`);
    };
    const newLocal = () => {
      clearGame();
      go('/local');
    };
    return {
      settings,
      update: (patch) => {
        const next = { ...stored, ...patch };
        saveSettings(next);
        setStored(next);
      },
      session,
      saved,
      panel,
      open: setPanel,
      close: () => {
        const inGame = session && session.state.phase === 'playing';
        setPanel(panel?.kind === 'settings' && inGame ? { kind: 'menu' } : panel?.kind === 'scan' ? { kind: 'join' } : null);
      },
      playLocal: () => (loadGame() ? setPanel({ kind: 'newGame', start: newLocal }) : newLocal()),
      host: () => (savedRoom() ? setPanel({ kind: 'newGame', start: host }) : host()),
      join: (code) => go(`/room/${code}`),
      resume: () => saved && go(saved.mode === 'local' ? '/local' : `/${saved.host ? 'host' : 'room'}/${saved.room}`),
      pause: () => go('/'),
      leave: () => {
        setPanel(null);
        void (session?.leave() ?? Promise.resolve()).then(() => navigate('/'));
      },
      reconnect: () => setAttempt((n) => n + 1),
      sheet,
      setSheet,
      play: playEffect,
      setMusicPreview,
    };
  }, [settings, stored, session, saved, panel, sheet]);

  return (
    <LangProvider lang={lang}>
      <TileStyleProvider value={settings.tileStyle}>
        <MetricsProvider>
          <AppContext.Provider value={app}>
            {conflict ? (
              <Conflict
                room={conflict}
                join={() => {
                  forgetRoom();
                  setAttempt((n) => n + 1);
                }}
              />
            ) : session ? (
              <Game session={session} />
            ) : place ? null : splash ? (
              <Splash done={() => setSplash(false)} />
            ) : PAGE === 'calculator' ? (
              <CalculatorPage />
            ) : (
              <Home />
            )}
            {!splash && <Panels />}
          </AppContext.Provider>
        </MetricsProvider>
      </TileStyleProvider>
    </LangProvider>
  );
}

function Game({ session }: { session: GameSession }) {
  const { t } = useT();
  const { settings, leave } = useApp();
  const [error, setError] = useState<string | null>(null);
  const latest = session.errors[session.errors.length - 1];
  useEffect(() => {
    if (latest) setError(latest);
  }, [latest, session.errors.length]);

  if (session.problem) {
    return (
      <>
        <Scenery character={settings.avatar} focus={{ x: 0.5, y: 0.45 }} />
        <QuestionPanel title={t('error.roomTitle')} text={t(`error.${session.problem}`)} answers={[{ title: t('final.home'), action: leave, 'data-testid': 'problem-home' }]} close={leave} data-testid="room-problem" />
      </>
    );
  }
  // a guest is in the room as soon as something from it has arrived
  const arrived = session.mode === 'local' || (session.meshStatus?.ready && session.state.version > 0);
  if (!arrived) return <Connecting session={session} />;
  return (
    <>
      {session.state.phase === 'lobby' ? <Lobby session={session} /> : <Table session={session} />}
      {session.lost && <ConnectionNotice />}
      <Snackbar open={!!error} autoHideDuration={5000} onClose={() => setError(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="warning" variant="filled" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Snackbar>
    </>
  );
}

/** Asks before the way to another room ends the game that this tab is still in. */
function Conflict({ room, join }: { room: string; join: () => void }) {
  const { t } = useT();
  const { settings } = useApp();
  const back = () => navigate('/');
  return (
    <>
      <Scenery character={settings.avatar} focus={{ x: 0.5, y: 0.45 }} />
      <QuestionPanel
        title={t('home.joinTitle', { code: room.toUpperCase() })}
        text={t('home.replaceText')}
        answers={[
          { title: t('common.cancel'), candy: 'milk', action: back },
          { title: t('home.join'), action: join, 'data-testid': 'replace-yes' },
        ]}
        close={back}
        data-testid="replace-question"
      />
    </>
  );
}

function Panels() {
  const { t } = useT();
  const { panel, session, close, leave } = useApp();
  if (!panel) return null;
  switch (panel.kind) {
    case 'characters':
      return <CharacterPanel />;
    case 'join':
      return <JoinPanel />;
    case 'scan':
      return <ScanPanel />;
    case 'about':
      return <AboutPanel />;
    case 'install':
      return <InstallPanel />;
    case 'calculator':
      return <CalculatorPanel />;
    case 'settings':
      return <SettingsPanel tab={panel.tab} />;
    case 'newGame':
      return (
        <QuestionPanel
          title={t('home.replaceTitle')}
          text={t('home.replaceText')}
          answers={[
            { title: t('common.cancel'), candy: 'milk', action: close },
            { title: t('home.replaceYes'), action: panel.start, 'data-testid': 'replace-yes' },
          ]}
          close={close}
          data-testid="replace-question"
        />
      );
  }
  if (!session) return null;
  switch (panel.kind) {
    case 'invite':
      return <InvitePanel session={session} />;
    case 'rules':
      return <RulesPanel session={session} />;
    case 'seat':
      return <SeatPanel session={session} index={panel.seat} />;
    case 'leaveLobby':
      return (
        <QuestionPanel
          title={t('lobby.leave')}
          text={t('lobby.leaveHost')}
          answers={[
            { title: t('common.cancel'), candy: 'milk', action: close },
            { title: t('lobby.leave'), candy: 'cherry', action: leave, 'data-testid': 'leave-yes' },
          ]}
          close={close}
          data-testid="leave-question"
        />
      );
    case 'menu':
      return <MenuPanel session={session} />;
    case 'endGame':
      return <EndGamePanel session={session} />;
    case 'offline':
      return <OfflinePanel session={session} seat={panel.seat} />;
  }
}
