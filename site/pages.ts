/**
 * The pages of the site and where they are. The home page and the calculator run the game; the guides
 * are plain text. Every page exists in every language, under an address of its own, because search
 * engines only see the language that an address stands for.
 */
import type { Lang } from '../src/i18n';

export const GUIDES = ['how-to-play', 'yaku', 'scoring', 'rules'] as const;
export type Guide = (typeof GUIDES)[number];
export type PageId = 'home' | 'calculator' | Guide;
export const PAGES: readonly PageId[] = ['home', 'calculator', ...GUIDES];

export const LANGS: readonly Lang[] = ['en', 'ja', 'zh', 'zh-Hant'];

/** What `<html lang>` and `hreflang` call a language */
export const HTML_LANG: Record<Lang, string> = { en: 'en', ja: 'ja', zh: 'zh-Hans', 'zh-Hant': 'zh-Hant' };

const DIR: Record<Lang, string> = { en: '', ja: 'ja/', zh: 'zh-hans/', 'zh-Hant': 'zh-hant/' };

/** The path of a page in the site: '' for the home page in English, or e.g. 'ja/yaku/' */
export const pagePath = (page: PageId, lang: Lang) => DIR[lang] + (page === 'home' ? '' : `${page}/`);

/** Whether the page runs the game */
export const isApp = (page: PageId) => page === 'home' || page === 'calculator';
