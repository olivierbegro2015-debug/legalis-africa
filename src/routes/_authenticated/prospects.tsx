import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ShieldAlert, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { PROSPECT_STATUSES, actionState, prospectOverview, sortProspects, suggestedAction } from "@/lib/prospects";
import { listProspects, saveProspect } from "@/lib/prospects.functions";

const prospectsOptions = () => queryOptions({ queryKey: ["prospects"], queryFn: () => listProspects(), staleTime: 15000 });

// Internal page of the firm, in French only: prospects, their status and the next action to carry out.
export const Route = createFileRoute("/_authenticated/prospects")({
  loader: ({ context }) => context.queryClient.ensureQueryData(prospectsOptions()),
  head: () => ({
    ...pageHead("Suivi des prospects", "Prospects du cabinet : statut, prochaine action et échéance."),
  }),
  errorComponent: ProspectsError,
  notFoundComponent: () => (
    <SiteShell>
      <section className="section">
        <div className="container-main">Page introuvable.</div>
      </section>
    </SiteShell>
  ),
  component: Prospects,
});

function ProspectsError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Les prospects n’ont pas pu être chargés</h3>
          <p>{error instanceof Error ? error.message : "Veuillez réessayer."}</p>
          <Button
            variant="outline"
            onClick={async () => {
              await router.invalidate();
              reset();
            }}
          >
            Réessayer
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

type Prospect = Extract<Awaited<ReturnType<typeof listProspects>>, { allowed: true }>["prospects"][number];
type Draft = Omit<Prospect, "id" | "created_at" | "updated_at"> & { id?: string };

const EMPTY: Draft = { company: "", contact_name: "", phone: "", email: "", source: "", need: "", status: "nouveau", next_action: "", next_action_on: null, notes: "" };
const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

function Prospects() {
  const { data } = useSuspenseQuery(prospectsOptions());
  const [adding, setAdding] = useState(false);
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
  const now = new Date();
  const overview = prospectOverview(data.prospects, now);
  const rows = sortProspects(data.prospects, now);
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main">
          <div className="eyebrow">CABINET · PROSPECTS</div>
          <h1 className="page-title">Suivi des prospects</h1>
          <p className="page-intro">
            Chaque prospect a un statut et une prochaine action datée. Les actions en retard remontent en tête ; un
            prospect sans date est signalé « à planifier ».
          </p>
          <div className="portal-stats portal-stats-4">
            <div className="portal-stat" data-testid="prospects-open">
              <strong>{overview.open}</strong>
              <span>Prospects en cours</span>
            </div>
            <div className="portal-stat" data-testid="prospects-late">
              <strong>{overview.late}</strong>
              <span>Actions en retard</span>
            </div>
            <div className="portal-stat">
              <strong>{overview.toPlan}</strong>
              <span>Actions à planifier</span>
            </div>
            <div className="portal-stat">
              <strong>{overview.won}</strong>
              <span>Prospects gagnés</span>
            </div>
          </div>
          {adding ? (
            <ProspectForm initial={EMPTY} onDone={() => setAdding(false)} />
          ) : (
            <Button onClick={() => setAdding(true)}>
              <UserRoundPlus />
              Ajouter un prospect
            </Button>
          )}
          {rows.length === 0 ? (
            <div className="empty-state mt-6">
              <UserRoundPlus size={35} />
              <h3>Aucun prospect pour le moment</h3>
              <p>Ajoutez un prospect dès le premier échange pour ne perdre aucune relance.</p>
            </div>
          ) : (
            rows.map((p) => <ProspectRow key={p.id} prospect={p} now={now} />)
          )}
        </div>
      </section>
    </SiteShell>
  );
}

function ProspectRow({ prospect: p, now }: { prospect: Prospect; now: Date }) {
  const [editing, setEditing] = useState(false);
  const state = actionState(p, now);
  return (
    <article className="border-b border-border py-5" data-testid="prospect-row">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-medium">{p.company}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {[p.contact_name, p.phone, p.email, p.source ? `origine : ${p.source}` : ""].filter(Boolean).join(" · ") || "Coordonnées à compléter"}
          </p>
        </div>
        <span className="status-tag shrink-0">{p.status}</span>
      </div>
      {p.need ? <p className="mt-2 text-sm">{p.need}</p> : null}
      {state === "clos" ? null : (
        <p className={`mt-2 text-sm font-medium ${state === "en retard" ? "text-destructive" : ""}`} data-testid="prospect-action">
          Prochaine action : {p.next_action || "à définir"}
          {p.next_action_on ? ` · ${day(p.next_action_on)}` : ""} · {state}
        </p>
      )}
      {p.notes ? <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">{p.notes}</p> : null}
      {editing ? (
        <ProspectForm initial={p} onDone={() => setEditing(false)} />
      ) : (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setEditing(true)}>
          Mettre à jour
        </Button>
      )}
    </article>
  );
}

function ProspectForm({ initial, onDone }: { initial: Draft; onDone: () => void }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const qc = useQueryClient();
  const save = useServerFn(saveProspect);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const mutation = useMutation({
    mutationFn: () => {
      const { id, ...fields } = draft;
      return save({ data: { ...fields, status: draft.status as (typeof PROSPECT_STATUSES)[number], ...(id ? { id } : {}) } });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["prospects"] });
      toast.success("Prospect enregistré.");
      onDone();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Enregistrement impossible."),
  });
  const suggestion = suggestedAction(draft.status);
  const text = (label: string, key: "company" | "contact_name" | "phone" | "email" | "source", type = "text") => (
    <label className="field-label">
      {label}
      <input type={type} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} maxLength={160} />
    </label>
  );
  return (
    <form
      className="mt-4 grid gap-4 sm:grid-cols-2"
      data-testid="prospect-form"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
    >
      {text("Entreprise", "company")}
      {text("Interlocuteur", "contact_name")}
      {text("Téléphone", "phone", "tel")}
      {text("Adresse e-mail", "email", "email")}
      {text("Origine du contact", "source")}
      <label className="field-label">
        Statut
        <select value={draft.status} onChange={(e) => set({ status: e.target.value })}>
          {PROSPECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label sm:col-span-2">
        Besoin exprimé
        <textarea value={draft.need} onChange={(e) => set({ need: e.target.value })} maxLength={1000} />
      </label>
      <label className="field-label">
        Prochaine action
        <input value={draft.next_action} onChange={(e) => set({ next_action: e.target.value })} maxLength={300} placeholder={suggestion} />
        {suggestion && !draft.next_action ? (
          <button type="button" className="mt-1 text-start text-xs underline" onClick={() => set({ next_action: suggestion })}>
            Reprendre la suggestion : {suggestion}
          </button>
        ) : null}
      </label>
      <label className="field-label">
        Date de la prochaine action
        <input type="date" value={draft.next_action_on ?? ""} onChange={(e) => set({ next_action_on: e.target.value || null })} />
      </label>
      <label className="field-label sm:col-span-2">
        Notes internes
        <textarea value={draft.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={2000} />
      </label>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" disabled={mutation.isPending || !draft.company.trim()}>
          Enregistrer
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
