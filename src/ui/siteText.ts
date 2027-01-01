/**
 * The text of the site below the game (see site/). The page brings it in its own language, and search
 * engines read it there. If the game is in another language, the text comes from the page in that one.
 */
import { useEffect, useState } from 'react';
import { type PageId, pagePath } from '../../site/pages';
import { siteElsewhere } from '../embedded';
import { Lang, PAGE_LANG, translate } from '../i18n';

/** What this page shows when no game is open */
export const PAGE = (document.body.dataset.page ?? 'home') as Extract<PageId, 'home' | 'calculator'>;

const section = () => document.getElementById('about');
let shown = PAGE_LANG;

/** Keeps the text and the title of the page in line with the game. */
export function useSiteText(lang: Lang, visible: boolean): void {
  const [title, setTitle] = useState(document.title);

  useEffect(() => {
    // there is nothing to scroll to in a game
    const text = section();
    if (text) text.hidden = !visible;
    if (!visible) window.scrollTo(0, 0);
  }, [visible]);

  useEffect(() => {
    if (lang === shown || !section()) return;
    let live = true;
    const load = async () => {
      const response = await fetch(`./${pagePath(PAGE, lang)}`);
      if (!response.ok) return;
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const text = page.getElementById('about');
      if (!live || !text) return;
      section()?.replaceChildren(...text.childNodes);
      setTitle(page.title);
      shown = lang;
    };
    // without a network it stays as it is
    load().catch(() => undefined);
    return () => {
      live = false;
    };
  }, [lang]);

  useEffect(() => {
    document.title = visible ? title : translate(lang, 'app.name');
  }, [visible, title, lang]);
}

export function showSiteText(lang: Lang): void {
  const site = siteElsewhere();
  if (site) return void window.open(site + pagePath('how-to-play', lang), '_blank', 'noopener');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  section()?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
}
