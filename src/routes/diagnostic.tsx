import { useLang, useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { formatPrice, pageHead } from "@/lib/catalog";
import { diagnosticQuestions, recommend } from "@/lib/diagnostic";
export const Route = createFileRoute("/diagnostic")({
  head: ({ match }) =>
    pageHead(
      "Audit et diagnostic",
      "Identifiez le domaine d’accompagnement à examiner avec LEGALIS AFRICA pour votre entreprise.", match.context.lang),
  component: Diagnostic,
});
function Diagnostic() {
  const t = useT();
  const lang = useLang();
  const [answers, setAnswers] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const result = recommend(answers);
  return (
    <SiteShell>
      <PageBanner
        title={t("Faisons le point sur votre entreprise")}
        description={t("Cochez les situations qui vous concernent : vous obtenez les prestations adaptées et une première estimation.")}
      />
      <section className="section">
        <div className="container-main content-columns">
          <div>
            {done ? (
              <div data-testid="diagnostic-result">
                <h2 className="page-title">{t("Les prestations adaptées à votre situation")}</h2>
                <ul className="diagnostic-result">
                  {result.recommended.map((s) => (
                    <li key={s.slug}>
                      <div>
                        <strong>{t(s.title)}</strong>
                        <small>{formatPrice(s.price, lang)}</small>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/contact" search={{ service: s.slug }}>
                          {t("Demander cette prestation")}</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
                <p className="diagnostic-total">
                  {t("Première estimation")} :{" "}
                  <strong data-testid="diagnostic-total">
                    {result.from > 0 ? formatPrice(result.from, lang) : t("Sur devis")}
                  </strong>
                  {result.from > 0 && result.onQuote > 0
                    ? ` · ${t("hors prestations sur devis")}`
                    : ""}
                </p>
                {result.suggestOffer ? (
                  <p className="page-intro mb-6">
                    {t("Plusieurs domaines sont concernés : une offre d’accompagnement mensuelle peut les réunir.")}{" "}
                    <Link to="/offres">{t("Voir les offres")}</Link>
                  </p>
                ) : null}
                <p className="price-note">
                  {t("Cette estimation n’est pas un devis : le cabinet confirme le périmètre et les honoraires après examen de votre situation par un professionnel.")}</p>
                <Button variant="link" onClick={() => setDone(false)}>
                  {t("Modifier mes réponses")}</Button>
              </div>
            ) : (
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  setDone(true);
                }}
              >
                <fieldset>
                  <legend className="font-semibold mb-5">
                    {t("Quelles situations vous concernent aujourd’hui ?")}</legend>
                  {diagnosticQuestions.map((q) => (
                    <label
                      key={q.id}
                      className="flex gap-3 items-center py-4 border-b border-border"
                    >
                      <input
                        type="checkbox"
                        checked={answers.includes(q.id)}
                        onChange={(e) =>
                          setAnswers(
                            e.target.checked
                              ? [...answers, q.id]
                              : answers.filter((a) => a !== q.id),
                          )
                        }
                      />
                      {t(q.text)}
                    </label>
                  ))}
                </fieldset>
                <Button type="submit" size="lg" disabled={answers.length === 0}>
                  {t("Voir mes prestations et mon estimation")}</Button>
              </form>
            )}
          </div>
          <aside className="prose">
            <h2>{t("Une vision claire avant d’agir")}</h2>
            <p>
              {t("Le diagnostic consiste à examiner des informations et pièces pertinentes, dans un périmètre convenu avec le cabinet.")}</p>
            <p>
              {t("Aucun score officiel ni résultat de conformité n’est attribué sur la seule base de ce questionnaire.")}</p>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
