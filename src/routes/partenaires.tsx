import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { useT } from "@/lib/i18n-context";
import { PARTNER_ACTIVITIES } from "@/lib/partners";

export const Route = createFileRoute("/partenaires")({
  head: ({ match }) =>
    pageHead(
      "Espace partenaires",
      "Devenez partenaire du cabinet LEGALIS AFRICA : demandez votre accès, recommandez une entreprise et suivez vos recommandations en ligne.",
      match.context.lang,
    ),
  component: Partners,
});

function Partners() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Espace partenaires")}
        description={t("Un espace en ligne pour les professionnels et institutions qui orientent des entreprises vers le cabinet.")}
      />
      <section className="section">
        <div className="container-main content-columns">
          <div className="prose">
            <div className="eyebrow">{t("COMMENT ÇA MARCHE")}</div>
            <h2 className="page-title">{t("Recommandez une entreprise, suivez la suite en ligne.")}</h2>
            <ol className="list-decimal pl-5">
              <li>{t("Vous créez un compte et demandez votre accès partenaire.")}</li>
              <li>{t("Le cabinet étudie votre demande et vous répond dans votre espace.")}</li>
              <li>{t("Une fois accepté, vous recommandez une entreprise avec l’accord de son dirigeant.")}</li>
              <li>{t("Vous suivez l’avancement de chaque recommandation, sans accéder au dossier du client.")}</li>
            </ol>
            <Button className="mt-6" asChild>
              <Link to="/espace-partenaire">
                {t("Accéder à l’espace partenaires")} <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="prose">
            <h2>{t("À qui s’adresse cet espace")}</h2>
            <ul>
              {PARTNER_ACTIVITIES.slice(0, -1).map((a) => (
                <li key={a}>{t(a)}</li>
              ))}
            </ul>
            <h2>{t("Ce que l’espace ne fait pas")}</h2>
            <p>
              {t("Un partenaire ne voit jamais les dossiers, documents ou messages d’un client. Les conditions de chaque partenariat sont convenues par écrit avec le cabinet.")}
            </p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
