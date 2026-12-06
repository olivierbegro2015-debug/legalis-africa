import { useT } from "@/lib/i18n-context";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/ressources")({
  head: ({ match }) =>
    pageHead(
      "Ressources et référentiels",
      "Retrouvez les organismes de référence pour le droit OHADA, la fiscalité et les obligations sociales en Côte d’Ivoire.", match.context.lang),
  component: Resources,
});
function Resources() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Les sources de vos décisions")}
        description={t("Des points d’entrée institutionnels pour consulter les référentiels applicables à votre activité.")}
      />
      <section className="section">
        <div className="container-main max-w-4xl">
          {[
            {
              c: "DROIT DES AFFAIRES",
              t: "OHADA — Organisation pour l’Harmonisation en Afrique du Droit des Affaires",
              d: "Actes uniformes et informations institutionnelles. Vérifiez la version et le champ d’application avant toute utilisation.",
              url: "https://www.ohada.org/",
            },
            {
              c: "FISCALITÉ · CÔTE D’IVOIRE",
              t: "Direction générale des Impôts",
              d: "Informations fiscales et publications de la DGI ivoirienne. Les obligations dépendent notamment du régime et de l’exercice concerné.",
              url: "https://www.dgi.gouv.ci/",
            },
            {
              c: "SOCIAL · CÔTE D’IVOIRE",
              t: "Caisse nationale de Prévoyance sociale",
              d: "Informations institutionnelles relatives à la protection sociale et aux obligations des employeurs.",
              url: "https://www.cnps.ci/",
            },
          ].map((r) => (
            <a
              className="resource-row"
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              key={r.t}
            >
              <span className="eyebrow">{t(r.c)}</span>
              <h3 className="flex justify-between gap-4">
                {t(r.t)}
                <ArrowUpRight className="shrink-0" size={20} />
              </h3>
              <p>{t(r.d)}</p>
              <span className="text-xs text-muted-foreground">
                {t("Consulter le site institutionnel ↗")}</span>
            </a>
          ))}
          <div className="notice mt-7">
            {t("Ces liens ne constituent pas un conseil individualisé. Le cabinet doit vérifier les textes, leur date de validité et leur application à votre situation avant toute recommandation.")}</div>
        </div>
      </section>
    </SiteShell>
  );
}
