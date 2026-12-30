/**
 * Minimal i18n: typed dictionaries (English is the source of truth), parameter interpolation and
 * browser-language detection. Used by both the UI (via ui/i18n.tsx) and the session layer.
 */
import { en, MessageKey, Messages } from './en';
import { ja } from './ja';
import { zh } from './zh';
import { zhHant } from './zh-Hant';
import { characterById } from '../ui/avatars/characters';
import { localizeCharacter } from './characters';

/** 'zh' is simplified Chinese */
export type Lang = 'en' | 'zh' | 'zh-Hant' | 'ja';
export type LangPreference = Lang | 'auto';
export type { MessageKey };

export const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'zh', label: '简体中文' },
  { id: 'zh-Hant', label: '繁體中文' },
  { id: 'ja', label: '日本語' },
];

export const MESSAGES: Record<Lang, Messages> = { en, zh, 'zh-Hant': zhHant, ja };

/** The script that a Chinese tag names, or else the one that is usual in its region */
function chinese(tag: string): Lang {
  if (tag.includes('hans')) return 'zh';
  if (tag.includes('hant') || tag.startsWith('yue')) return 'zh-Hant';
  return /-(tw|hk|mo)\b/.test(tag) ? 'zh-Hant' : 'zh';
}

/** Pick a supported language from a list of BCP-47 tags (e.g. navigator.languages). */
export function detectLang(tags: readonly string[] | undefined): Lang {
  for (const tag of tags ?? []) {
    const t = tag.toLowerCase();
    if (t.startsWith('ja')) return 'ja';
    if (/^(zh|yue)\b/.test(t)) return chinese(t);
    if (t.startsWith('en')) return 'en';
  }
  return 'en';
}

/** The language that this page was written in (see site/). The app changes `<html lang>` later. */
export const PAGE_LANG: Lang = detectLang([globalThis.document?.documentElement.lang || 'en']);

export function resolveLang(pref: LangPreference | undefined): Lang {
  if (pref && pref !== 'auto') return pref;
  // the pages in English are for everybody, and the others for those who read that language
  if (PAGE_LANG !== 'en') return PAGE_LANG;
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
