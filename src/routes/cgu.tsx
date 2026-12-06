import { useT } from "@/lib/i18n-context";
import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/cgu")({
  head: ({ match }) => pageHead("Conditions générales d’utilisation", "Les règles d’utilisation du site LEGALIS AFRICA et de son espace client.", match.context.lang),
  component: Terms,
});
function Terms() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner title={t("Conditions générales d’utilisation")} description={t("Les règles d’utilisation du site LEGALIS AFRICA et de son espace client.")} />
      <section className="section">
        <div className="container-main prose max-w-3xl">
          <h2>{t("Objet")}</h2>
          <p>{t("Les présentes conditions encadrent l’utilisation du site LEGALIS AFRICA et de son espace client. En utilisant le site, vous les acceptez.")}</p>
          <h2>{t("Compte et espace client")}</h2>
          <p>{t("L’espace client est réservé aux titulaires d’un compte. Vous êtes responsable de la confidentialité de vos identifiants et de l’exactitude des informations et documents que vous transmettez.")}</p>
          <h2>{t("Prestations et honoraires")}</h2>
          <p>{t("Une demande déposée en ligne n’engage le cabinet qu’après sa prise en charge par un professionnel. Les montants affichés « à partir de » sont indicatifs ; les honoraires sont fixés par un devis ou une lettre de mission.")}</p>
          <h2>{t("Outils automatiques")}</h2>
          <p>{t("L’assistant d’orientation et les résumés automatiques aident à orienter et à trier les demandes. Ils ne remplacent pas l’analyse d’un professionnel et ne constituent pas un avis.")}</p>
          <h2>{t("Usage du site")}</h2>
          <p>{t("Vous vous engagez à ne pas détourner le site de sa finalité, à ne pas tenter d’accéder aux données d’autrui et à ne transmettre que des contenus licites.")}</p>
          <h2>{t("Droit applicable")}</h2>
          <p>{t("Les présentes conditions sont soumises au droit ivoirien et au droit uniforme OHADA applicable.")}</p>
        </div>
      </section>
    </SiteShell>
  );
}
