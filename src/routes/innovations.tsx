import { createFileRoute, Link } from "@tanstack/react-router";
import { EcosystemList } from "@/components/ecosystem-list";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { useT } from "@/lib/i18n-context";

export const Route = createFileRoute("/innovations")({
  head: ({ match }) =>
    pageHead(
      "Innovations",
      "Les solutions technologiques autour du cabinet LEGALIS AFRICA : SANKOFA ONE, E-DFE AFRICA, FISCALIS 360 et DJELI IA.",
      match.context.lang,
    ),
  component: Innovations,
});

function Innovations() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Nos solutions technologiques")}
        description={t("L’expertise du cabinet, prolongée par des plateformes spécialisées.")}
      />
      <section className="section">
        <div className="container-main">
          <EcosystemList />
          <p className="price-note mt-8">
            {t("Chaque plateforme est distincte de LEGALIS AFRICA et garde son propre périmètre. Aucune donnée n’est échangée avec elles sans l’accord de l’entreprise concernée.")}
          </p>
          <Button className="mt-6" asChild>
            <Link to="/contact">{t("Demander une consultation")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
