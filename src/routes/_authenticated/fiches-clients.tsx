import { ClientReport, clientReportOptions } from "@/components/client-report";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FolderOpen, ShieldAlert } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { annualMeeting } from "@/lib/legal-file";
import { firmLegalFilesOptions } from "@/lib/legal-file-queries";
import { contractDeadline } from "@/lib/contracts";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MissionExchange } from "@/components/mission-exchange";
import { fiscalDeadlines } from "@/lib/fiscalis";
import { firmFiscalOptions } from "@/lib/fiscalis-queries";
import { reviewFiscalFiling } from "@/lib/fiscalis.functions";
import { firmContractsOptions } from "@/lib/contracts-queries";
import {
  attendanceSummary,
  convocationDeadline,
  convocationStatus,
  decisionStatus,
  needsConvocation,
} from "@/lib/governance";
import { attendanceDraft, convocationDraft, minutesDraft } from "@/lib/governance-documents";
import { firmDecisionsOptions } from "@/lib/governance-queries";
import { openPrivateFile } from "@/lib/open-private-file";
import { toast } from "sonner";

// Internal page of the firm, in French only: the legal files clients keep for their companies.
export const Route = createFileRoute("/_authenticated/fiches-clients")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(firmLegalFilesOptions()),
      context.queryClient.ensureQueryData(firmContractsOptions()),
      context.queryClient.ensureQueryData(firmDecisionsOptions()),
      context.queryClient.ensureQueryData(firmFiscalOptions()),
      context.queryClient.ensureQueryData(clientReportOptions()),
    ]),
  head: () => ({
    ...pageHead(
      "Fiches juridiques des clients",
      "Dossiers juridiques permanents des entreprises clientes et prochaines assemblées annuelles.",
    ),
  }),
  errorComponent: ({ error }: { error: unknown }) => (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Les fiches juridiques n’ont pas pu être chargées</h3>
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
  component: FirmLegalFiles,
});

const day = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(d);

function FirmLegalFiles() {
  const { data } = useSuspenseQuery(firmLegalFilesOptions());
  const { data: contracts } = useSuspenseQuery(firmContractsOptions());
  const { data: decisions } = useSuspenseQuery(firmDecisionsOptions());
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
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main">
          <div className="eyebrow">CABINET · DOSSIERS JURIDIQUES</div>
          <h1 className="page-title">Fiches juridiques des clients</h1>
          <p className="page-intro">
            Informations saisies par les clients pour leurs entreprises. L’échéance d’assemblée est
            un repère (six mois après la clôture) à confirmer selon la forme sociale et les statuts.
          </p>
          <ClientReport />
          <h2 className="mt-10 text-lg font-medium">Fiches juridiques</h2>
          {data.files.length === 0 ? (
            <div className="empty-state mt-6">
              <FolderOpen size={35} />
              <h3>Aucune fiche juridique pour le moment</h3>
              <p>Les fiches apparaîtront ici dès qu’un client aura renseigné son entreprise.</p>
            </div>
          ) : (
            data.files.map((f) => {
              const meeting = annualMeeting(f.legal_form, f.fiscal_year_end_month, new Date());
              return (
                <article className="border-b border-border py-5" key={f.id}>
                  <h2 className="text-base font-medium">
                    {f.company} · {f.legal_form}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Capital :{" "}
                    {f.share_capital === null
                      ? "non renseigné"
                      : `${new Intl.NumberFormat("fr-FR").format(f.share_capital)} FCFA`}{" "}
                    · RCCM : {f.rccm || "non renseigné"} · Dirigeant : {f.manager || "non renseigné"}
                  </p>
                  <p className="mt-2 text-sm">
                    {meeting
                      ? `Clôture le ${day(meeting.closing)} · assemblée annuelle au plus tard le ${day(meeting.deadline)}`
                      : "Entreprise individuelle : pas d’assemblée annuelle."}
                  </p>
                </article>
              );
            })
          )}
          <FirmFiscal />
          <h2 className="mt-10 text-lg font-medium">Échéances de contrats des clients</h2>
          <p className="page-intro">
            Contrats à échéance ou avec contrat signé déposé par les clients. Les dates de préavis sont des repères
            calculés sur leurs saisies ; seul le contrat fait foi.
          </p>
          {contracts.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucun contrat à échéance pour le moment.</p>
          ) : (
            contracts.map((c) => {
              const d = contractDeadline(c.end_date, c.notice_days, new Date());
              return (
                <article className="border-b border-border py-4" key={c.id} data-testid="firm-contract">
                  <h3 className="text-sm font-medium">
                    {c.title} · {c.kind} · {d.status}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {c.company || "Entreprise non renseignée"} · Cocontractant :{" "}
                    {c.counterparty || "non renseigné"}
                    {d.end && d.noticeBy
                      ? ` · Fin le ${day(d.end)} · préavis au plus tard le ${day(d.noticeBy)}`
                      : ""}
                  </p>
                  {c.contract_documents.map((d) => (
                    <div key={d.id}>
                    <button
                      type="button"
                      className="mt-1 block text-xs text-primary underline"
                      onClick={() =>
                        openPrivateFile(`/api/contract-documents/${d.id}`, d.file_name).catch(() =>
                          toast.error("Le document n’a pas pu être ouvert."),
                        )
                      }
                    >
                      Contrat signé : {d.file_name}
                    </button>
                    {d.contract_signatures.map((s) => (
                      <p className="text-xs text-muted-foreground" key={s.signed_at} data-testid="firm-signature">
                        Signature électronique simple : {s.signer_name}
                        {s.signer_capacity ? ` (${s.signer_capacity})` : ""}, le {day(new Date(s.signed_at))} ·
                        empreinte <code className="break-all">{s.document_sha256}</code>
                      </p>
                    ))}
                    </div>
                  ))}
                </article>
              );
            })
          )}
          <h2 className="mt-10 text-lg font-medium">Décisions des clients</h2>
          <p className="page-intro">
            Réunions à venir et décisions passées, avec leurs résolutions et votes, d’après les saisies des clients. Lecture seule ; aucune adoption n’est déduite du décompte.
          </p>
          {decisions.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucune décision en attente pour le moment.</p>
          ) : (
            decisions.map((d) => {
              const status = decisionStatus(d.decision_date, d.minutes_done, new Date());
              const notice = convocationStatus(d, new Date());
              const sheet = [...d.governance_attendance].sort((a, b) => a.position - b.position);
              const tally = attendanceSummary(sheet);
              return (
                <article className="border-b border-border py-4" key={d.id} data-testid="firm-decision">
                  <h3 className="text-sm font-medium">
                    {d.title} · {d.kind} · {status}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {d.company || "Entreprise non renseignée"} · {day(new Date(`${d.decision_date}T00:00:00Z`))}
                    {d.meeting_time ? ` à ${d.meeting_time.replace(":", " h ")}` : ""}
                    {d.meeting_place ? ` · ${d.meeting_place}` : ""}
                  </p>
                  {notice ? (
                    <p className="mt-1 text-xs text-muted-foreground" data-testid="firm-convocation">
                      {notice} ·{" "}
                      {d.convocation_sent_on
                        ? `le ${day(new Date(`${d.convocation_sent_on}T00:00:00Z`))}`
                        : `repère indicatif : ${day(convocationDeadline(d.decision_date))}`}
                      {d.convener ? ` · convocation par ${d.convener}` : ""}
                    </p>
                  ) : null}
                  {/* The client's own entries, so the firm reviews what its drafts were built from. */}
                  {needsConvocation(d.kind) && status === "Réunion à venir" ? (
                    <details className="contract-template" data-testid="firm-draft-convocation">
                      <summary>Projet de convocation du client (à valider)</summary>
                      <pre className="draft-text">{convocationDraft(d)}</pre>
                    </details>
                  ) : null}
                  {sheet.length ? (
                    <details className="contract-template" data-testid="firm-attendance">
                      <summary>
                        Feuille de présence du client (à valider) : {tally.present} présents · {tally.represented}{" "}
                        représentés · {tally.absent} absents
                        {tally.percent === null
                          ? ""
                          : ` · parts présentes ou représentées : ${tally.heldShares} / ${tally.totalShares} (${tally.percent} %)`}
                      </summary>
                      <pre className="draft-text">{attendanceDraft(d, sheet)}</pre>
                    </details>
                  ) : null}
                  <details className="contract-template" data-testid="firm-draft-minutes">
                    <summary>Trame de procès-verbal du client (à valider)</summary>
                    <pre className="draft-text">{minutesDraft(d, [...d.governance_resolutions].sort((a, b) => a.position - b.position))}</pre>
                  </details>
                </article>
              );
            })
          )}
        </div>
      </section>
    </SiteShell>
  );
}

