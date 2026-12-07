import { useSuspenseQuery } from "@tanstack/react-query";
import { domainReport, monthlyActivity, unpaidOverview } from "@/lib/firm-report";
import { formatFcfa } from "@/lib/payments";
import { firmPaymentsOptions } from "@/lib/payments-queries";
import { waitingLabel } from "@/lib/triage-delays";

type Mission = { id: string; reference: string | null; company: string | null; service_slug: string | null; status: string; created_at: string };

/** Firm-only steering block of the triage page: the month's activity and the payment requests still unpaid. */
export function FirmOverview({ missions }: { missions: Mission[] }) {
  const { data } = useSuspenseQuery(firmPaymentsOptions());
  const now = new Date();
  const report = monthlyActivity(missions, data.requests, now);
  const unpaid = unpaidOverview(data.requests, now);
  const domains = domainReport(missions, now);
  const byId = new Map(missions.map((m) => [m.id, m]));
  return (
    <div className="firm-overview" data-testid="firm-overview">
      <h2 className="text-lg font-medium">Rapport du mois · {report.month}</h2>
      <p className="text-sm text-muted-foreground">
        Chiffres calculés à partir des demandes et des paiements enregistrés. Un paiement n’est compté « encaissé »
        qu’après confirmation du prestataire.
      </p>
      <div className="portal-stats">
        <div className="portal-stat" data-testid="report-received">
          <strong>{report.received}</strong>
          <span>Demandes reçues ce mois</span>
        </div>
        <div className="portal-stat" data-testid="report-asked">
          <strong>{formatFcfa(report.askedTotal)}</strong>
          <span>Paiements demandés ce mois ({report.askedCount})</span>
        </div>
        <div className="portal-stat" data-testid="report-paid">
          <strong>{formatFcfa(report.paidTotal)}</strong>
          <span>Encaissés ce mois ({report.paidCount})</span>
        </div>
        <div className="portal-stat" data-testid="report-unpaid">
          <strong>{formatFcfa(unpaid.total)}</strong>
          <span>Reste à encaisser ({unpaid.count})</span>
        </div>
      </div>
      {Object.keys(report.byStatus).length > 0 ? (
        <p className="text-sm">
          Demandes du mois par état :{" "}
          {Object.entries(report.byStatus)
            .map(([status, count]) => `${status} (${count})`)
            .join(", ")}
        </p>
      ) : null}
      <h3 className="mt-6 text-base font-medium">Activité par domaine</h3>
      {domains.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="domains-empty">
          Aucune demande ce mois ni en attente.
        </p>
      ) : (
        <ul className="firm-unpaid" data-testid="domain-list">
          {domains.map((line) => (
            <li key={line.domain}>
              <strong className="min-w-0">{line.domain}</strong>
              <span className="shrink-0 text-sm">
                {line.received} ce mois · {line.waiting} à qualifier
              </span>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-6 text-base font-medium">Paiements en attente</h3>
      {unpaid.count === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="unpaid-empty">
          Aucun paiement en attente.
        </p>
      ) : (
        <ul className="firm-unpaid" data-testid="unpaid-list">
          {unpaid.items.map((item) => {
            const mission = byId.get(item.missionId);
            return (
              <li key={item.id}>
                <span className="min-w-0">
                  <strong>{item.label}</strong>
                  <span className="block text-sm text-muted-foreground">
                    {[mission?.reference, mission?.company].filter(Boolean).join(" · ") || "Dossier"} ·{" "}
                    {item.days === 0 ? "demandé aujourd’hui" : waitingLabel(item.days)}
                  </span>
                </span>
                <span className="shrink-0 font-medium">{formatFcfa(item.amount)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
