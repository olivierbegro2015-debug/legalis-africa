import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/catalog-page";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/expertises")({
  head: () =>
    pageHead(
      "Nos expertises",
      "Juridique OHADA, fiscalité, comptabilité SYSCOHADA, social, conformité et corporate : les expertises LEGALIS AFRICA.",
    ),
  component: () => <CatalogPage expertise />,
});
