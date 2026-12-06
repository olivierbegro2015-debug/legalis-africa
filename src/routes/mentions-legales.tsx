import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
import { COMPANY } from "@/lib/legal";
export const Route = createFileRoute("/mentions-legales")({
  head: ({ match }) => pageHead("Mentions légales", "Éditeur, hébergement et protection des données du site LEGALIS AFRICA.", match.context.lang),
  component: LegalNotice,
});
function LegalNotice() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner title={t("Mentions légales")} description={t("L’identité de l’éditeur du site, son hébergement et le cadre applicable à vos données.")} />
      <section className="section">
        <div className="container-main prose max-w-3xl">
          <h2>{t("Éditeur")}</h2>
          <dl className="legal-facts">
            <dt>{t("Dénomination")}</dt><dd>{COMPANY.name}</dd>
            <dt>{t("Forme juridique")}</dt><dd>{t(COMPANY.form)}</dd>
            <dt>{t("Capital social")}</dt><dd>{COMPANY.capital}</dd>
            <dt>{t("Immatriculation au RCCM")}</dt><dd dir="ltr">{COMPANY.rccm}</dd>
            <dt>{t("Date d’immatriculation")}</dt><dd>{t(COMPANY.registeredOn)}</dd>
            <dt>{t("Siège social")}</dt><dd>{t(COMPANY.seat)}</dd>
            <dt>{t("Adresse postale")}</dt><dd>{t(COMPANY.postal)}</dd>
            <dt>{t("Téléphone")}</dt><dd><a href={COMPANY.phoneHref} dir="ltr">{COMPANY.phone}</a></dd>
            <dt>{t("E-mail")}</dt><dd><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></dd>
            <dt>{t("Gérant")}</dt><dd>{COMPANY.manager}</dd>
          </dl>
          <h2>{t("Directeur de la publication")}</h2>
          <p>{t("Olivier BEGRO, Gérant de LEGALIS AFRICA.")}</p>
          <h2>{t("Hébergement")}</h2>
          <p>{t("Le site est hébergé par Lovable (Lovable Labs Incorporated) sur une infrastructure Cloudflare, Inc. (101 Townsend St, San Francisco, CA 94107, États-Unis). Les données sont enregistrées dans l’infrastructure Lovable Cloud.")}</p>
          <h2>{t("Propriété intellectuelle")}</h2>
          <p>{t("La marque LEGALIS AFRICA, son logo, ses textes et ses illustrations sont la propriété de LEGALIS AFRICA. Toute reproduction sans autorisation écrite est interdite.")}</p>
          <h2>{t("Données personnelles")}</h2>
          <p>{t("Les données sont traitées conformément à la loi ivoirienne n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel, sous le contrôle de l’ARTCI. Le détail figure dans la politique de confidentialité.")}</p>
          <p><Link to="/confidentialite" className="underline">{t("Politique de confidentialité")}</Link></p>
          <h2>{t("Nature du service")}</h2>
          <p>{t("Les contenus publics du site, l’assistant d’orientation et le diagnostic sont fournis à titre d’information et ne constituent pas un avis juridique, fiscal ou comptable. Toute prestation fait l’objet d’une validation par un professionnel du cabinet.")}</p>
        </div>
      </section>
    </SiteShell>
  );
}
