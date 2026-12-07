import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CompanySwitcher, useActiveCompany } from "@/components/company-switcher";
import { forCompany } from "@/lib/companies";
import { companiesOptions } from "@/lib/companies-queries";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { downloadText } from "@/lib/download-text";
import {
  CONVOCATION_DAYS,
  convocationDeadline,
  convocationStatus,
  DECISION_KINDS,
  decisionStatus,
  attendanceSummary,
  needsConvocation,
  PRESENCES,
  reusableAttendance,
} from "@/lib/governance";
import { ConvocationEmail } from "@/components/convocation-email";
import { attendanceDraft, convocationDraft, minutesDraft, MINUTES_TEMPLATES } from "@/lib/governance-documents";
import { decisionsOptions } from "@/lib/governance-queries";
import { deleteDecision, saveAttendance, saveDecision } from "@/lib/governance.functions";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";
import { ResolutionSheet } from "@/components/resolution-sheet";

export const Route = createFileRoute("/_authenticated/gouvernance")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(decisionsOptions()),
      context.queryClient.ensureQueryData(companiesOptions()),
    ]),
  head: ({ match }) =>
    pageHead(
      "Registre des décisions",
      "Les assemblées et décisions de vos entreprises dans votre espace LEGALIS CLIENT 360.",
      match.context.lang,
    ),
  errorComponent: GovernanceError,
  notFoundComponent: GovernanceError,
  component: Governance,
});

type Decision = Awaited<ReturnType<typeof import("@/lib/governance.functions").listDecisions>>[number];