/** FISCALIS 360 for the firm: each client's tax obligations, what they say they declared, and their documents folder. */
function FirmFiscal() {
  const { data: obligations } = useSuspenseQuery(firmFiscalOptions());
  const qc = useQueryClient();
  const review = useServerFn(reviewFiscalFiling);
  const verification = useMutation({
    mutationFn: (id: string) => review({ data: { id } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["fiscal"] });
      toast.success("Déclaration marquée comme vérifiée.");
    },
    onError: () => toast.error("La déclaration n’a pas pu être vérifiée."),
  });
  const date = (d: string) => day(new Date(`${d}T00:00:00Z`));
  return (
    <>
      <h2 className="mt-10 text-lg font-medium">FISCALIS 360 — suivi fiscal des clients</h2>
      <p className="page-intro">
        Obligations saisies par les clients. Les échéances sont des repères calculés sur leurs saisies ; une
        déclaration n’est « vérifiée » qu’après votre contrôle des pièces déposées.
      </p>
      {obligations.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Aucune obligation fiscale enregistrée pour le moment.</p>
      ) : (
        obligations.map((o) => {
          const open = fiscalDeadlines(o, o.fiscal_filings.map((f) => f.due_date), new Date());
          return (
            <article className="border-b border-border py-4" key={o.id} data-testid="firm-fiscal">
              <h3 className="text-sm font-medium">
                {o.kind} · {o.periodicity} · {o.company || "Entreprise non renseignée"}
              </h3>
              {open.map((d) => (
                <p className="mt-1 text-xs text-muted-foreground" key={d.date}>
                  Échéance du {date(d.date)} : {d.status.toLowerCase()}, non déclarée
                </p>
              ))}
              {[...o.fiscal_filings]
                .sort((a, b) => b.due_date.localeCompare(a.due_date))
                .slice(0, 6)
                .map((f) => (
                  <p className="mt-1 text-xs text-muted-foreground" key={f.id}>
                    Échéance du {date(f.due_date)} : déclarée le {date(f.declared_on)} selon le client ·{" "}
                    {f.reviewed_at ? (
                      <strong>vérifiée par le cabinet</strong>
                    ) : (
                      <button
                        type="button"
                        className="text-primary underline"
                        disabled={verification.isPending}
                        onClick={() => {
                          if (window.confirm("Marquer cette déclaration comme vérifiée ? Cette mention est définitive.")) {
                            verification.mutate(f.id);
                          }
                        }}
                      >
                        Marquer comme vérifiée
                      </button>
                    )}
                  </p>
                ))}
              {o.folderId ? <MissionExchange missionId={o.folderId} side="cabinet" /> : null}
            </article>
          );
        })
      )}
    </>
  );
}
