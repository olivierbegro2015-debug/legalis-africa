import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Cabinet juridique, fiscal et comptable en ligne",
      "LEGALIS AFRICA DIGITAL accompagne les entreprises en Côte d’Ivoire : conseil juridique OHADA, fiscalité, comptabilité et conformité.",
    ),
  component: Home,
});
