import { useCallback } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { isLang, langDir, translate, type Lang } from "./i18n";
import { rememberLang } from "./lang";

/** Language of the current page, decided once in the root route. */
export function useLang(): Lang {
  const lang = useRouterState({
    select: (s) => (s.matches[0]?.context as { lang?: unknown } | undefined)?.lang,
  });
  return isLang(lang) ? lang : "fr";
}

/** `t("Phrase française")` gives the sentence in the visitor's language. */
export function useT() {
  const lang = useLang();
  return useCallback(<T,>(value: T): T => translate(lang, value), [lang]);
}

export function useSetLang() {
  const router = useRouter();
  return useCallback(
    (lang: Lang) => {
      rememberLang(lang);
      document.documentElement.lang = lang;
      document.documentElement.dir = langDir(lang);
      void router.invalidate();
    },
    [router],
  );
}
