import { createFileRoute } from "@tanstack/react-router";
import { services } from "@/lib/catalog";
import { LANGS } from "@/lib/i18n";

const PAGES = [
  "/",
  "/services",
  "/offres",
  "/a-propos",
  "/contact",
  "/diagnostic",
  "/ressources",
  "/aide",
  "/innovations",
  "/partenaires",
  "/sankofa-one",
  "/confidentialite",
  "/mentions-legales",
  "/cgu",
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = new URL(request.url).origin;
        const paths = [...PAGES, ...services.map((s) => `/services/${s.slug}`)];
        const address = (path: string, lang: string) =>
          `${origin}${path}${lang === "fr" ? "" : `?lang=${lang}`}`;
        const entries = paths.flatMap((path) =>
          LANGS.map(([lang]) => {
            const alternates = LANGS.map(
              ([other]) =>
                `    <xhtml:link rel="alternate" hreflang="${other}" href="${address(path, other)}"/>`,
            ).join("\n");
            return `  <url>\n    <loc>${address(path, lang)}</loc>\n${alternates}\n  </url>`;
          }),
        );
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml" } });
      },
    },
  },
});
