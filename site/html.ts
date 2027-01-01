/** Writes the pages of the site: what the plugin puts into index.html, and the guides as a whole. */
import { computePayment, limitFor } from '../src/engine/yaku';
import { DEFAULT_RULES } from '../src/engine/rules';
import { parseTileIds } from '../src/engine/tiles';
import { Lang, limitName, translate, yakuName } from '../src/i18n';
import { tileAssetName } from '../src/ui/tiles/assetName';
import { YAKU, YAKUMAN, YakuSpec, parseHand } from './hands';
import { GUIDES, Guide, HTML_LANG, LANGS, PAGES, PageId, isApp, pagePath } from './pages';
import { TEXT } from './text';
import type { PageText } from './text/types';

export interface Site {
  /** the address of the home page, with a slash at the end */
  url: string;
  css: string;
  /** the tag manager, as it is in index.html */
  analytics: string;
  /** the path of a tile picture in the site */
  tile(name: string): string;
  /** leaves out the text below the game, because the pages it links to are not there */
  gameOnly?: boolean;
}

const NAME = 'Ronin Mahjong';
const SOURCE = 'https://github.com/predatorray/ronin-mahjong';
const OG_LOCALE: Record<Lang, string> = { en: 'en_US', ja: 'ja_JP', zh: 'zh_CN', 'zh-Hant': 'zh_TW' };
export const LOGO: Record<Lang, { file: string; width: number; height: number }> = {
  en: { file: 'art/logo_en.webp', width: 768, height: 538 },
  ja: { file: 'art/logo_ja.webp', width: 792, height: 405 },
  zh: { file: 'art/logo_zh-Hans.webp', width: 802, height: 344 },
  'zh-Hant': { file: 'art/logo_zh-Hant.webp', width: 792, height: 405 },
};

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function textOf(page: PageId, lang: Lang): PageText {
  const text = TEXT[lang];
  return page === 'home' || page === 'calculator' ? text[page] : text.guide[page];
}

// --- head --------------------------------------------------------------------

/** Title, description, addresses, link preview and structured data */
export function head(site: Site, page: PageId, lang: Lang): string {
  const { title, description } = textOf(page, lang);
  const url = site.url + pagePath(page, lang);
  const others = LANGS.map((l) => `<link rel="alternate" hreflang="${HTML_LANG[l]}" href="${site.url}${pagePath(page, l)}" />`);
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...others,
    `<link rel="alternate" hreflang="x-default" href="${site.url}${pagePath(page, 'en')}" />`,
    '<!-- Link previews: crawlers need absolute URLs -->',
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${site.url}social-preview.png" />`,
    '<meta property="og:image:type" content="image/png" />',
    '<meta property="og:image:width" content="1280" />',
    '<meta property="og:image:height" content="640" />',
    `<meta property="og:image:alt" content="${NAME}: Sakura, a pink-haired girl in a red kimono, behind a row of mahjong tiles" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify(structuredData(site, page, lang)).replace(/</g, '\\u003c')}</script>`,
    `<style>${site.css}</style>`,
  ].join('\n    ');
}

/** What the page is, for search engines (schema.org) */
export function structuredData(site: Site, page: PageId, lang: Lang): object {
  const { description, h1 } = textOf(page, lang);
  const url = site.url + pagePath(page, lang);
  const free = { '@type': 'Offer', price: 0, priceCurrency: 'USD' };
  const common = { url, description, inLanguage: HTML_LANG[lang], image: `${site.url}social-preview.png`, operatingSystem: 'Any', isAccessibleForFree: true, offers: free };
  if (page === 'home') {
    return {
      '@context': 'https://schema.org',
      '@type': ['VideoGame', 'WebApplication'],
      name: translate(lang, 'app.name'),
      alternateName: lang === 'en' ? '浪人麻雀' : NAME,
      ...common,
      applicationCategory: 'GameApplication',
      genre: 'Mahjong',
      gamePlatform: 'Web browser',
      playMode: ['SinglePlayer', 'MultiPlayer'],
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4 },
      sameAs: SOURCE,
    };
  }
  const place = (position: number, name: string, item: string) => ({ '@type': 'ListItem', position, name, item });
  const trail = {
    '@type': 'BreadcrumbList',
    itemListElement: [place(1, translate(lang, 'app.name'), site.url + pagePath('home', lang)), place(2, TEXT[lang].nav[page], url)],
  };
  if (page !== 'calculator') return { '@context': 'https://schema.org', ...trail };
  return { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebApplication', name: h1, ...common, applicationCategory: 'UtilitiesApplication' }, trail] };
}

