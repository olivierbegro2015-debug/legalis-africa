import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { pageHead } from "@/lib/catalog";
import photo from "@/assets/olivier-begro-bras-croises.jpg.asset.json";
export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead(
      "Cabinet juridique, fiscal et comptable en ligne",
      "LEGALIS AFRICA accompagne les entreprises en Côte d’Ivoire : conseil juridique OHADA, fiscalité, comptabilité et conformité.",
    );
    return {
      ...head,
      meta: [
        ...head.meta,
        { property: "og:image", content: photo.url },
        { name: "twitter:image", content: photo.url },
      ],
    };
  },
  component: Home,
});
