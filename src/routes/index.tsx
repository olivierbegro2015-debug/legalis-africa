import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { pageHead } from "@/lib/catalog";
import photo from "@/assets/olivier-begro-serieux.jpg.asset.json";
export const Route = createFileRoute("/")({
  head: ({ match }) => {
    const head = pageHead(
      "Cabinet juridique, fiscal et comptable en ligne",
      "LEGALIS AFRICA accompagne les entreprises en Côte d’Ivoire : conseil juridique OHADA, fiscalité, comptabilité et conformité.", match.context.lang);
    return {
      ...head,
      meta: [
        ...head.meta,
        { property: "og:image", content: photo.url },
        { name: "twitter:image", content: photo.url },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LegalService",
            name: "LEGALIS AFRICA",
            url: match.context.origin,
            areaServed: { "@type": "Country", name: "Côte d’Ivoire" },
            knowsLanguage: ["fr", "en", "pt", "es", "ar"],
            serviceType: ["Conseil juridique", "Fiscalité", "Comptabilité", "Conformité"],
          }),
        },
      ],
    };
  },
  component: Home,
});
