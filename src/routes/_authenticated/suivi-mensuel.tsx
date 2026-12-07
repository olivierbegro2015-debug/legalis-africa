import { SYSCOHADA_CHECKLIST } from "@/lib/syscohada";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, FolderOpen, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { MissionExchange } from "@/components/mission-exchange";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/catalog";
import { ITEM_STATUSES, REPORT_PUBLISHED } from "@/lib/monthly-control";
import { firmControlsOptions } from "@/lib/monthly-control-queries";
import {
  checkMonthlyItem,
  publishMonthlyReport,
  setMonthlyFollowupActive,
} from "@/lib/monthly-control.functions";

// Internal page of the firm, in French only: monthly control of followed clients.
export const Route = createFileRoute("/_authenticated/suivi-mensuel")({
  loader: ({ context }) => context.queryClient.ensureQueryData(firmControlsOptions()),
  head: () => ({
    ...pageHead(
      "Suivi mensuel des clients",
      "Campagnes mensuelles de contrôle : pièces attendues, anomalies et rapport validé par le cabinet.",
    ),
  }),
  errorComponent: FollowError,
  notFoundComponent: () => (
    <SiteShell>
      <section className="section">
        <div className="container-main">Page introuvable.</div>
      </section>
    </SiteShell>
  ),
  component: Followups,
});

function FollowError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Le suivi mensuel n’a pas pu être chargé</h3>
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

type FirmData = Extract<
  Awaited<ReturnType<typeof import("@/lib/monthly-control.functions").listFirmMonthlyControls>>,
  { allowed: true }
>;
type Control = FirmData["controls"][number];
type Item = Control["monthly_control_items"][number];

