import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computePayment, evaluateWin } from '../src/engine/yaku';
import type { Lang } from '../src/i18n';
import { winCtx } from '../src/test-support/hands';
import { COUNTED, YAKU, YAKUMAN, handForEngine, parseHand } from './hands';
import { Site, about, guidePage, sitePage, sitemap, structuredData, textOf } from './html';
import { GUIDES, HTML_LANG, LANGS, PAGES, PageId, isApp, pagePath } from './pages';
import { TEXT } from './text';

const site: Site = { url: 'https://example.com/ronin/', css: '', analytics: '<!-- analytics -->', tile: (name) => `tiles/${name}.svg` };
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const all = PAGES.flatMap((page) => LANGS.map((lang) => ({ page, lang, path: pagePath(page, lang) })));
const html = (page: PageId, lang: Lang) => sitePage(site, index, page, lang);

// the guide has one entry for all sets of dragons and winds
const isYaku = (id: string, found: string) => (id === 'yakuhai' ? ['haku', 'hatsu', 'chun', 'seatWind', 'roundWind'].includes(found) : found === id);

describe('the yaku in the guide', () => {
  const examples = YAKU.filter((y) => y.hand);

  it.each(examples)('$id: the example is worth what the guide says', ({ id, han, open, hand }) => {
    const { hand: tiles, win, melds } = handForEngine(hand!);
    const called = parseHand(hand!).some((g) => g.type === 'called');
    const score = evaluateWin(winCtx({ hand: tiles, win, melds, tsumo: id === 'suuankou' && !called }));
    const found = score!.yaku.filter((y) => isYaku(id, y.id));
    expect(found.length).toBeGreaterThan(0);
    if (han === YAKUMAN) expect(score!.yakumanMultiplier).toBeGreaterThan(0);
    else expect(found[0].han).toBe(called ? open : han);
  });

  it.each(examples.filter((y) => y.han !== YAKUMAN))('$id: also in the other form, called or closed', ({ id, han, open, hand }) => {
    const groups = parseHand(hand!);
    const called = groups.some((g) => g.type === 'called');
    // turn the called sets into closed ones, or call the first set. Three closed triplets leave only the run to call.
    if (id === 'sanankou') hand = '(456s) 222m 555p 888s 4z +4z';
    const first = groups.findIndex((g) => g.type === 'closed' && g.tiles.length === 4);
    if (!called && first < 0) return expect(open).toBeNull();
    const { hand: tiles, win, melds } = handForEngine(
      hand!
        .split(' ')
        .map((g, i) => (id === 'sanankou' ? g : called ? g.replace(/^\((.*)\)$/, (_, t: string) => (t.length === 5 ? `[${t}]` : t)) : i === first ? `(${g})` : g))
        .join(' '),
    );
    const score = evaluateWin(winCtx({ hand: tiles, win, melds }));
    const found = score?.yaku.find((y) => isYaku(id, y.id));
    expect(found?.han ?? null).toBe(called ? han : open);
  });

  it.each(COUNTED)('$hand counts as the guide says', ({ hand, riichi, han, fu, points }) => {
    const { hand: tiles, win, melds } = handForEngine(hand);
    const score = evaluateWin(winCtx({ hand: tiles, win, melds, riichi }))!;
    expect({ han: score.han, fu: score.fu, points: computePayment(score.basePoints, false, false).total }).toEqual({ han, fu, points });
    for (const lang of LANGS) {
      const text = TEXT[lang].guide.scoring.body;
      expect(text).toContain(`{hand ${hand}}`);
      expect(text).toContain(`<b>${points.toLocaleString('en')}</b>`);
    }
  });
});

