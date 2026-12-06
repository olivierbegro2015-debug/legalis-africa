import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/pays/ci")({
  head: () =>
    pageHead(
      "Votre cabinet en Côte d’Ivoire",
      "Conseil juridique, fiscal et comptable pour votre entreprise en Côte d’Ivoire, dans le cadre OHADA.",
    ),
  component: Home,
});
