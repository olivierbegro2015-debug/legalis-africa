import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { integratedReport } from "@/lib/client-report";
import { listClientReport } from "@/lib/client-report.functions";
import { formatFcfa } from "@/lib/payments";
import { FINISHED } from "@/lib/portal-dashboard";

export const clientReportOptions = () =>
  queryOptions({ queryKey: ["client-report"], queryFn: () => listClientReport(), staleTime: 15000 });

const part = (count: number, one: string, many: string) => (count ? `${count} ${count === 1 ? one : many}` : null);
const join = (parts: (string | null)[]) => parts.filter(Boolean).join(", ") || "rien à signaler";

/** Firm-only: one line per client across legal, tax, accounting and HR, from the rows already recorded. */
export function ClientReport() {
  const { data } = useSuspenseQuery(clientReportOptions());
  const lines = integratedReport(data, new Date(), FINISHED);
  return (
    <div className="mt-8" data-testid="client-report">
      <h2 className="text-lg font-medium">Rapport intégré par client</h2>
      <p className="text-sm text-muted-foreground">
        Situation de chaque client, calculée à l’instant à partir de ses demandes, contrats, obligations fiscales,
        contrôles mensuels et paiements. Les échéances restent des repères indicatifs.
      </p>
      {lines.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground" data-testid="client-report-empty">
          Aucun client enregistré pour le moment.
        </p>
      ) : (
        lines.map((l) => (
          <article key={l.client} className="border-b border-border py-4" data-testid="client-report-line">
            <h3 className="text-base font-medium">{l.company || "Entreprise non précisée"}</h3>
            <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <div><dt className="inline font-medium">Juridique : </dt><dd className="inline">{join([part(l.legalRequests, "demande en cours", "demandes en cours"), part(l.contractAlerts, "alerte de contrat", "alertes de contrat")])}</dd></div>
              <div><dt className="inline font-medium">Fiscal : </dt><dd className="inline">{join([part(l.fiscalAlerts, "échéance à traiter", "échéances à traiter"), part(l.filingsToVerify, "déclaration à vérifier", "déclarations à vérifier")])}</dd></div>
              <div><dt className="inline font-medium">Comptable : </dt><dd className="inline">{join([part(l.accountingRequests, "demande en cours", "demandes en cours"), part(l.piecesAwaited, "pièce attendue", "pièces attendues"), part(l.anomalies, "anomalie", "anomalies")])}</dd></div>
              <div><dt className="inline font-medium">RH : </dt><dd className="inline">{join([part(l.hrRequests, "demande en cours", "demandes en cours")])}</dd></div>
              {l.unpaid ? <div><dt className="inline font-medium">Reste à encaisser : </dt><dd className="inline">{formatFcfa(l.unpaid)}</dd></div> : null}
            </dl>
          </article>
        ))
      )}
    </div>
  );
}
