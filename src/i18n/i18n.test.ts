import { afterEach, describe, expect, it, vi } from 'vitest';
import { en, MessageKey } from './en';
import { character, detectLang, limitName, MESSAGES, resolveLang, translate, yakuName } from './index';
import { CHARACTER_TEXT } from './characters';
import { YAKU_NAMES } from '../engine/yaku';
import { CHARACTERS } from '../ui/avatars/characters';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('i18n dictionaries', () => {
  for (const lang of ['zh', 'zh-Hant', 'ja'] as const) {
    it(`${lang}: every key is translated, non-empty, with the same placeholders`, () => {
      const dict = MESSAGES[lang];
      for (const key of Object.keys(en) as MessageKey[]) {
        expect(dict[key], key).toBeTruthy();
        expect(placeholders(dict[key]), key).toEqual(placeholders(en[key]));
      }
      expect(Object.keys(dict).sort()).toEqual(Object.keys(en).sort());
    });

    it(`${lang}: every yaku and limit has a localized name`, () => {
      for (const id of Object.keys(YAKU_NAMES)) {
        const name = yakuName(lang, id, 'FALLBACK');
        expect(name, id).not.toBe('FALLBACK');
        expect(name, id).not.toBe(YAKU_NAMES[id]);
      }
      expect(limitName(lang, 'mangan')).not.toBe('mangan');
    });

    it(`${lang}: every character has a name, title and all lines`, () => {
      for (const c of CHARACTERS) {
        const t = CHARACTER_TEXT[lang][c.id];
        expect(t, c.id).toBeDefined();
        expect(Object.keys(t.lines).sort()).toEqual(Object.keys(c.lines).sort());
        expect(character(lang, c.id).name).toBe(t.name);
        expect(character(lang, c.id).accent).toBe(c.accent);
      }
    });
  }

  it('interpolates parameters and falls back gracefully', () => {
    expect(translate('en', 'lobby.room', { code: 'abc' })).toBe('Room abc');
    expect(translate('ja', 'result.hanFu', { han: 3, fu: 30 })).toBe('3翻 30符');
    expect(translate('zh', 'result.han', { n: 2 })).toBe('2番');
    expect(translate('en', 'lobby.room')).toBe('Room {code}');
    expect(yakuName('ja', 'notAYaku', 'Fallback')).toBe('Fallback');
    expect(limitName('zh', 'unknown')).toBe('unknown');
    expect(character('en', 'rin').name).toBe('Rin');
  });
});

describe('language detection', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('maps browser tags to supported languages', () => {
    expect(detectLang(['ja-JP'])).toBe('ja');
    expect(detectLang(['zh-CN', 'en'])).toBe('zh');
    expect(detectLang(['zh'])).toBe('zh');
    expect(detectLang(['zh-TW', 'en'])).toBe('zh-Hant');
    expect(detectLang(['zh-HK'])).toBe('zh-Hant');
    expect(detectLang(['yue'])).toBe('zh-Hant');
    // the script counts for more than the region
    expect(detectLang(['zh-Hans-HK'])).toBe('zh');
    expect(detectLang(['zh-Hant-CN'])).toBe('zh-Hant');
    expect(detectLang(['fr-FR', 'en-GB'])).toBe('en');
    expect(detectLang(['fr-FR'])).toBe('en');
    expect(detectLang(undefined)).toBe('en');
  });

  it('respects an explicit preference, otherwise follows navigator', () => {
    expect(resolveLang('zh')).toBe('zh');
    vi.stubGlobal('navigator', { languages: ['ja'], language: 'ja' });
    expect(resolveLang('auto')).toBe('ja');
    vi.stubGlobal('navigator', { languages: [], language: 'zh-CN' });
    expect(resolveLang(undefined)).toBe('zh');
  });
});
