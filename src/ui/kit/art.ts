/** Pictures from public/art and the characters, and loading them before they are shown. */
import type { Lang } from '../../i18n';

const base = () => import.meta.env.BASE_URL ?? './';
export const artUrl = (file: string) => `${base()}art/${file}`;

const LOGO: Record<Lang, string> = { en: 'logo_en.webp', ja: 'logo_ja.webp', zh: 'logo_zh-Hans.webp', 'zh-Hant': 'logo_zh-Hant.webp' };
export const logoUrl = (lang: Lang) => artUrl(LOGO[lang]);

/** Resolves when all pictures are decoded, or could not be loaded. */
export async function preloadArt(urls: string[]): Promise<void> {
  await Promise.all(
    urls.map(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode().catch(() => undefined);
    }),
  );
}