// --- body --------------------------------------------------------------------

/** What is on the screen until the game has loaded; the splash screen of the game looks the same. */
export function shell(lang: Lang): string {
  const logo = LOGO[lang];
  return `<div class="shell"><img class="shell-emblem" src="./art/art_emblem.webp" alt="" fetchpriority="high" /><img class="shell-logo" id="shell-logo" src="./${logo.file}" width="${logo.width}" height="${logo.height}" alt="${escape(translate(lang, 'app.name'))}" fetchpriority="high" /><p>${escape(translate(lang, 'app.tagline'))}</p></div>`;
}

/** The text below the game. `up` leads from the page to the home page in English. */
export function about(site: Site, page: PageId, lang: Lang, up: string): string {
  const { h1 } = textOf(page, lang);
  const picture = page === 'home' ? `<img class="picture" src="${up}guide/table.webp" width="960" height="600" loading="lazy" alt="${escape(TEXT[lang].table)}" />` : '';
  return `<h1>${h1}</h1>${picture}${body(site, page, lang, up)}${footer(page, lang, up)}`;
}

function footer(page: PageId, lang: Lang, up: string): string {
  const text = TEXT[lang];
  const pages = PAGES.filter((p) => p !== page).map((p) => `<li><a href="${up}${pagePath(p, lang)}">${text.nav[p]}</a></li>`);
  const languages = LANGS.map((l) => {
    const name = { en: 'English', ja: '日本語', zh: '简体中文', 'zh-Hant': '繁體中文' }[l];
    const here = l === lang ? ' aria-current="true"' : '';
    return `<li><a href="${up}${pagePath(page, l)}" hreflang="${HTML_LANG[l]}" lang="${HTML_LANG[l]}" data-lang="${l}"${here}>${name}</a></li>`;
  });
  return `
<footer>
<nav aria-label="${text.guides}"><ul>${pages.join('')}<li><a href="${SOURCE}">GitHub</a></li></ul></nav>
<nav aria-label="${text.languages}"><ul>${languages.join('')}</ul></nav>
</footer>`;
}

/** The text of a page, with everything in braces filled in */
function body(site: Site, page: PageId, lang: Lang, up: string): string {
  const { points } = TEXT[lang];
  return textOf(page, lang).body.replace(/\{(\w+)(?: ([^}]+))?\}/g, (_, what: string, arg: string) => {
    switch (what) {
      case 'link':
        if (!PAGES.includes(arg as PageId)) throw new Error(`no page ${arg}`);
        return up + pagePath(arg as PageId, lang);
      case 'hand':
        return hand(site, arg, up);
      case 'yaku':
        return yakuList(site, lang, up);
      case 'points':
        return pointsTable(arg === 'dealer', points);
      case 'limits':
        return limitsTable(lang);
      default:
        throw new Error(`{${what}} in ${page} (${lang})`);
    }
  });
}

const GROUP = { closed: 'set', called: 'set called', closedKan: 'set kan', win: 'set win' };

