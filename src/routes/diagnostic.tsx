import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/diagnostic")({
  head: () =>
    pageHead(
      "Audit et diagnostic",
      "Identifiez le domaine d’accompagnement à examiner avec LEGALIS AFRICA pour votre entreprise.",
    ),
  component: Diagnostic,
});
function Diagnostic() {
  const [need, setNeed] = useState("diagnostic-conformite");
  const [done, setDone] = useState(false);
  return (
    <SiteShell>
      <PageBanner
        title="Faisons le point sur votre entreprise"
        description="Identifiez votre priorité pour préparer un diagnostic avec un professionnel."
      />
      <section className="section">
        <div className="container-main content-columns">
          <div>
            {done ? (
              <>
                <h2 className="page-title">Votre besoin est identifié.</h2>
                <p className="page-intro mb-6">
                  Un professionnel doit examiner votre situation avant toute conclusion. Cette
                  orientation ne constitue ni un audit, ni une certification de conformité.
                </p>
                <Button asChild>
                  <Link to="/contact" search={{ service: need }}>
                    Demander un diagnostic
                  </Link>
                </Button>
                <Button variant="link" onClick={() => setDone(false)}>
                  Modifier ma priorité
                </Button>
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
                    Quelle est votre priorité aujourd’hui ?
                  </legend>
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
                      {n.t}
                    </label>
                  ))}
                </fieldset>
                <Button type="submit" size="lg">
                  Continuer
                </Button>
              </form>
            )}
          </div>
          <aside className="prose">
            <h2>Une vision claire avant d’agir</h2>
            <p>
              Le diagnostic consiste à examiner des informations et pièces pertinentes, dans un
              périmètre convenu avec le cabinet.
            </p>
            <p>
              Aucun score officiel ni résultat de conformité n’est attribué sur la seule base de ce
              questionnaire.
            </p>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
