import { useLang, useT } from "@/lib/i18n-context";
import { LANGS, langDir } from "@/lib/i18n";
import { pageSetup } from "@/lib/lang";
import { isIndexable, publicAddress } from "@/lib/public-pages";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { setUpOffline } from "@/lib/offline";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const t = useT();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("Page introuvable")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("La page demandée n’existe pas ou a été déplacée.")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("Retour à l’accueil")}</Link>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const t = useT();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("Cette page n’a pas pu se charger")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Veuillez réessayer ou revenir à l’accueil.")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("Réessayer")}</Button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t("Retour à l’accueil")}</a>
        </div>
      </div>
    </div>
  );
}

/** Canonical and language links for an indexable page; nothing for sign-in, private or unknown pages. */
function languageLinks(pathname: string, langParam: string | null) {
  if (!isIndexable(pathname)) return [];
  return [
    { rel: "canonical", href: publicAddress(pathname, langParam ?? "fr") },
    ...LANGS.map(([lang]) => ({ rel: "alternate", hrefLang: lang, href: publicAddress(pathname, lang) })),
    { rel: "alternate", hrefLang: "x-default", href: publicAddress(pathname, "fr") },
  ];
}

/** og:url for an indexable page; robots noindex for every other page. */
function indexingMeta(pathname: string, langParam: string | null) {
  return isIndexable(pathname)
    ? [{ property: "og:url", content: publicAddress(pathname, langParam ?? "fr") }]
    : [{ name: "robots", content: "noindex, nofollow" }];
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // The page language is decided once here, the same way on the server and in the browser.
  // `path` is the address really asked for, so an unknown address is never mistaken for the home page.
  beforeLoad: ({ location }) => ({ ...pageSetup(), path: location.pathname }),
  head: ({ match }) => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "LEGALIS AFRICA" },
      {
        name: "description",
        content: "Cabinet d’accompagnement juridique, fiscal et comptable en Côte d’Ivoire.",
      },
      { name: "author", content: "LEGALIS AFRICA" },
      { name: "google-site-verification", content: "-nIZzUHt7GhtLT-g8p0a-HJ2V31d5IAExemzVcqJNVg" },
      { property: "og:title", content: "LEGALIS AFRICA" },
      {
        property: "og:description",
        content: "Cabinet d’accompagnement juridique, fiscal et comptable en Côte d’Ivoire.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0b1f33" },
      { name: "apple-mobile-web-app-title", content: "LEGALIS AFRICA" },
      ...indexingMeta(match.context.path, match.context.langParam),
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      // One address per page and per language for search engines.
      ...languageLinks(match.context.path, match.context.langParam),
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=DM+Serif+Display&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const lang = useLang();
  return (
    <html lang={lang} dir={langDir(lang)} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") queryClient.clear();
      else void queryClient.invalidateQueries();
      void router.invalidate();
    });
    return () => subscription.unsubscribe();
  }, [router, queryClient]);
  useEffect(() => {
    void setUpOffline().catch(() => undefined);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}
