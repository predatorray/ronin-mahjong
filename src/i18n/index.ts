/**
 * Minimal i18n: typed dictionaries (English is the source of truth), parameter interpolation and
 * browser-language detection. Used by both the UI (via ui/i18n.tsx) and the session layer.
 */
import { en, MessageKey, Messages } from './en';
import { ja } from './ja';
import { zh } from './zh';
import { characterById } from '../ui/avatars/characters';
import { localizeCharacter } from './characters';

export type Lang = 'en' | 'zh' | 'ja';
export type LangPreference = Lang | 'auto';
export type { MessageKey };

export const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文（简体）' },
  { id: 'ja', label: '日本語' },
];

export const MESSAGES: Record<Lang, Messages> = { en, zh, ja };

/** Pick a supported language from a list of BCP-47 tags (e.g. navigator.languages). */
export function detectLang(tags: readonly string[] | undefined): Lang {
  for (const tag of tags ?? []) {
    const t = tag.toLowerCase();
    if (t.startsWith('ja')) return 'ja';
    if (t.startsWith('zh')) return 'zh';
    if (t.startsWith('en')) return 'en';
  }
  return 'en';
}

export function resolveLang(pref: LangPreference | undefined): Lang {
  if (pref && pref !== 'auto') return pref;
  const nav = globalThis.navigator;
  return detectLang(nav ? (nav.languages?.length ? nav.languages : [nav.language]) : undefined);
}

export function translate(lang: Lang, key: MessageKey, params?: Record<string, string | number>): string {
  const template = MESSAGES[lang][key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** Localized yaku name, falling back to the engine's English name */
export function yakuName(lang: Lang, id: string, fallback: string): string {
  const key = `yaku.${id}` as MessageKey;
  return key in en ? translate(lang, key) : fallback;
}

/** Localized limit name such as "mangan" */
export function limitName(lang: Lang, limit: string): string {
  const key = `limit.${limit}` as MessageKey;
  return key in en ? translate(lang, key) : limit;
}

/** A character with name, title and lines in the given language */
export function character(lang: Lang, id: string | undefined) {
  return localizeCharacter(characterById(id), lang);
}

/** Name of the language, in English, for prompts */
export function languageName(lang: Lang): string {
  return lang === 'ja' ? 'Japanese' : lang === 'zh' ? 'Simplified Chinese' : 'English';
}