/** A row of tiles */
export function hand(site: Site, notation: string, up: string): string {
  const sets = parseHand(notation).map(({ tiles, type }) => {
    const pictures = parseTileIds(tiles).map((id) => `<img src="${up}${site.tile(tileAssetName(id))}" width="30" height="40" alt="" loading="lazy" />`);
    return `<span class="${GROUP[type]}">${pictures.join('')}</span>`;
  });
  return `<div class="hand" role="img" aria-label="${notation.replace(/[()[\]+]/g, '')}">${sets.join('')}</div>`;
}

function yakuList(site: Site, lang: Lang, up: string): string {
  const text = TEXT[lang];
  const name = (y: YakuSpec, l: Lang) => (y.id === 'yakuhai' ? TEXT[l].yakuhai : yakuName(l, y.id, y.id));
  const entry = (y: YakuSpec) => {
    // the other name is the one that players meet elsewhere: in Japanese games, or in English texts
    const other = lang === 'en' ? name(y, 'ja') : name(y, 'en');
    const second = `<span class="second" lang="${lang === 'en' ? 'ja' : 'ja-Latn'}">${other}</span>`;
    return `<section class="yaku" id="${y.id}"><h3>${name(y, lang)} ${second}</h3><p class="han">${text.han(y.han, y.open)}</p><p>${text.yakuText[y.id]}</p>${y.hand ? hand(site, y.hand, up) : ''}</section>`;
  };
  return ([1, 2, 3, 6, YAKUMAN] as const).map((han) => `<h2>${text.yakuGroups[han]}</h2>${YAKU.filter((y) => y.han === han).map(entry).join('')}`).join('\n');
}

type PointsText = (typeof TEXT)[Lang]['points'];
const n = (points: number) => points.toLocaleString('en');

/** What a hand pays: by ron, and by tsumo */
function pay(base: number, dealer: boolean, text: PointsText): { ron: string; tsumo: string } {
  const tsumo = computePayment(base, dealer, true);
  return {
    ron: n(computePayment(base, dealer, false).total),
    tsumo: dealer ? text.all(n(tsumo.tsumoNonDealer!)) : `${n(tsumo.tsumoNonDealer!)} / ${n(tsumo.tsumoDealer!)}`,
  };
}

const FU = [20, 25, 30, 40, 50, 60, 70];