function GovernanceError() {
  const t = useT();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>{t("Impossible de charger vos décisions.")}</h3>
          <Button variant="outline" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function Governance() {
  const t = useT();
  const { data: allDecisions } = useSuspenseQuery(decisionsOptions());
  const { active } = useActiveCompany();
  const decisions = forCompany(allDecisions, active);
  const [adding, setAdding] = useState(decisions.length === 0);
  const [presetKind, setPresetKind] = useState<string>(DECISION_KINDS[0]);
  const startFromTemplate = (kind: string) => {
    setPresetKind(kind);
    setAdding(true);
    requestAnimationFrame(() => document.getElementById("nouvelle-decision")?.scrollIntoView({ behavior: "smooth" }));
  };
  return (
    <SiteShell>
      <PageBanner
        title={t("Registre des décisions")}
        description={t("Vos assemblées et décisions, avec le suivi des procès-verbaux et la demande de rédaction au cabinet.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          <CompanySwitcher />
          {decisions.map((d) => (
            <DecisionCard key={d.id} decision={d} reusable={reusableAttendance(allDecisions, d)} />
          ))}
          {adding ? (
            <div className="legal-file" id="nouvelle-decision">
              <h2>{t("Ajouter une décision")}</h2>
              <DecisionForm key={`${presetKind}-${active}`} decision={null} kind={presetKind} onSaved={() => setAdding(false)} />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t("Ajouter une décision")}
            </Button>
          )}
          <h2 className="mt-10 text-lg font-medium">{t("Modèles de procès-verbaux")}</h2>
          {MINUTES_TEMPLATES.map((m) => (
            <details className="contract-template" key={m.kind} data-testid={`minutes-template-${m.kind}`}>
              <summary>{t(m.kind)}</summary>
              <h3>{t("Rubriques à prévoir")}</h3>
              <ul>
                {m.sections.map((section) => (
                  <li key={section}>{t(section)}</li>
                ))}
              </ul>
              <div className="contract-template-actions">
                <Button variant="outline" onClick={() => startFromTemplate(m.kind)}>
                  {t("Utiliser ce modèle")}
                </Button>
                <Button variant="link" asChild>
                  <Link to="/contact" search={{ service: "gouvernance-ohada", objet: `Procès-verbal — ${m.kind}` }}>
                    {t("Demander la rédaction au cabinet")}
                  </Link>
                </Button>
              </div>
            </details>
          ))}
          <p className="price-note mt-8">
            {t("Les projets de convocation et les trames de procès-verbaux sont préremplis à partir de vos saisies, en français. Ils sont indicatifs : le cabinet les rédige et les valide selon la forme et les statuts de votre société avant tout envoi ou signature.")}
          </p>
          <p className="price-note">
            {t("Le repère d’envoi de la convocation ({n} jours avant la réunion) est indicatif ; la forme ou les statuts de la société peuvent prévoir un autre délai.").replace("{n}", String(CONVOCATION_DAYS))}
          </p>
          <p className="price-note">
            {t("Ce registre est un outil de suivi tenu à partir de vos saisies. Il ne remplace pas les registres légaux ni les procès-verbaux signés, que le cabinet établit et valide.")}
          </p>
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function DecisionCard({ decision: d, reusable }: { decision: Decision; reusable: Decision["governance_attendance"] }) {
  const t = useT();
  const lang = useLang();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const remove = useServerFn(deleteDecision);
  const save = useServerFn(saveDecision);
  const done = () => qc.invalidateQueries({ queryKey: ["decisions"] });
  const removal = useMutation({
    mutationFn: () => remove({ data: { id: d.id } }),
    onSuccess: async () => {
      await done();
      toast.success(t("Décision supprimée."));
    },
    onError: () => toast.error(t("La décision n’a pas pu être supprimée.")),
  });
  const minutes = useMutation({
    mutationFn: () =>
      save({ data: { ...d, kind: d.kind as (typeof DECISION_KINDS)[number], minutes_done: true } }),
    onSuccess: async () => {
      await done();
      toast.success(t("Décision enregistrée."));
    },
    onError: () => toast.error(t("La décision n’a pas pu être enregistrée.")),
  });
  const sent = useMutation({
    mutationFn: () =>
      save({
        data: {
          ...d,
          kind: d.kind as (typeof DECISION_KINDS)[number],
          convocation_sent_on: new Date().toISOString().slice(0, 10),
        },
      }),
    onSuccess: async () => {
      await done();
      toast.success(t("Décision enregistrée."));
    },
    onError: () => toast.error(t("La décision n’a pas pu être enregistrée.")),
  });
  const status = decisionStatus(d.decision_date, d.minutes_done, new Date());
  const notice = convocationStatus(d, new Date());
  const format = (date: Date) =>
    new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(date);
  const day = format(new Date(`${d.decision_date}T00:00:00Z`));
  return (
    <article className="legal-file" data-testid={`decision-${d.title}`}>
      <header>
        <h2>{d.title}</h2>
        <span className="status-tag" data-testid="decision-status">
          {t(status)}
        </span>
      </header>
      {editing ? (
        <DecisionForm decision={d} onSaved={() => setEditing(false)} />
      ) : (
        <>
          <dl>
            <div>
              <dt>{t("Type de décision")}</dt>
              <dd>{t(d.kind)}</dd>
            </div>
            <div>
              <dt>{t("Date de la réunion ou de la décision")}</dt>
              <dd>{day}</dd>
            </div>
            <div>
              <dt>{t("Entreprise")}</dt>
              <dd>{d.company || t("Non renseigné")}</dd>
            </div>
            {notice ? (
              <div>
                <dt>{t("Convocation")}</dt>
                <dd data-testid="convocation-status">
                  {t(notice)} ·{" "}
                  {d.convocation_sent_on
                    ? format(new Date(`${d.convocation_sent_on}T00:00:00Z`))
                    : `${t("repère indicatif")} : ${format(convocationDeadline(d.decision_date))}`}
                </dd>
              </div>
            ) : null}
          </dl>
          {notice && notice !== "Convocation envoyée" ? (
            <Button variant="link" disabled={sent.isPending} onClick={() => sent.mutate()}>
              {t("La convocation est envoyée")}
            </Button>
          ) : null}
          {status === "Procès-verbal à établir" ? (
            <Button variant="link" disabled={minutes.isPending} onClick={() => minutes.mutate()}>
              {t("Le procès-verbal est établi")}
            </Button>
          ) : null}
          <Button variant="link" onClick={() => setEditing(true)}>
            {t("Modifier la décision")}
          </Button>
          <Button
            variant="link"
            disabled={removal.isPending}
            onClick={() => {
              if (window.confirm(t("Supprimer cette décision du registre ?"))) removal.mutate();
            }}
          >
            {t("Supprimer")}
          </Button>
        </>
      )}
      {!editing && needsConvocation(d.kind) && status === "Réunion à venir" ? (
        <DraftDocument title="Projet de convocation" text={convocationDraft(d)} file="projet-convocation.txt" />
      ) : null}
      {!editing && needsConvocation(d.kind) && status === "Réunion à venir" ? <ConvocationEmail decisionId={d.id} /> : null}
      {!editing && needsConvocation(d.kind) ? <AttendanceSheet decision={d} reusable={reusable} /> : null}
      {!editing ? <ResolutionSheet key={JSON.stringify(d.governance_resolutions)} decisionId={d.id} agenda={d.agenda} title={d.title} saved={[...d.governance_resolutions].sort((a, b) => a.position - b.position)} /> : null}
      {!editing ? (
        <DraftDocument title="Trame de procès-verbal" text={minutesDraft(d, [...d.governance_resolutions].sort((a, b) => a.position - b.position))} file="trame-proces-verbal.txt" />
      ) : null}
      {status !== "Procès-verbal établi" ? (
        <div className="legal-operations mt-3">
          <Link
            to="/contact"
            search={{
              service: "gouvernance-ohada",
              objet: `${d.kind} — ${d.title}`.slice(0, 180),
              ...(d.company ? { entreprise: d.company } : {}),
            }}
          >
            {t(status === "Réunion à venir" ? "Demander la préparation au cabinet" : "Demander le procès-verbal au cabinet")}{" "}
            <ArrowRight />
          </Link>
        </div>
      ) : null}
    </article>
  );
}

type Row = { name: string; capacity: string; shares: string; presence: (typeof PRESENCES)[number]; proxy: string };
const toRows = (entries: Decision["governance_attendance"], keepPresence: boolean): Row[] =>
  [...entries]
    .sort((a, b) => a.position - b.position)
    .map((e) => ({
      name: e.name,
      capacity: e.capacity,
      shares: e.shares === null ? "" : String(e.shares),
      presence: keepPresence ? ((PRESENCES.find((p) => p === e.presence) ?? "Présent") as Row["presence"]) : "Présent",
      proxy: keepPresence ? e.proxy : "",
    }));

/** A meeting's attendance sheet: typed once, then started again from the company's last meeting. */
function AttendanceSheet({ decision: d, reusable }: { decision: Decision; reusable: Decision["governance_attendance"] }) {
  const t = useT();
  const qc = useQueryClient();
  const save = useServerFn(saveAttendance);
  const [rows, setRows] = useState<Row[]>(() => toRows(d.governance_attendance, true));
  const set = (i: number, patch: Partial<Row>) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const entries = rows
    .filter((r) => r.name.trim())
    .map((r) => ({ ...r, shares: r.shares.trim() === "" ? null : Math.max(0, Math.floor(Number(r.shares) || 0)) }));
  const mutation = useMutation({
    mutationFn: () => save({ data: { decision_id: d.id, entries } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["decisions"] });
      toast.success(t("Feuille de présence enregistrée."));
    },
    onError: () => toast.error(t("La feuille de présence n’a pas pu être enregistrée.")),
  });
  const summary = attendanceSummary(entries);
  return (
    <details className="contract-template" data-testid="attendance-sheet">
      <summary>
        {t("Feuille de présence")}
        {d.governance_attendance.length ? ` (${d.governance_attendance.length})` : ""}
      </summary>
      {rows.map((r, i) => (
        <div className="attendance-row" key={i} data-testid="attendance-row">
          <input aria-label={t("Nom du participant")} placeholder={t("Nom du participant")} maxLength={180} value={r.name} onChange={(e) => set(i, { name: e.target.value })} />
          <input aria-label={t("Qualité")} placeholder={t("Qualité")} maxLength={120} value={r.capacity} onChange={(e) => set(i, { capacity: e.target.value })} />
          <input aria-label={t("Parts ou actions")} placeholder={t("Parts ou actions")} type="number" min={0} step={1} value={r.shares} onChange={(e) => set(i, { shares: e.target.value })} />
          <select aria-label={t("Présence")} value={r.presence} onChange={(e) => set(i, { presence: e.target.value as Row["presence"] })}>
            {PRESENCES.map((p) => (
              <option key={p} value={p}>
                {t(p)}
              </option>
            ))}
          </select>
          {r.presence === "Représenté" ? (
            <input aria-label={t("Représenté par")} placeholder={t("Représenté par")} maxLength={180} value={r.proxy} onChange={(e) => set(i, { proxy: e.target.value })} />
          ) : (
            <span />
          )}
          <Button variant="ghost" size="icon" aria-label={t("Retirer")} onClick={() => setRows((all) => all.filter((_, j) => j !== i))}>
            <X />
          </Button>
        </div>
      ))}
      {entries.length ? (
        <p className="price-note" data-testid="attendance-summary">
          {summary.present} {t("présents")} · {summary.represented} {t("représentés")} · {summary.absent} {t("absents")}
          {summary.percent === null
            ? ""
            : ` · ${t("Parts présentes ou représentées")} : ${summary.heldShares} / ${summary.totalShares} (${summary.percent} %)`}
        </p>
      ) : null}
      <div className="contract-template-actions">
        <Button variant="outline" disabled={rows.length >= 100} onClick={() => setRows((all) => [...all, { name: "", capacity: "", shares: "", presence: "Présent", proxy: "" }])}>
          <Plus />
          {t("Ajouter un participant")}
        </Button>
        {reusable.length ? (
          <Button variant="outline" onClick={() => setRows(toRows(reusable, false))}>
            {t("Reprendre les participants de la dernière réunion")}
          </Button>
        ) : null}
        <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          {t(mutation.isPending ? "Enregistrement…" : "Enregistrer la feuille de présence")}
        </Button>
      </div>
      {entries.length ? (
        <DraftDocument title="Projet de feuille de présence" text={attendanceDraft(d, entries)} file="feuille-de-presence.txt" />
      ) : null}
      <p className="price-note">
        {t("La feuille de présence est un projet tenu à partir de vos saisies : le cabinet vérifie le quorum selon la forme et les statuts de la société, et seule la feuille signée fait foi.")}
      </p>
    </details>
  );
}

/** A prefilled draft the client can read, copy or save; it is rebuilt from the register each time, never stored. */
function DraftDocument({ title, text, file }: { title: string; text: string; file: string }) {
  const t = useT();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("Texte copié."));
    } catch {
      toast.error(t("Le texte n’a pas pu être copié."));
    }
  };
  return (
    <details className="contract-template" data-testid={`draft-${title}`}>
      <summary>{t(title)}</summary>
      <pre className="draft-text" lang="fr" dir="ltr">
        {text}
      </pre>
      <div className="contract-template-actions">
        <Button variant="outline" onClick={copy}>
          {t("Copier le texte")}
        </Button>
        <Button variant="outline" onClick={() => void downloadText(text, file)}>
          {t("Télécharger")}
        </Button>
      </div>
    </details>
  );
}

