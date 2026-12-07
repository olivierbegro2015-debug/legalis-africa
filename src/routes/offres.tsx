import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/offres")({
  head: ({ match }) =>
    pageHead(
      "Offres entreprises",
      "Accompagnement Essentiel, Business et Corporate : des offres de conseil récurrent à définir selon les besoins de votre entreprise.", match.context.lang),
  component: Offers,
});
function Offers() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Un accompagnement à votre mesure")}
        description={t("Une mission ponctuelle ou une relation dans la durée. Le bon niveau d’expertise, au bon moment.")}
      />
      <section className="section">
        <div className="container-main">
          <div className="offer-grid">
            {[
              {
                n: "Essentiel",
                p: "À partir de 150 000 FCFA / mois",
                d: "Pour poser les bases et suivre vos premières obligations.",
                items: [
                  "Suivi des besoins courants",
                  "Point de situation périodique",
                  "Orientation juridique et fiscale",
                ],
              },
              {
                n: "Business",
                p: "À partir de 250 000 FCFA / mois",
                d: "Pour structurer une entreprise en croissance.",
                items: [
                  "Accompagnement coordonné",
                  "Suivi des priorités de conformité",
                  "Interlocuteur pour vos missions",
                ],
              },
              {
                n: "Corporate",
                p: "À partir de 500 000 FCFA / mois",
                d: "Pour les organisations aux enjeux complexes.",
                items: [
                  "Périmètre d’accompagnement sur mesure",
                  "Gouvernance et opérations corporate",
                  "Mobilisation des expertises nécessaires",
                ],
              },
            ].map((o, i) => (
              <article key={o.n} className={`offer ${i === 1 ? "featured" : ""}`}>
                <div className="eyebrow">{t("ACCOMPAGNEMENT")}</div>
                <h2 className="page-title">{t(o.n)}</h2>
                <strong>{t(o.p)}</strong>
                <p className="page-intro mt-5">{t(o.d)}</p>
                <ul>
                  {o.items.map((x) => (
                    <li key={x}>{t(x)}</li>
                  ))}
                </ul>
                <Button variant={i === 1 ? "default" : "outline"} className="w-full mt-5" asChild>
                  <Link to="/contact" search={{ service: `Accompagnement ${o.n}` }}>
                    {t("Demander une proposition")}</Link>
                </Button>
              </article>
            ))}
          </div>
          <div className="offer-conditions">
            <h2>{t("Conditions des offres")}</h2>
            <ul>
              <li>{t("Les montants affichés sont des prix de départ ; le prix définitif figure dans le devis.")}</li>
              <li>{t("Le devis précise le périmètre, les volumes, la fréquence, la durée et les exclusions.")}</li>
              <li>{t("Les frais officiels éventuels sont indiqués dans le devis, en plus des honoraires.")}</li>
            </ul>
          </div>
          <p className="price-note">
            {t("Hypothèses tarifaires du cahier des charges, non offres contractuelles définitives. Volumes, fréquence, exclusions, durée et frais à valider dans le devis.")}</p>
        </div>
      </section>
    </SiteShell>
  );
}
