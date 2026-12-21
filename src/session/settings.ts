import { DEFAULT_RULES, RuleConfig } from '../engine/rules';
import type { NetworkSettings } from '../net/mesh';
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

export interface Settings {
  /** UI language ('auto' follows the browser) */
  language: LangPreference;
  name: string;
  avatar: string;
  network: NetworkSettings;
  ai: AiSettings;
  rules: RuleConfig;
  showTileLabels: boolean;
  /** tile artwork variant */
  tileStyle: TileStyle;
  /** delay before bots act (ms) */
  botDelayMs: number;
  autoRiichiDiscard: boolean;
  /** character voice lines on calls */
  voice: boolean;
  /** 0..1 */
  voiceVolume: number;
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
  showTileLabels: true,
  tileStyle: 'regular',
  botDelayMs: 700,
  autoRiichiDiscard: true,
  voice: true,
  voiceVolume: 0.8,
};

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
    const s = JSON.parse(raw) as Partial<Settings>;
    return {
      ...DEFAULT_SETTINGS,
      ...s,
      network: { ...DEFAULT_SETTINGS.network, ...s.network },
      ai: { ...DEFAULT_SETTINGS.ai, ...s.ai },
      rules: { ...DEFAULT_RULES, ...s.rules },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(s: Settings): void {
  storage()?.setItem(KEY, JSON.stringify(s));
}