function pointsTable(dealer: boolean, text: PointsText): string {
  const cell = (han: number, fu: number) => {
    // pinfu by tsumo is the only hand with 20 fu, and seven pairs the only one with 25
    const ron = fu === 20 ? false : fu === 25 ? han >= 2 : true;
    const tsumo = fu === 20 ? han >= 2 : fu === 25 ? han >= 3 : true;
    if (!ron && !tsumo) return '<td>–</td>';
    const { base } = limitFor(han, fu, DEFAULT_RULES);
    const p = pay(base, dealer, text);
    return `<td><b>${ron ? p.ron : '–'}</b><br />${tsumo ? p.tsumo : '–'}</td>`;
  };
  const rows = FU.map((fu) => `<tr><th scope="row">${text.fu(fu)}</th>${[1, 2, 3, 4].map((han) => cell(han, fu)).join('')}</tr>`);
  return `<div class="wide"><table class="points"><thead><tr><td></td>${[1, 2, 3, 4].map((han) => `<th scope="col">${text.han(han)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

function limitsTable(lang: Lang): string {
  const text = TEXT[lang].points;
  const limits = [['5', 5], ['6–7', 6], ['8–10', 8], ['11–12', 11], ['13+', 13]] as const;
  const row = (label: string, han: number) => {
    const { base, limit } = limitFor(han, 30, DEFAULT_RULES);
    const name = han >= 13 ? limitName(lang, 'yakuman') : limitName(lang, limit);
    const child = pay(base, false, text);
    const dealer = pay(base, true, text);
    return `<tr><th scope="row">${name}<br /><small>${text.han(0).replace('0', label)}</small></th><td><b>${child.ron}</b><br />${child.tsumo}</td><td><b>${dealer.ron}</b><br />${dealer.tsumo}</td></tr>`;
  };
  return `<div class="wide"><table class="points"><thead><tr><th scope="col">${text.limit}</th><th scope="col">${text.child}<br /><small>${text.ron}, ${text.tsumo}</small></th><th scope="col">${text.dealer}<br /><small>${text.ron}, ${text.tsumo}</small></th></tr></thead><tbody>${limits.map(([label, han]) => row(label, han)).join('')}</tbody></table></div>`;
}

// --- whole pages -------------------------------------------------------------

/** How a page gets to the home page in English, where the files are */
export const upFrom = (path: string) => '../'.repeat(path.split('/').length - 1) || './';

/** Fills in index.html for one of the pages that run the game. */
export function appPage(site: Site, index: string, page: PageId, lang: Lang): string {
  const up = upFrom(pagePath(page, lang));
  const fill = (html: string, mark: string, text: string) => {
    if (!html.includes(mark)) throw new Error(`index.html has no ${mark}`);
    return html.replace(mark, () => text);
  };
  let html = fill(index, '<!-- site:head -->', head(site, page, lang));
  html = fill(html, '<!-- site:shell -->', shell(lang));
  // the page has a <base>, so everything in it starts from the home page
  if (site.gameOnly) html = fill(html, '<section id="about" class="site"><!-- site:about --></section>', '');
  else html = fill(html, '<!-- site:about -->', about(site, page, lang, './'));
  if (up === './') return html;
  html = fill(html, '<html lang="en">', `<html lang="${HTML_LANG[lang]}">`);
  html = fill(html, '<body data-page="home">', `<body data-page="${page}">`);
  return fill(html, '<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <base href="${up}" />`);
}

/** A guide: a page without any script but the one that counts visits */
export function guidePage(site: Site, page: Guide, lang: Lang): string {
  const text = TEXT[lang];
  const up = upFrom(pagePath(page, lang));
  const home = up + pagePath('home', lang);
  const logo = LOGO[lang];
  const links = ([...GUIDES, 'calculator'] as const).map((p) => `<li><a href="${up}${pagePath(p, lang)}"${p === page ? ' aria-current="page"' : ''}>${text.nav[p]}</a></li>`);
  return `<!doctype html>
<html lang="${HTML_LANG[lang]}">
  <head>
    <meta charset="UTF-8" />
    ${site.analytics}
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" type="image/png" sizes="96x96" href="${up}favicon.png" />
    <link rel="apple-touch-icon" href="${up}apple-touch-icon.png" />
    <meta name="theme-color" content="#ffd9e6" />
    ${head(site, page, lang)}
  </head>
  <body class="guide">
    <header>
      <a class="brand" href="${home}"><img src="${up}${logo.file}" width="${logo.width}" height="${logo.height}" alt="${escape(translate(lang, 'app.name'))}" /></a>
      <nav aria-label="${text.guides}"><ul>${links.join('')}</ul></nav>
      <a class="play" href="${home}">${text.play}</a>
    </header>
    <main class="site">
<h1>${textOf(page, lang).h1}</h1>${body(site, page, lang, up)}
<p class="invitation">${text.invitation} <a class="play" href="${home}">${text.play}</a></p>${footer(page, lang, up)}
    </main>
  </body>
</html>
`;
}

export const sitePage = (site: Site, index: string, page: PageId, lang: Lang) => (isApp(page) ? appPage(site, index, page, lang) : guidePage(site, page as Guide, lang));

/** All pages, each with its versions in the other languages */
export function sitemap(site: Site): string {
  const urls = PAGES.flatMap((page) =>
    LANGS.map((lang) => {
      const others = LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${site.url}${pagePath(page, l)}"/>`);
      const fallback = `<xhtml:link rel="alternate" hreflang="x-default" href="${site.url}${pagePath(page, 'en')}"/>`;
      return `<url><loc>${site.url}${pagePath(page, lang)}</loc>${others.join('')}${fallback}</url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}
