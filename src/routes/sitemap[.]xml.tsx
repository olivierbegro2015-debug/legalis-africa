import { createFileRoute } from "@tanstack/react-router";
import { publicAddress, publicPaths } from "@/lib/public-pages";
import { LANGS } from "@/lib/i18n";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        // Addresses are always on the firm's own domain, whatever host served the request.
        const paths = publicPaths();
        const address = publicAddress;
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
