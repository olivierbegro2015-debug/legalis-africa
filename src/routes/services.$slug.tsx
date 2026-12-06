import { useLang, useT } from "@/lib/i18n-context";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { services, formatPrice, pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const s = services.find((s) => s.slug === params.slug);
    if (!s) throw notFound();
    return s;
  },
  head: ({ loaderData, match }) =>
    pageHead(
      loaderData?.title ?? "Prestation",
      loaderData?.description ?? "Accompagnement professionnel LEGALIS AFRICA.", match.context.lang),
  component: Service,
});
function Service() {
  const t = useT();
  const lang = useLang();
  const s = Route.useLoaderData();
  return (
    <SiteShell>
      <PageBanner title={t(s.title)} description={t(s.description)} eyebrow={`LEGALIS ${t(s.desk)}`} />
      <section className="section">
        <div className="container-main content-columns">
          <div className="prose">
            <h2>{t("Un accompagnement adapté à votre situation")}</h2>
            <p>
              {t("Cette prestation s’adresse aux entreprises et aux porteurs de projets en Côte d’Ivoire. Le cabinet examine le besoin, les parties concernées et les habilitations requises avant de confirmer la mission.")}</p>
            <h2>{t("Les livrables de la mission")}</h2>
            <ul>
              {s.deliverables.map((d) => (
                <li key={d}>{t(d)}</li>
              ))}
            </ul>
            <h2>{t("Les éléments à préparer")}</h2>
            <ul>
              {s.documents.map((d) => (
                <li key={d}>{t(d)}</li>
              ))}
            </ul>
            <h2>{t("Périmètre et conditions")}</h2>
            <p>
              {t("Le devis et la lettre de mission précisent le volume de travail, les exclusions, les délais et le professionnel responsable. Aucun dépôt administratif, certification ou acte réservé n’est exécuté sans autorisation et habilitation adéquates.")}</p>
          </div>
          <aside>
            <div className="eyebrow">{t("VOTRE ACCOMPAGNEMENT")}</div>
            <p className="quote-price mt-5">{formatPrice(s.price, lang)}</p>
            <p className="page-intro mb-6">
              {t("Tarif indicatif. Une proposition adaptée vous sera transmise après qualification.")}</p>
            <Button asChild size="lg" className="w-full">
              <Link to="/contact" search={{ service: s.slug }}>
                {t("Demander cette prestation")}{" "}<ArrowUpRight />
              </Link>
            </Button>
            <div className="mt-6 space-y-4 text-xs text-muted-foreground">
              <p className="flex gap-2">
                <Check size={15} /> {t("Sans abonnement obligatoire")}</p>
              <p className="flex gap-2">
                <Check size={15} /> {t("Périmètre confirmé avant engagement")}</p>
              <p className="flex gap-2">
                <Check size={15} /> {t("Revue professionnelle des livrables sensibles")}</p>
            </div>
            <div className="notice mt-8">
              {t("Les pièces confidentielles seront demandées uniquement dans un cadre sécurisé. Ne les joignez pas à votre demande initiale.")}</div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
