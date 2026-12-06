import { useT } from "@/lib/i18n-context";
import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/confidentialite")({
  head: ({ match }) =>
    pageHead(
      "Informations de confidentialité",
      "Informations sur les données de compte et les demandes enregistrées dans LEGALIS AFRICA.", match.context.lang),
  component: Privacy,
});
function Privacy() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Informations de confidentialité")}
        description={t("Les informations essentielles sur vos données dans cette version du portail.")}
      />
      <section className="section">
        <div className="container-main prose max-w-3xl">
          <h2>{t("Données demandées")}</h2>
          <p>
            {t("Le compte utilise votre adresse e-mail et, lorsque vous les renseignez, votre nom et votre entreprise. Une demande de mission contient la prestation, son objet, l’entreprise et la description du besoin.")}</p>
          <h2>{t("Utilisation et accès")}</h2>
          <p>
            {t("Ces données permettent d’enregistrer et de retrouver vos demandes. Les demandes sont associées à votre compte : un client ne peut pas consulter celles d’un autre client. Les accès professionnels ne sont pas encore ouverts.")}</p>
          <h2>{t("Documents sensibles et services tiers")}</h2>
          <p>
            {t("Ne transmettez pas de document confidentiel dans la description initiale. Aucune liaison SANKOFA ONE ni aucun paiement n’est activé dans cette version. Les connexions Google et Lovable font intervenir le fournisseur choisi pour vérifier votre identité.")}</p>
          <h2>{t("Responsable du traitement et vos droits")}</h2>
          <p>{t("Le responsable du traitement est LEGALIS AFRICA, dont les coordonnées figurent dans les mentions légales. Vos données sont traitées conformément à la loi ivoirienne n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel, sous le contrôle de l’ARTCI. Vous pouvez demander l’accès, la rectification ou la suppression de vos données, ou vous opposer à leur traitement, en écrivant à l’adresse e-mail du cabinet.")}</p>
          <h2>{t("Témoins de connexion (cookies)")}</h2>
          <p>{t("Le site utilise des témoins nécessaires à son fonctionnement (langue choisie, session de connexion) et une mesure d’audience des pages consultées. Il n’affiche aucune publicité.")}</p>
          <h2>{t("Avant la mise en service commerciale")}</h2>
          <p>
            {t("La politique définitive doit préciser l’identité et les coordonnées du responsable de traitement, les bases juridiques, les durées de conservation, les sous-traitants, les transferts éventuels et la procédure d’exercice des droits. Ces éléments nécessitent une validation du cabinet ; cette page n’atteste pas une conformité réglementaire complète.")}</p>
        </div>
      </section>
    </SiteShell>
  );
}
