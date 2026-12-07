import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Handshake, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead, services } from "@/lib/catalog";
import { REFERRAL_STATUSES } from "@/lib/partners";
import { firmPartnersOptions } from "@/lib/partners-queries";
import { decideApplication, setReferralStatus } from "@/lib/partners.functions";

// Internal page of the firm, in French only: access requests of partners and their recommendations.
export const Route = createFileRoute("/_authenticated/partenaires-cabinet")({
  loader: ({ context }) => context.queryClient.ensureQueryData(firmPartnersOptions()),
  head: () => ({
    ...pageHead("Partenaires du cabinet", "Demandes d’accès des partenaires et recommandations reçues."),
  }),
  errorComponent: ({ error }: { error: unknown }) => (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Les partenaires n’ont pas pu être chargés</h3>
          <p>{error instanceof Error ? error.message : "Veuillez réessayer."}</p>
        </div>
      </section>
    </SiteShell>
  ),
  notFoundComponent: () => (
    <SiteShell>
      <section className="section">
        <div className="container-main">Page introuvable.</div>
      </section>
    </SiteShell>
  ),
  component: FirmPartners,
});

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(iso));

function FirmPartners() {
  const { data } = useSuspenseQuery(firmPartnersOptions());
  const qc = useQueryClient();
  const decide = useServerFn(decideApplication);
  const follow = useServerFn(setReferralStatus);
  const done = async (message: string) => {
    await qc.invalidateQueries({ queryKey: ["partners"] });
    toast.success(message);
  };
  const failed = (e: unknown) => toast.error(e instanceof Error ? e.message : "Veuillez réessayer.");
  const decision = useMutation({
    mutationFn: (v: { id: string; status: "acceptée" | "refusée" }) => decide({ data: v }),
    onSuccess: async (result) => {
      await qc.invalidateQueries({ queryKey: ["partners"] });
      if (result.notification === "sent") toast.success("Décision enregistrée. E-mail envoyé au partenaire.");
      else if (result.notification === "suppressed") toast.warning("Décision enregistrée. E-mail non envoyé : cette adresse ne reçoit plus les e-mails du cabinet.");
      else if (result.notification === "failed") toast.warning("Décision enregistrée, mais l’e-mail n’a pas pu être envoyé. Contactez le partenaire séparément.");
      else toast.success("Décision enregistrée.");
    },
    onError: failed,
  });
  const followUp = useMutation({
    mutationFn: (v: { id: string; status: (typeof REFERRAL_STATUSES)[number] }) => follow({ data: v }),
    onSuccess: () => done("Suivi enregistré."),
    onError: failed,
  });
  if (!data.allowed) {
    return (
      <SiteShell>
        <section className="section">
          <div className="container-main empty-state">
            <ShieldAlert size={35} />
            <h1 className="text-xl font-medium">Accès réservé</h1>
            <p>Cette page est réservée au cabinet.</p>
            <Button variant="outline" asChild>
              <Link to="/espace-client">Retour à mon espace</Link>
            </Button>
          </div>
        </section>
      </SiteShell>
    );
  }
  const partnerName = new Map(data.applications.map((a) => [a.user_id, a.organisation]));
  const serviceTitle = (slug: string) => services.find((s) => s.slug === slug)?.title ?? "À déterminer";
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main max-w-3xl">
          <div className="eyebrow">CABINET · PARTENAIRES</div>
          <h1 className="page-title">Partenaires du cabinet</h1>
          <p className="page-intro">
            Demandes d’accès à étudier et recommandations transmises par les partenaires acceptés. Un
            partenaire ne voit que ses propres recommandations et leur état.
          </p>
          <h2 className="mt-10 text-lg font-medium">Demandes d’accès</h2>
          {data.applications.length === 0 ? (
            <div className="empty-state">
              <Handshake size={35} />
              <h3>Aucune demande de partenariat</h3>
            </div>
          ) : (
            data.applications.map((a) => (
              <article key={a.id} className="legal-file" data-testid={`application-${a.organisation}`}>
                <header>
                  <h2>{a.organisation}</h2>
                  <span className="status-tag">{a.status}</span>
                </header>
                <dl>
                  <div>
                    <dt>Activité</dt>
                    <dd>{a.activity}</dd>
                  </div>
                  <div>
                    <dt>Interlocuteur</dt>
                    <dd>{a.contact_name}</dd>
                  </div>
                  <div>
                    <dt>Coordonnées</dt>
                    <dd>{[a.email, a.phone, a.country].filter(Boolean).join(" · ") || "Non renseignées"}</dd>
                  </div>
                </dl>
                {a.message ? <p>{a.message}</p> : null}
                <p className="price-note">
                  Demande du {day(a.created_at)}
                  {a.decided_at ? ` · décision du ${day(a.decided_at)}` : ""}
                </p>
                <div className="flex flex-wrap gap-3">
                  {a.status !== "acceptée" ? (
                    <Button
                      disabled={decision.isPending}
                      onClick={() => {
                        if (window.confirm(`Accepter ${a.organisation} comme partenaire ?`))
                          decision.mutate({ id: a.id, status: "acceptée" });
                      }}
                    >
                      Accepter
                    </Button>
                  ) : null}
                  {a.status !== "refusée" ? (
                    <Button
                      variant="outline"
                      disabled={decision.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            a.status === "acceptée"
                              ? `Retirer l’accès partenaire de ${a.organisation} ?`
                              : `Refuser la demande de ${a.organisation} ?`,
                          )
                        )
                          decision.mutate({ id: a.id, status: "refusée" });
                      }}
                    >
                      {a.status === "acceptée" ? "Retirer l’accès" : "Refuser"}
                    </Button>
                  ) : null}
                </div>
              </article>
            ))
          )}
          <h2 className="mt-10 text-lg font-medium">Recommandations reçues</h2>
          {data.referrals.length === 0 ? (
            <div className="empty-state">
              <h3>Aucune recommandation</h3>
            </div>
          ) : (
            data.referrals.map((r) => (
              <article key={r.id} className="legal-file" data-testid={`firm-referral-${r.company}`}>
                <header>
                  <h2>{r.company}</h2>
                  <span className="status-tag">{r.status}</span>
                </header>
                <dl>
                  <div>
                    <dt>Partenaire</dt>
                    <dd>{partnerName.get(r.partner_id) ?? "Partenaire inconnu"}</dd>
                  </div>
                  <div>
                    <dt>Personne à contacter</dt>
                    <dd>{[r.contact_name, r.contact_phone, r.contact_email].filter(Boolean).join(" · ")}</dd>
                  </div>
                  <div>
                    <dt>Prestation pressentie</dt>
                    <dd>{serviceTitle(r.service_slug)}</dd>
                  </div>
                </dl>
                <p>{r.need}</p>
                <p className="price-note">
                  Reçue le {day(r.created_at)} · accord de la personne confirmé par le partenaire
                </p>
                <label className="field-label">
                  État du suivi
                  <select
                    value={r.status}
                    disabled={followUp.isPending}
                    onChange={(e) =>
                      followUp.mutate({ id: r.id, status: e.target.value as (typeof REFERRAL_STATUSES)[number] })
                    }
                  >
                    {REFERRAL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </article>
            ))
          )}
          <Button variant="link" asChild>
            <Link to="/espace-client">Retour à mon espace</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
