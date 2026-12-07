import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { pageHead } from "@/lib/catalog";
import { COMPANY } from "@/lib/legal";
import photo from "@/assets/droit-technologie-afrique.jpg.asset.json";
export const Route = createFileRoute("/")({
  head: ({ match }) => {
    const head = pageHead(
      "Cabinet d’accompagnement juridique, fiscal et comptable",
      "LEGALIS AFRICA, cabinet d’accompagnement juridique, fiscal et comptable, accompagne les entreprises en Côte d’Ivoire : droit OHADA, fiscalité, comptabilité et conformité.", match.context.lang);
    return {
      ...head,
      meta: [
        ...head.meta,
        { property: "og:image", content: new URL(photo.url, COMPANY.site).href },
        { name: "twitter:image", content: new URL(photo.url, COMPANY.site).href },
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
            serviceType: ["Accompagnement juridique", "Fiscalité", "Comptabilité", "Conformité"],
          }),
        },
      ],
    };
  },
  component: Home,
});
