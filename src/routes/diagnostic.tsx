import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/diagnostic")({
  head: ({ match }) =>
    pageHead(
      "Audit et diagnostic",
      "Identifiez le domaine d’accompagnement à examiner avec LEGALIS AFRICA pour votre entreprise.", match.context.lang),
  component: Diagnostic,
});
function Diagnostic() {
  const t = useT();
  const [need, setNeed] = useState("diagnostic-conformite");
  const [done, setDone] = useState(false);
  return (
    <SiteShell>
      <PageBanner
        title={t("Faisons le point sur votre entreprise")}
        description={t("Identifiez votre priorité pour préparer un diagnostic avec un professionnel.")}
      />
      <section className="section">
        <div className="container-main content-columns">
          <div>
            {done ? (
              <>
                <h2 className="page-title">{t("Votre besoin est identifié.")}</h2>
                <p className="page-intro mb-6">
                  {t("Un professionnel doit examiner votre situation avant toute conclusion. Cette orientation ne constitue ni un audit, ni une certification de conformité.")}</p>
                <Button asChild>
                  <Link to="/contact" search={{ service: need }}>
                    {t("Demander un diagnostic")}</Link>
                </Button>
                <Button variant="link" onClick={() => setDone(false)}>
                  {t("Modifier ma priorité")}</Button>
              </>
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
                    {t("Quelle est votre priorité aujourd’hui ?")}</legend>
                  {[
                    { id: "consultation-juridique", t: "Sécuriser une décision juridique" },
                    { id: "diagnostic-fiscal", t: "Vérifier mes obligations fiscales" },
                    { id: "externalisation-comptable", t: "Organiser le suivi comptable" },
                    { id: "conseil-social-rh", t: "Clarifier une question sociale ou RH" },
                    { id: "diagnostic-conformite", t: "Faire un bilan global de conformité" },
                  ].map((n) => (
                    <label
                      key={n.id}
                      className="flex gap-3 items-center py-4 border-b border-border"
                    >
                      <input
                        type="radio"
                        name="need"
                        value={n.id}
                        checked={need === n.id}
                        onChange={() => setNeed(n.id)}
                      />
                      {t(n.t)}
                    </label>
                  ))}
                </fieldset>
                <Button type="submit" size="lg">
                  {t("Continuer")}</Button>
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
