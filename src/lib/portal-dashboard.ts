/** Figures and next actions of the client dashboard, computed only from the client's real requests and monthly controls. */
export type DashMission = {
  id: string;
  title: string;
  company: string;
  status: string;
  service_slug: string;
  preferred_slot: string | null;
  documents: number;
};
export type DashControl = {
  id: string;
  company: string;
  status: string;
  items: { id: string; label: string; status: string; note: string }[];
};
export type DashAction = { key: string; kind: string; detail: string; note: string };

export const FINISHED = ["livré", "clôturé", "annulé", "rejeté"];
export const MONTHLY_CONTROL_SLUG = "controle-mensuel";

export function portalDashboard(missions: DashMission[], controls: DashControl[], now: Date) {
  const actions: DashAction[] = [];
  for (const c of controls) {
    if (c.status !== "ouvert") continue;
    for (const i of c.items) {
      if (i.status === "attendu" || i.status === "manquant") {
        actions.push({ key: i.id, kind: "Pièce à déposer", detail: i.label, note: i.note });
      } else if (i.status === "anomalie") {
        actions.push({ key: i.id, kind: "Anomalie à corriger", detail: i.label, note: i.note });
      }
    }
  }
  for (const m of missions) {
    if (m.status === "devis émis") {
      actions.push({ key: m.id, kind: "Devis à examiner", detail: m.title, note: "" });
    } else if (m.status === "pièces attendues" && m.service_slug !== MONTHLY_CONTROL_SLUG) {
      actions.push({ key: m.id, kind: "Pièces à transmettre", detail: m.title, note: "" });
    }
  }
  return {
    active: missions.filter((m) => !FINISHED.includes(m.status)).length,
    documents: missions.reduce((sum, m) => sum + m.documents, 0),
    meetings: missions.filter(
      (m) =>
        m.preferred_slot !== null &&
        !FINISHED.includes(m.status) &&
        new Date(m.preferred_slot).getTime() > now.getTime(),
    ).length,
    actions,
  };
}
