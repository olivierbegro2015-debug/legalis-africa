import { contractActions } from "@/lib/contracts";
import { fiscalActions, type FiscalRule } from "@/lib/fiscalis";
import { missionDomain } from "@/lib/firm-report";
import { FINISHED } from "@/lib/portal-dashboard";

/** Integrated report per client for the firm (legal, tax, accounting, HR). Pure, from real rows only; indicative dates stay indicative. */
type Mission = { user_id: string; company: string | null; service_slug: string | null; status: string };
type Contract = { id: string; user_id: string; company: string; title: string; end_date: string | null; notice_days: number; auto_renewal: boolean };
type Obligation = FiscalRule & { id: string; user_id: string; company: string; kind: string; fiscal_filings: { due_date: string; reviewed_at: string | null }[] };
type Control = { user_id: string; company: string; status: string; monthly_control_items: { status: string }[] };
type Payment = { user_id: string; amount: number; status: string };

const LEGAL = ["Juridique", "Corporate", "Conformité"];

export type ClientReportLine = {
  client: string;
  company: string;
  legalRequests: number;
  contractAlerts: number;
  fiscalAlerts: number;
  filingsToVerify: number;
  accountingRequests: number;
  piecesAwaited: number;
  anomalies: number;
  hrRequests: number;
  unpaid: number;
};

export function integratedReport(
  input: { missions: Mission[]; contracts: Contract[]; obligations: Obligation[]; controls: Control[]; payments: Payment[] },
  today: Date,
  finished: readonly string[] = FINISHED,
): ClientReportLine[] {
  const lines = new Map<string, ClientReportLine>();
  const line = (client: string, company: string | null) => {
    let l = lines.get(client);
    if (!l) {
      l = { client, company: "", legalRequests: 0, contractAlerts: 0, fiscalAlerts: 0, filingsToVerify: 0, accountingRequests: 0, piecesAwaited: 0, anomalies: 0, hrRequests: 0, unpaid: 0 };
      lines.set(client, l);
    }
    if (!l.company && company) l.company = company;
    return l;
  };
  for (const m of input.missions) {
    const l = line(m.user_id, m.company);
    if (finished.includes(m.status)) continue;
    const domain = missionDomain(m.service_slug);
    if (LEGAL.includes(domain)) l.legalRequests += 1;
    else if (domain === "Comptabilité") l.accountingRequests += 1;
    else if (domain === "Social & RH") l.hrRequests += 1;
  }
  for (const c of input.contracts) line(c.user_id, c.company).contractAlerts += contractActions([c], today).length;
  for (const o of input.obligations) {
    const l = line(o.user_id, o.company);
    l.fiscalAlerts += fiscalActions([o], today).length;
    l.filingsToVerify += o.fiscal_filings.filter((f) => !f.reviewed_at).length;
  }
  for (const c of input.controls) {
    if (c.status !== "ouvert") continue;
    const l = line(c.user_id, c.company);
    for (const i of c.monthly_control_items) {
      if (i.status === "attendu" || i.status === "manquant") l.piecesAwaited += 1;
      else if (i.status === "anomalie") l.anomalies += 1;
    }
  }
  for (const p of input.payments) if (p.status === "demandé") line(p.user_id, null).unpaid += p.amount;
  return [...lines.values()].sort((a, b) => (a.company || "~").localeCompare(b.company || "~", "fr"));
}
