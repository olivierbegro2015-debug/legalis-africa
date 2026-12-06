import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/a-propos")({
  head: ({ match }) =>
    pageHead(
      "Le cabinet",
      "Découvrez la mission LEGALIS AFRICA : un accompagnement juridique, fiscal et comptable numérique sous responsabilité professionnelle.", match.context.lang),
  component: About,
});
function About() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Un cabinet africain. Une relation de confiance.")}
        description={t("LEGALIS AFRICA rapproche le conseil professionnel de votre quotidien d’entrepreneur.")}
      />
      <section className="section">
        <div className="container-main content-columns">
          <div className="prose">
            <div className="eyebrow">{t("NOTRE MISSION")}</div>
            <h2 className="page-title">{t("L’expertise au service de votre entreprise.")}</h2>
            <p>
              {t("Notre ambition : réunir le conseil juridique, fiscal et comptable dans un parcours accessible à distance, de l’expression du besoin à la remise des livrables.")}</p>
            <p>
              {t("Le périmètre initial couvre la Côte d’Ivoire et le droit OHADA applicable. Chaque mission est définie selon votre situation, les exigences locales et les habilitations nécessaires.")}</p>
            <h2>{t("La technologie accompagne. Le professionnel décide.")}</h2>
            <p>
              {t("Les outils numériques facilitent les échanges et le suivi. Les analyses sensibles et les actes réglementés nécessitent une validation humaine et les habilitations adéquates.")}</p>
          </div>
          <div className="prose">
            <h2>{t("Nos engagements")}</h2>
            <ul>
              <li>{t("Un périmètre clair avant engagement")}</li>
              <li>{t("Une relation client accessible à distance")}</li>
              <li>{t("La limitation des données aux besoins de la mission")}</li>
              <li>{t("La distinction entre préparation, conseil et acte réservé")}</li>
              <li>{t("Une qualification préalable des demandes")}</li>
            </ul>
            <h2>{t("Complémentaire à SANKOFA ONE")}</h2>
            <p>
              {t("SANKOFA ONE et LEGALIS AFRICA sont deux environnements distincts. La formalisation en libre-service ne se confond pas avec les missions de conseil individualisé du cabinet. Aucune connexion n’est actuellement activée.")}</p>
            <Button asChild>
              <Link to="/contact">{t("Parlons de votre entreprise")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