describe('the text', () => {
  const macros = (body: string) => body.match(/\{[^}]+\}/g)!.sort();
  const texts = (lang: Lang) => PAGES.map((page) => textOf(page, lang));

  it.each(LANGS)('%s has everything that the English text has', (lang) => {
    expect(Object.keys(TEXT[lang].yakuText).sort()).toEqual(YAKU.map((y) => y.id).sort());
    texts(lang).forEach((text, i) => {
      const english = texts('en')[i];
      expect(new Set(macros(text.body))).toEqual(new Set(macros(english.body)));
      expect(text.body.match(/<(h2|li|tr)\b/g)).toEqual(english.body.match(/<(h2|li|tr)\b/g));
    });
  });

  it.each(LANGS)('%s: titles and descriptions differ, and fit into a search result', (lang) => {
    const wide = lang !== 'en';
    for (const { title, description } of texts(lang)) {
      expect(title.length, title).toBeLessThanOrEqual(wide ? 42 : 72);
      expect(description.length, description).toBeLessThanOrEqual(wide ? 110 : 170);
    }
    expect(new Set(texts(lang).map((t) => t.title)).size).toBe(PAGES.length);
    expect(new Set(texts(lang).map((t) => t.description)).size).toBe(PAGES.length);
  });
});

describe('the pages', () => {
  it.each(all)('$path ($page, $lang) says what it is', ({ page, lang, path }) => {
    const text = html(page, lang);
    expect(text).not.toMatch(/<!-- site:/);
    expect(text).toContain(`<html lang="${HTML_LANG[lang]}">`);
    expect(text.match(/<title>/g)).toHaveLength(1);
    expect(text.match(/<h1[ >]/g)).toHaveLength(1);
    expect(text.match(/rel="canonical" href="([^"]+)"/)![1]).toBe(`https://example.com/ronin/${path}`);
    expect([...text.matchAll(/hreflang="([\w-]+)" href="https/g)].map((m) => m[1])).toEqual(['en', 'ja', 'zh-Hans', 'zh-Hant', 'x-default']);
    expect(() => JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(text)![1])).not.toThrow();
  });

  it.each(all)('$path ($page, $lang) links only to pages that exist', ({ page, lang, path }) => {
    const text = html(page, lang);
    const base = new URL(/<base href="([^"]+)"/.exec(text)?.[1] ?? '', site.url + path).href;
    const links = [...text.matchAll(/<a [^>]*?href="([^"]+)"/g)].map((m) => new URL(m[1], base).href);
    expect(links.length).toBeGreaterThan(8);
    const pages = all.map((p) => site.url + p.path);
    for (const link of links.filter((l) => !l.startsWith('https://github.com/'))) expect(pages).toContain(link);
    // from every page to every other one in the same language
    for (const p of all.filter((p) => p.lang === lang && p.page !== page)) expect(links).toContain(site.url + p.path);
  });

  it('starts the game only where it is played', () => {
    for (const { page, lang } of all) expect(html(page, lang).includes('src/main.tsx')).toBe(isApp(page));
  });

  it('ends every guide with a way into the game', () => {
    for (const page of GUIDES) for (const lang of LANGS) expect(guidePage(site, page, lang)).toMatch(/class="invitation">.*class="play"/);
  });

  it('calls the game a video game that is free, without ratings', () => {
    const data = JSON.stringify(structuredData(site, 'home', 'en'));
    expect(data).toContain('"@type":["VideoGame","WebApplication"]');
    expect(data).toContain('"price":0');
    expect(data).not.toMatch(/"(aggregateRating|review)"/);
  });

  it('writes the points of the engine into the tables', () => {
    const scoring = about(site, 'scoring', 'en', './');
    for (const cell of ['<b>1,000</b><br />300 / 500', '<b>7,700</b><br />2,000 / 3,900', '<b>1,500</b><br />500 each', '<b>32,000</b><br />8,000 / 16,000', '<b>48,000</b><br />16,000 each']) {
      expect(scoring).toContain(cell);
    }
  });

  it('lists every page in the sitemap', () => {
    const urls = [...sitemap(site).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(urls).toEqual(all.map((p) => site.url + p.path));
  });
});