const month = (period: string) =>
  new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${period}T00:00:00Z`),
  );

function Followups() {
  const { data } = useSuspenseQuery(firmControlsOptions());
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
  const open = data.controls.filter((c) => c.status === "ouvert").length;
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main">
          <div className="eyebrow">CABINET · SUIVI MENSUEL</div>
          <h1 className="page-title">Contrôle mensuel des clients</h1>
          <p className="page-intro">
            La campagne du mois s’ouvre automatiquement pour chaque client suivi. Contrôlez les
            pièces déposées, signalez les manques et anomalies, puis validez et publiez le rapport :
            le client ne voit que le rapport publié.
          </p>
          <div className="portal-stats">
            <div className="portal-stat">
              <strong>{data.followups.filter((f) => f.active).length}</strong>
              <span>Clients suivis</span>
            </div>
            <div className="portal-stat">
              <strong>{open}</strong>
              <span>Campagnes ouvertes</span>
            </div>
            <div className="portal-stat">
              <strong>{data.controls.length - open}</strong>
              <span>Rapports publiés</span>
            </div>
          </div>
          <Button variant="outline" asChild>
            <Link to="/tri">Placer un client en suivi depuis le tri des demandes</Link>
          </Button>
          <details className="mt-6 text-sm" data-testid="syscohada-checklist">
            <summary className="cursor-pointer font-medium">
              Aide-mémoire du cabinet : liste de contrôle SYSCOHADA
            </summary>
            <p className="mt-2 text-xs text-muted-foreground">
              Réservée au cabinet, jamais visible du client. Liste indicative à relire : elle ne remplace pas la
              revue professionnelle.
            </p>
            {SYSCOHADA_CHECKLIST.map((part) => (
              <div key={part.title} className="mt-4">
                <h2 className="text-base font-medium">{part.title}</h2>
                {part.groups.map((g) => (
                  <div key={g.title} className="mt-3">
                    <h3 className="text-sm font-medium">{g.title}</h3>
                    <ul className="mt-1 list-disc space-y-1 ps-5">
                      {g.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </details>
          {data.controls.length === 0 ? (
            <div className="empty-state mt-6">
              <FolderOpen size={35} />
              <h3>Aucun client en suivi mensuel</h3>
              <p>Placez un client en suivi mensuel depuis l’une de ses demandes, sur la page de tri.</p>
            </div>
          ) : (
            data.controls.map((c) => (
              <ControlCard
                key={c.id}
                control={c}
                active={data.followups.find((f) => f.user_id === c.user_id)?.active ?? false}
              />
            ))
          )}
        </div>
      </section>
    </SiteShell>
  );
}

function ControlCard({ control, active }: { control: Control; active: boolean }) {
  const qc = useQueryClient();
  const [report, setReport] = useState(control.report);
  const publish = useServerFn(publishMonthlyReport);
  const setActive = useServerFn(setMonthlyFollowupActive);
  const refresh = () => qc.invalidateQueries({ queryKey: ["monthly-controls"] });
  const publishMutation = useMutation({
    mutationFn: () => publish({ data: { control_id: control.id, report } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Rapport validé et publié dans l’espace du client.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Publication impossible."),
  });
  const activeMutation = useMutation({
    mutationFn: () => setActive({ data: { user_id: control.user_id, active: !active } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Modification impossible."),
  });
  const published = control.status === REPORT_PUBLISHED;
  return (
    <article className="border-b border-border py-6" data-testid={`firm-control-${control.id}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-medium">
            {control.company || "Entreprise non précisée"} · {month(control.period)}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {active ? "Suivi mensuel actif" : "Suivi mensuel arrêté"}
          </p>
        </div>
        <span className="status-tag shrink-0">{control.status}</span>
      </div>
      <ul className="mt-4 space-y-3">
        {[...control.monthly_control_items]
          .sort((a, b) => a.position - b.position)
          .map((i) => (
            <ItemRow key={i.id} item={i} />
          ))}
      </ul>
      <MissionExchange missionId={control.mission_id} side="cabinet" />
      <label className="mt-4 block text-xs font-medium" htmlFor={`report-${control.id}`}>
        Rapport mensuel au client
      </label>
      <Textarea
        id={`report-${control.id}`}
        className="mt-2 min-h-32"
        value={report}
        onChange={(e) => setReport(e.target.value)}
        placeholder="Constats, anomalies, recommandations et actions correctives du mois."
        maxLength={8000}
      />
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          onClick={() => publishMutation.mutate()}
          disabled={
            publishMutation.isPending ||
            report.trim().length < 20 ||
            (published && report === control.report)
          }
        >
          <CheckCircle2 />
          {published ? "Publier la correction du rapport" : "Valider et publier le rapport"}
        </Button>
        <Button
          variant="outline"
          onClick={() => activeMutation.mutate()}
          disabled={activeMutation.isPending}
        >
          {active ? "Arrêter le suivi de ce client" : "Reprendre le suivi de ce client"}
        </Button>
      </div>
    </article>
  );
}

function ItemRow({ item }: { item: Item }) {
  const qc = useQueryClient();
  const [note, setNote] = useState(item.note);
  const check = useServerFn(checkMonthlyItem);
  const mutation = useMutation({
    mutationFn: (status: (typeof ITEM_STATUSES)[number]) =>
      check({ data: { item_id: item.id, status, note } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["monthly-controls"] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Mise à jour impossible."),
  });
  const current = ITEM_STATUSES.find((s) => s === item.status) ?? "attendu";
  return (
    <li className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(0,14rem)] sm:items-center">
      <span className="min-w-0 text-sm">
        <small className="block text-xs text-muted-foreground">{item.domain}</small>
        {item.label}
      </span>
      <select
        className="h-9 rounded-md border border-border bg-background px-2 text-sm"
        aria-label={`État : ${item.label}`}
        value={current}
        disabled={mutation.isPending}
        onChange={(e) => {
          const next = ITEM_STATUSES.find((s) => s === e.target.value);
          if (next) mutation.mutate(next);
        }}
      >
        {ITEM_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <input
        className="h-9 min-w-0 rounded-md border border-border bg-background px-2 text-sm"
        aria-label={`Remarque : ${item.label}`}
        placeholder="Remarque pour le client"
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => {
          if (note !== item.note) mutation.mutate(current);
        }}
      />
    </li>
  );
}
