import { DEFAULT_RULES, RuleConfig } from '../engine/rules';
import type { NetworkSettings } from '../net/mesh';
import type { BotLevel } from '../bots/bot';
import { DEFAULT_ANTHROPIC_MODEL } from '../ai/providers';
import type { LangPreference } from '../i18n';
import type { TileStyle } from '../ui/tiles/TileFace';

export interface AiSettings {
  openaiKey: string;
  openaiModel: string;
  openaiBaseUrl: string;
  anthropicKey: string;
  anthropicModel: string;
  anthropicBaseUrl: string;
}

export const BOT_SPEEDS = ['slow', 'normal', 'fast'] as const;
export type BotSpeed = (typeof BOT_SPEEDS)[number];
/** How long bots think on average (ms) */
const BOT_PACE: Record<BotSpeed, number> = { slow: 2700, normal: 1700, fast: 1000 };

/** The pieces that can play in the background of a game (public/music) */
export const MUSIC_TRACKS = ['onsen', 'garden', 'flute', 'dojo', 'festival'] as const;
export type MusicTrack = (typeof MUSIC_TRACKS)[number];

export interface Settings {
  /** UI language ('auto' follows the browser) */
  language: LangPreference;
  name: string;
  avatar: string;
  network: NetworkSettings;
  ai: AiSettings;
  /** the rules of the next room */
  rules: RuleConfig;
  /** the rules of the real table that the score calculator is used at */
  calculatorRules: RuleConfig;
  /** strength of the bots that fill empty seats */
  botLevel: BotLevel;
  botSpeed: BotSpeed;
  /** replaces the pace of `botSpeed` (ms); for tests and tools */
  botDelayMs?: number;
  showTileLabels: boolean;
  /** tile artwork variant */
  tileStyle: TileStyle;
  /** discard with a single tap or click */
  quickDiscard: boolean;
  autoRiichiDiscard: boolean;
  /** character voice lines */
  voice: boolean;
  /** 0..1 */
  voiceVolume: number;
  effects: boolean;
  haptics: boolean;
  music: boolean;
  /** 0..1 */
  musicVolume: number;
  musicTrack: MusicTrack;
}

const KEY = 'ronin-settings-v1';

export const DEFAULT_SETTINGS: Settings = {
  language: 'auto',
  name: '',
  avatar: 'sakura',
  network: {},
  ai: {
    openaiKey: '',
    openaiModel: 'gpt-5-mini',
    openaiBaseUrl: '',
    anthropicKey: '',
    anthropicModel: DEFAULT_ANTHROPIC_MODEL,
    anthropicBaseUrl: '',
  },
  rules: DEFAULT_RULES,
  calculatorRules: DEFAULT_RULES,
  botLevel: 'normal',
  botSpeed: 'normal',
  showTileLabels: true,
  tileStyle: 'regular',
  // a mouse does not miss, a finger does
  quickDiscard: typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches,
  autoRiichiDiscard: true,
  voice: true,
  voiceVolume: 0.8,
  effects: true,
  haptics: true,
  music: true,
  musicVolume: 0.5,
  musicTrack: 'onsen',
};

/** How long bots think on average (ms) */
export function botPace(s: Settings): number {
  return s.botDelayMs ?? BOT_PACE[s.botSpeed];
}

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadSettings(): Settings {
  const raw = storage()?.getItem(KEY);
  if (!raw) return structuredClone(DEFAULT_SETTINGS);
  try {
    return readSettings(JSON.parse(raw) as Partial<Settings>);
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

/** Settings as they were stored, by this version or an earlier one, with defaults for what is missing. */
export function readSettings(stored: Partial<Settings>): Settings {
  // earlier versions had a slider for the delay of the bots
  const { botDelayMs, ...s } = stored;
  const botSpeed = s.botSpeed ?? (botDelayMs === undefined ? DEFAULT_SETTINGS.botSpeed : botDelayMs < 500 ? 'fast' : botDelayMs > 1300 ? 'slow' : 'normal');
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    botSpeed,
    network: { ...DEFAULT_SETTINGS.network, ...s.network },
    ai: { ...DEFAULT_SETTINGS.ai, ...s.ai },
    rules: { ...DEFAULT_RULES, ...s.rules },
    calculatorRules: { ...DEFAULT_RULES, ...s.calculatorRules },
  };
}

export function saveSettings(s: Settings): void {
  storage()?.setItem(KEY, JSON.stringify(s));
}
