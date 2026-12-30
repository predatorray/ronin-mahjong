import { createContext, ReactNode, useContext, useEffect, useMemo } from 'react';
import { character, Lang, limitName, MessageKey, translate, yakuName } from '../i18n';

const LangContext = createContext<Lang>('en');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    document.title = translate(lang, 'app.name');
  }, [lang]);
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** Translation helpers bound to the current language */
export function useT() {
  const lang = useContext(LangContext);
  return useMemo(
    () => ({
      lang,
      t: (key: MessageKey, params?: Record<string, string | number>) => translate(lang, key, params),
      yaku: (id: string, fallback: string) => yakuName(lang, id, fallback),
      limit: (l: string) => limitName(lang, l),
      character: (id: string | undefined) => character(lang, id),
    }),
    [lang],
  );
}
