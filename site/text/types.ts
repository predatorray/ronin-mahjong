import type { Guide, PageId } from '../pages';

/**
 * The text of the site in one language. The bodies are HTML, in which these stand for something else:
 *
 * - `{hand 234m +5m}`: the tiles of a hand (see `parseHand`)
 * - `{link yaku}`: the address of a page
 * - `{yaku}`: the list of all yaku, with `yakuText`
 * - `{points child}`, `{points dealer}`, `{limits}`: tables with the points of a hand
 */
export interface SiteText {
  /** short names of the pages, for links */
  nav: Record<PageId, string>;
  /** the links to all pages, and to the other languages */
  guides: string;
  languages: string;
  play: string;
  /** the last words of a guide, next to the button that starts the game */
  invitation: string;
  /** what the picture of the table shows */
  table: string;
  home: PageText;
  calculator: PageText;
  guide: Record<Guide, PageText>;
  /** headings of the groups in the list of yaku, by han */
  yakuGroups: Record<1 | 2 | 3 | 6 | 13, string>;
  yakuText: Record<string, string>;
  /** the name of the yaku that dragons and winds share */
  yakuhai: string;
  /** what a yaku is worth: closed, and after a call */
  han: (closed: number, open: number | null) => string;
  points: {
    han: (n: number) => string;
    fu: (n: number) => string;
    ron: string;
    tsumo: string;
    /** a tsumo that everybody pays the same for */
    all: (points: string) => string;
    limit: string;
    child: string;
    dealer: string;
  };
}

export interface PageText {
  /** for the tab and the search results */
  title: string;
  description: string;
  h1: string;
  body: string;
}
