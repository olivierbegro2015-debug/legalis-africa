import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/catalog-page";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/expertises")({
  head: ({ match }) =>
    pageHead(
      "Nos expertises",
      "Juridique OHADA, fiscalité, comptabilité SYSCOHADA, social, conformité et corporate : les expertises LEGALIS AFRICA.", match.context.lang),
  component: () => <CatalogPage expertise />,
});
