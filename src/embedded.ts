/**
 * The address of the site, in a build for another one (`npm run build:itch`). There the game runs in a
 * frame, from a file host whose address changes with every upload: it is not a page to come back to, to
 * send to a friend or to install. Undefined on the site itself.
 */
export const siteElsewhere = (): string | undefined => import.meta.env.VITE_SITE_URL;