function DecisionForm({
  decision: d,
  kind,
  onSaved,
}: {
  decision: Decision | null;
  kind?: string;
  onSaved: () => void;
}) {
  const t = useT();
  const { active } = useActiveCompany();
  const qc = useQueryClient();
  const save = useServerFn(saveDecision);
  const mutation = useMutation({
    mutationFn: (f: FormData) => {
      const text = (name: string) => String(f.get(name) ?? "").trim();
      return save({
        data: {
          id: d?.id ?? null,
          company: text("company"),
          kind: text("kind") as (typeof DECISION_KINDS)[number],
          title: text("title"),
          decision_date: text("decision_date"),
          minutes_done: f.get("minutes_done") === "on",
          meeting_time: text("meeting_time").slice(0, 5),
          meeting_place: text("meeting_place"),
          agenda: text("agenda"),
          convener: text("convener"),
          convocation_sent_on: text("convocation_sent_on") || null,
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["decisions"] });
      toast.success(t("Décision enregistrée."));
      onSaved();
    },
    onError: () => toast.error(t("La décision n’a pas pu être enregistrée.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate(new FormData(e.currentTarget));
  };
  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="field-label">
        {t("Objet de la décision")}
        <input name="title" required maxLength={180} defaultValue={d?.title ?? ""} />
      </label>
      <label className="field-label">
        {t("Type de décision")}
        <select name="kind" defaultValue={d?.kind ?? kind ?? DECISION_KINDS[0]}>
          {DECISION_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(k)}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        {t("Date de la réunion ou de la décision")}
        <input name="decision_date" type="date" required defaultValue={d?.decision_date ?? ""} />
      </label>
      <label className="field-label">
        {t("Entreprise")}
        <input name="company" maxLength={180} defaultValue={d?.company ?? active} />
      </label>
      <label className="field-label">
        {t("Heure de la réunion")}
        <input name="meeting_time" type="time" defaultValue={d?.meeting_time ?? ""} />
      </label>
      <label className="field-label">
        {t("Lieu de la réunion")}
        <input name="meeting_place" maxLength={240} defaultValue={d?.meeting_place ?? ""} />
      </label>
      <label className="field-label">
        {t("Ordre du jour (un point par ligne)")}
        <textarea name="agenda" rows={4} maxLength={3000} defaultValue={d?.agenda ?? ""} />
      </label>
      <label className="field-label">
        {t("Convocation faite par (nom et qualité)")}
        <input name="convener" maxLength={180} defaultValue={d?.convener ?? ""} />
      </label>
      <label className="field-label">
        {t("Convocation envoyée le")}
        <input name="convocation_sent_on" type="date" defaultValue={d?.convocation_sent_on ?? ""} />
      </label>
      <label className="contract-check">
        <input name="minutes_done" type="checkbox" defaultChecked={d?.minutes_done ?? false} />
        {t("Le procès-verbal est établi")}
      </label>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Enregistrement…" : "Enregistrer la décision")}
      </Button>
    </form>
  );
}
