import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/pays/ci")({
  head: ({ match }) =>
    pageHead(
      "Votre cabinet en Côte d’Ivoire",
      "Accompagnement juridique, fiscal et comptable pour votre entreprise en Côte d’Ivoire, dans le cadre OHADA.", match.context.lang),
  component: Home,
});
