import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader } from "@tanstack/react-start/server";
import { LANG_COOKIE, isLang, pickLang, type Lang } from "./i18n";

function readBrowserCookie(): string | undefined {
  const found = document.cookie.split("; ").find((c) => c.startsWith(`${LANG_COOKIE}=`));
  return found?.slice(LANG_COOKIE.length + 1);
}

/** Language of the page being rendered; the server and the browser must agree on it. */
export const currentLang = createIsomorphicFn()
  .server(
    (): Lang =>
      pickLang({
        chosen: getCookie(LANG_COOKIE),
        country: getRequestHeader("cf-ipcountry"),
        acceptLanguage: getRequestHeader("accept-language"),
      }),
  )
  .client((): Lang => {
    const chosen = readBrowserCookie();
    if (isLang(chosen)) return chosen;
    // No choice yet: keep the language the server sent this page in.
    const sent = document.documentElement.lang;
    return isLang(sent) ? sent : "fr";
  });

/** Remembers the visitor's choice. SameSite=None so it also works inside the embedded preview. */
export function rememberLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; SameSite=None; Secure`;
}
