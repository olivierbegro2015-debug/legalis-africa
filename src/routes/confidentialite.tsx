import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/confidentialite")({
  head: () =>
    pageHead(
      "Informations de confidentialité",
      "Informations sur les données de compte et les demandes enregistrées dans LEGALIS AFRICA DIGITAL.",
    ),
  component: Privacy,
});
function Privacy() {
  return (
    <SiteShell>
      <PageBanner
        title="Informations de confidentialité"
        description="Les informations essentielles sur vos données dans cette version du portail."
      />
      <section className="section">
        <div className="container-main prose max-w-3xl">
          <h2>Données demandées</h2>
          <p>
            Le compte utilise votre adresse e-mail et, lorsque vous les renseignez, votre nom et
            votre entreprise. Une demande de mission contient la prestation, son objet, l’entreprise
            et la description du besoin.
          </p>
          <h2>Utilisation et accès</h2>
          <p>
            Ces données permettent d’enregistrer et de retrouver vos demandes. Les demandes sont
            associées à votre compte : un client ne peut pas consulter celles d’un autre client. Les
            accès professionnels ne sont pas encore ouverts.
          </p>
          <h2>Documents sensibles et services tiers</h2>
          <p>
            Ne transmettez pas de document confidentiel dans la description initiale. Aucune liaison
            SANKOFA ONE ni aucun paiement n’est activé dans cette version. Les connexions Google et
            Lovable font intervenir le fournisseur choisi pour vérifier votre identité.
          </p>
          <h2>Avant la mise en service commerciale</h2>
          <p>
            La politique définitive doit préciser l’identité et les coordonnées du responsable de
            traitement, les bases juridiques, les durées de conservation, les sous-traitants, les
            transferts éventuels et la procédure d’exercice des droits. Ces éléments nécessitent une
            validation du cabinet ; cette page n’atteste pas une conformité réglementaire complète.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
