import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/catalog-page";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/services/")({
  head: ({ match }) =>
    pageHead(
      "Services en ligne",
      "Découvrez les prestations juridiques, fiscales, comptables et de conformité LEGALIS AFRICA pour les entreprises.", match.context.lang),
  component: CatalogPage,
});
