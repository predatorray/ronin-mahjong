/** Preferences. Every change counts at once. */
import { ReactNode, useEffect, useId, useState } from 'react';
import { Box, ButtonBase, Slider } from '@mui/material';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import LanguageRounded from '@mui/icons-material/LanguageRounded';
import RadioButtonUncheckedRounded from '@mui/icons-material/RadioButtonUncheckedRounded';
import SmartToyRounded from '@mui/icons-material/SmartToyRounded';
import SportsEsportsRounded from '@mui/icons-material/SportsEsportsRounded';
import VolumeDownRounded from '@mui/icons-material/VolumeDownRounded';
import VolumeUpRounded from '@mui/icons-material/VolumeUpRounded';
import WifiRounded from '@mui/icons-material/WifiRounded';
import { ANTHROPIC_MODELS, OPENAI_MODELS } from '../../ai/providers';
import { LANGUAGES, LangPreference } from '../../i18n';
import type { MessageKey } from '../../i18n/en';
import { BOT_SPEEDS, MUSIC_TRACKS, Settings } from '../../session/settings';
import { SettingsTab, useApp } from '../AppContext';
import { ModelDownload, statusKey, useBuiltinModel } from '../ModelDownload';
import { canVibrate } from '../audio/effects';
import { speak } from '../audio/voice';
import { useT } from '../i18n';
import type { Icon } from '../kit/candy';
import { BLUSH, PLUM, PLUM_SOFT, ROSE, alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { ChoiceBar, CuteField, FormRow, Panel, Toggle } from '../kit/panel';
import { FlatTile } from '../tiles/FlatTile';
import { TileStyleProvider } from '../tiles/TileFace';

const TABS: { id: SettingsTab; title: MessageKey; icon: Icon }[] = [
  { id: 'game', title: 'settings.tabGameplay', icon: SportsEsportsRounded },
  { id: 'sound', title: 'settings.tabSound', icon: VolumeUpRounded },
  { id: 'language', title: 'settings.language', icon: LanguageRounded },
  { id: 'network', title: 'settings.tabNetwork', icon: WifiRounded },
  { id: 'ai', title: 'settings.tabAi', icon: SmartToyRounded },
];

export function SettingsPanel({ tab: first = 'game' }: { tab?: SettingsTab }) {
  const m = useMetrics();
  const { t } = useT();
  const { close } = useApp();
  const [tab, setTab] = useState(first);
  return (
    <Panel title={t('common.settings')} width={680} height={m.portrait ? 620 : 362} close={close} data-testid="settings-panel">
      <Box sx={{ height: '100%', display: 'grid', ...(m.portrait ? { gridTemplateRows: 'auto minmax(0, 1fr)' } : { gridTemplateColumns: `${m(162)}px minmax(0, 1fr)` }) }}>
        <Box
          role="tablist"
          aria-orientation={m.portrait ? 'horizontal' : 'vertical'}
          sx={{ p: `${m(10)}px`, display: 'flex', flexDirection: m.portrait ? 'row' : 'column', gap: `${m(6)}px`, overflowX: 'auto', background: alpha(BLUSH, 0.7) }}
        >
          {TABS.map(({ id, title, icon: Symbol }) => {
            const on = id === tab;
            return (
              <ButtonBase
                key={id}
                disableRipple
                role="tab"
                aria-selected={on}
                onClick={() => setTab(id)}
                data-testid={`settings-${id}-tab`}
                sx={{
                  flexShrink: 0,
                  justifyContent: 'flex-start',
                  gap: `${m(8)}px`,
                  px: `${m(12)}px`,
                  minHeight: m(40),
                  borderRadius: 99,
                  fontFamily: 'inherit',
                  fontSize: m(13),
                  fontWeight: 800,
                  textAlign: 'left',
                  lineHeight: 1.1,
                  color: on ? '#fff' : PLUM_SOFT,
                  background: on ? ROSE : 'transparent',
                  '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` },
                }}
              >
                <Symbol sx={{ fontSize: m(19) }} />
                {t(title)}
              </ButtonBase>
            );
          })}
        </Box>
        <Box role="tabpanel" sx={{ minWidth: 0, overflowY: 'auto', p: `${m(14)}px`, display: 'grid', gridAutoRows: 'max-content', alignContent: 'start', gap: `${m(8)}px` }}>
          {tab === 'game' && <Game />}
          {tab === 'sound' && <Sound />}
          {tab === 'language' && <Language />}
          {tab === 'network' && <Network />}
          {tab === 'ai' && <Ai />}
        </Box>
      </Box>
    </Panel>
  );
}

/** One setting that is on or off. */
function Switch({ name, title, help }: { name: { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[Exclude<keyof Settings, 'botDelayMs'>]; title: MessageKey; help?: MessageKey }) {
  const { t } = useT();
  const { settings, update } = useApp();
  return (
    <FormRow title={t(title)} help={help && t(help)}>
      <Toggle label={t(title)} on={settings[name]} onChange={(on) => update({ [name]: on })} data-testid={`setting-${name}`} />
    </FormRow>
  );
}

function Note({ children, ...rest }: { children: ReactNode; 'data-testid'?: string }) {
  const m = useMetrics();
  return (
    <Box {...rest} sx={{ px: `${m(6)}px`, fontSize: m(12), fontWeight: 500, lineHeight: 1.4, color: PLUM_SOFT }}>
      {children}
    </Box>
  );
}

const SAMPLE = [0, 53, 72, 132];

function Game() {
  const m = useMetrics();
  const { t } = useT();
  const { settings, update } = useApp();
  return (
    <>
      <FormRow title={t('settings.tileStyle')}>
        <Box role="radiogroup" aria-label={t('settings.tileStyle')} sx={{ display: 'flex', flexWrap: 'wrap', gap: `${m(6)}px` }}>
          {(['regular', 'black'] as const).map((style) => {
            const on = settings.tileStyle === style;
            return (
              <ButtonBase
                key={style}
                disableRipple
                role="radio"
                aria-checked={on}
                aria-label={t(style === 'regular' ? 'settings.tileRegular' : 'settings.tileBlack')}
                onClick={() => update({ tileStyle: style })}
                data-testid={`tile-style-${style}`}
                sx={{
                  gap: `${m(2)}px`,
                  p: `${m(5)}px`,
                  borderRadius: `${m(9)}px`,
                  background: on ? BLUSH : 'transparent',
                  border: `2px solid ${on ? ROSE : 'transparent'}`,
                  '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` },
                }}
              >
                <TileStyleProvider value={style}>
                  {SAMPLE.map((tile) => (
                    <FlatTile key={tile} tile={tile} w={m(20)} />
                  ))}
                </TileStyleProvider>
              </ButtonBase>
            );
          })}
        </Box>
      </FormRow>
      <Switch name="quickDiscard" title="settings.quickDiscard" help="settings.quickDiscardHelp" />
      <Switch name="autoRiichiDiscard" title="settings.autoRiichi" help="settings.autoRiichiHelp" />
      <Switch name="showTileLabels" title="settings.tileLabels" help="settings.tileLabelsHelp" />
      <FormRow title={t('settings.botSpeed')}>
        <ChoiceBar
          label={t('settings.botSpeed')}
          options={BOT_SPEEDS.map((s) => ({ value: s, title: t(({ slow: 'settings.botSlow', normal: 'settings.botNormal', fast: 'settings.botFast' } as const)[s]) }))}
          value={settings.botSpeed}
          onChange={(botSpeed) => update({ botSpeed })}
          testId="bot-speed"
        />
      </FormRow>
    </>
  );
}

function Sound() {
  const { t } = useT();
  const { settings, update, setMusicPreview } = useApp();
  const { music, musicTrack, musicVolume, voice } = settings;
  const [before] = useState({ music, musicTrack, musicVolume });
  // outside of a game, a change is the first thing to hear
  const changed = music !== before.music || musicTrack !== before.musicTrack || musicVolume !== before.musicVolume;
  useEffect(() => {
    if (changed) setMusicPreview(true);
  }, [changed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => setMusicPreview(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Switch name="music" title="settings.music" help="settings.musicHelp" />
      {music && (
        <>
          <ChoiceBar
            label={t('settings.music')}
            wide
            options={MUSIC_TRACKS.map((track) => ({ value: track, title: t(`music.${track}`) }))}
            value={musicTrack}
            onChange={(track) => update({ musicTrack: track })}
            testId="music"
          />
          <Volume label={t('settings.music')} value={musicVolume} onChange={(v) => update({ musicVolume: v })} />
        </>
      )}
      <Switch name="voice" title="settings.voices" />
      {voice && (
        <Volume
          label={t('settings.voices')}
          value={settings.voiceVolume}
          onChange={(v) => update({ voiceVolume: v })}
          released={() => void speak(settings.avatar, 'pon')}
        />
      )}
      <Switch name="effects" title="settings.effects" />
      {canVibrate() && <Switch name="haptics" title="settings.haptics" />}
    </>
  );
}

function Volume({ label, value, onChange, released }: { label: string; value: number; onChange: (v: number) => void; released?: () => void }) {
  const m = useMetrics();
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(16)}px`, px: `${m(16)}px`, minHeight: m(40), color: PLUM_SOFT }}>
      <VolumeDownRounded sx={{ fontSize: m(20) }} />
      <Slider aria-label={label} min={0} max={1} step={0.05} value={value} onChange={(_, v) => onChange(v as number)} onChangeCommitted={released} />
      <VolumeUpRounded sx={{ fontSize: m(20) }} />
    </Box>
  );
}

function Language() {
  const m = useMetrics();
  const { t } = useT();
  const { settings, update } = useApp();
  const options: { id: LangPreference; label: string }[] = [{ id: 'auto', label: t('lang.auto') }, ...LANGUAGES];
  return (
    <Box role="radiogroup" aria-label={t('settings.language')} sx={{ display: 'grid', gap: `${m(8)}px` }}>
      {options.map((l) => {
        const on = settings.language === l.id;
        const Mark = on ? CheckCircleRounded : RadioButtonUncheckedRounded;
        return (
          <ButtonBase
            key={l.id}
            disableRipple
            role="radio"
            aria-checked={on}
            onClick={() => update({ language: l.id })}
            data-testid={`language-${l.id}`}
            sx={{
              justifyContent: 'space-between',
              minHeight: m(42),
              px: `${m(14)}px`,
              borderRadius: `${m(14)}px`,
              fontFamily: 'inherit',
              fontSize: m(15),
              fontWeight: on ? 800 : 600,
              background: on ? BLUSH : '#fff',
              '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` },
            }}
          >
            <span>{l.label}</span>
            <Mark sx={{ fontSize: m(20), color: on ? ROSE : '#e8c3d2' }} />
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** A setting that is typed in. */
function Field({ title, value, onChange, placeholder, secret, options, testId }: { title: string; value: string; onChange: (v: string) => void; placeholder?: string; secret?: boolean; options?: readonly string[]; testId?: string }) {
  const id = useId();
  return (
    <FormRow title={title} stack>
      <CuteField
        label={title}
        testId={testId}
        type={secret ? 'password' : 'text'}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        list={options && id}
      />
      {options && (
        <datalist id={id}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
    </FormRow>
  );
}

function Pair({ children }: { children: ReactNode }) {
  const m = useMetrics();
  return <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: `${m(8)}px`, '& > *': { minWidth: 0 } }}>{children}</Box>;
}

function Network() {
  const { t } = useT();
  const { settings, update } = useApp();
  const net = settings.network;
  const set = (p: Partial<Settings['network']>) => update({ network: { ...net, ...p } });
  return (
    <>
      <Note>{t('settings.networkHelp')}</Note>
      <Field title={t('settings.peerHost')} placeholder="0.peerjs.com" value={net.peerHost ?? ''} onChange={(peerHost) => set({ peerHost })} testId="peer-host" />
      <Pair>
        <Field title={t('settings.port')} placeholder="443" value={net.peerPort?.toString() ?? ''} onChange={(v) => set({ peerPort: Number(v.replace(/\D/g, '')) || undefined })} />
        <Field title={t('settings.path')} placeholder="/" value={net.peerPath ?? ''} onChange={(peerPath) => set({ peerPath })} />
      </Pair>
      <FormRow title={t('settings.tls')}>
        <Toggle label={t('settings.tls')} on={net.peerSecure ?? true} onChange={(peerSecure) => set({ peerSecure })} />
      </FormRow>
      <Field title={t('settings.turnUrl')} placeholder="turn:turn.example.com:3478" value={net.turnUrl ?? ''} onChange={(turnUrl) => set({ turnUrl })} />
      <Pair>
        <Field title={t('settings.turnUser')} value={net.turnUsername ?? ''} onChange={(turnUsername) => set({ turnUsername })} />
        <Field title={t('settings.turnCredential')} secret value={net.turnCredential ?? ''} onChange={(turnCredential) => set({ turnCredential })} />
      </Pair>
    </>
  );
}

function Ai() {
  const { t } = useT();
  const { settings, update } = useApp();
  const model = useBuiltinModel();
  const { ai } = settings;
  const set = (p: Partial<Settings['ai']>) => update({ ai: { ...ai, ...p } });
  return (
    <>
      <Note data-testid="lm-status">{t('settings.lmStatus', { status: t(statusKey(model)) })}</Note>
      <ModelDownload />
      <Field title={t('settings.openaiKey')} secret value={ai.openaiKey} onChange={(openaiKey) => set({ openaiKey })} testId="openai-key" />
      <Pair>
        <Field title={t('settings.model')} options={OPENAI_MODELS} value={ai.openaiModel} onChange={(openaiModel) => set({ openaiModel })} />
        <Field title={t('settings.baseUrl')} placeholder="https://api.openai.com/v1" value={ai.openaiBaseUrl} onChange={(openaiBaseUrl) => set({ openaiBaseUrl })} />
      </Pair>
      <Field title={t('settings.anthropicKey')} secret value={ai.anthropicKey} onChange={(anthropicKey) => set({ anthropicKey })} testId="anthropic-key" />
      <Pair>
        <Field title={t('settings.model')} options={ANTHROPIC_MODELS} value={ai.anthropicModel} onChange={(anthropicModel) => set({ anthropicModel })} />
        <Field title={t('settings.baseUrl')} placeholder="https://api.anthropic.com" value={ai.anthropicBaseUrl} onChange={(anthropicBaseUrl) => set({ anthropicBaseUrl })} />
      </Pair>
      <Note>{t('settings.keysNote')}</Note>
    </>
  );
}
