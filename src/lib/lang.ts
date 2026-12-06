import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie, getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { LANG_COOKIE, isLang, pickLang, type Lang } from "./i18n";

function readBrowserCookie(): string | undefined {
  const found = document.cookie.split("; ").find((c) => c.startsWith(`${LANG_COOKIE}=`));
  return found?.slice(LANG_COOKIE.length + 1);
}

export type PageSetup = {
  /** Language the page is shown in. */
  lang: Lang;
  /** Language asked for in the address (?lang=en), which search engines index as its own page. */
  langParam: Lang | null;
  /** Public address of the site, for links that must be absolute. */
  origin: string;
};

const paramOf = (search: string): Lang | null => {
  const asked = new URLSearchParams(search).get("lang");
  return isLang(asked) ? asked : null;
};

/** Language and address of the page being rendered; the server and the browser must agree. */
export const pageSetup = createIsomorphicFn()
  .server((): PageSetup => {
    const req = getRequest();
    const url = new URL(req.url);
    const langParam = paramOf(url.search);
    // x-forwarded-host is only trustworthy behind the sandbox's localhost rewrite.
    const sandboxHost = url.hostname === "localhost" ? req.headers.get("x-forwarded-host") : null;
    return {
      langParam,
      origin: sandboxHost ? `https://${sandboxHost}` : url.origin,
      lang:
        langParam ??
        pickLang({
          chosen: getCookie(LANG_COOKIE),
          country: getRequestHeader("cf-ipcountry"),
          acceptLanguage: getRequestHeader("accept-language"),
        }),
    };
  })
  .client((): PageSetup => {
    const langParam = paramOf(window.location.search);
    const chosen = readBrowserCookie();
    // No choice yet: keep the language the server sent this page in.
    const sent = document.documentElement.lang;
    return {
      langParam,
      origin: window.location.origin,
      lang: langParam ?? (isLang(chosen) ? chosen : isLang(sent) ? sent : "fr"),
    };
  });

/** Remembers the visitor's choice. SameSite=None so it also works inside the embedded preview. */
export function rememberLang(lang: Lang) {
  // The visitor's own choice replaces a language asked for in the address.
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.delete("lang");
    window.history.replaceState(window.history.state, "", url);
  }
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; SameSite=None; Secure`;
}
