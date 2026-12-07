import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { DECISION_KINDS, decisionStatus } from "@/lib/governance";
import { decisionsOptions } from "@/lib/governance-queries";
import { deleteDecision, saveDecision } from "@/lib/governance.functions";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";

export const Route = createFileRoute("/_authenticated/gouvernance")({
  loader: ({ context }) => context.queryClient.ensureQueryData(decisionsOptions()),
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
  const { data: decisions } = useSuspenseQuery(decisionsOptions());
  const [adding, setAdding] = useState(decisions.length === 0);
  return (
    <SiteShell>
      <PageBanner
        title={t("Registre des décisions")}
        description={t("Vos assemblées et décisions, avec le suivi des procès-verbaux et la demande de rédaction au cabinet.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          {decisions.map((d) => (
            <DecisionCard key={d.id} decision={d} />
          ))}
          {adding ? (
            <div className="legal-file">
              <h2>{t("Ajouter une décision")}</h2>
              <DecisionForm decision={null} onSaved={() => setAdding(false)} />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t("Ajouter une décision")}
            </Button>
          )}
          <p className="price-note mt-8">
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

function DecisionCard({ decision: d }: { decision: Decision }) {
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
  const status = decisionStatus(d.decision_date, d.minutes_done, new Date());
  const day = new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${d.decision_date}T00:00:00Z`),
  );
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
          </dl>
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

function DecisionForm({ decision: d, onSaved }: { decision: Decision | null; onSaved: () => void }) {
  const t = useT();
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
        <select name="kind" defaultValue={d?.kind ?? DECISION_KINDS[0]}>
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
        <input name="company" maxLength={180} defaultValue={d?.company ?? ""} />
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
