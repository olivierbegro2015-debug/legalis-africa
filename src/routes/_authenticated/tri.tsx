import { MissionExchange } from "@/components/mission-exchange";
import { FirmPayments } from "@/components/mission-payments";
import { FirmOverview } from "@/components/firm-overview";
import { AuditTrail } from "@/components/audit-trail";
import { MissionTime, Profitability } from "@/components/profitability";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarCheck, CheckCircle2, RefreshCw, ShieldAlert, FolderOpen, UserRoundCheck } from "lucide-react";
import { toast } from "sonner";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/catalog";
import { triageOptions } from "@/lib/triage-queries";
import { assignMission, confirmSummary, regenerateSummary } from "@/lib/triage.functions";
import { startMonthlyFollowup } from "@/lib/monthly-control.functions";
import { MONTHLY_CONTROL_SLUG } from "@/lib/portal-dashboard";
import { assignmentLabel, delayOverview, waitingDays, waitingLabel, WAITING_STATUS } from "@/lib/triage-delays";

export const Route = createFileRoute("/_authenticated/tri")({
  loader: ({ context }) => context.queryClient.ensureQueryData(triageOptions()),
  head: () => ({
    ...pageHead(
      "Tri des demandes de mission",
      "Résumés des nouvelles demandes de mission, à relire et confirmer par la personne désignée du cabinet.",
    ),
  }),
  errorComponent: TriageError,
  notFoundComponent: () => (
    <SiteShell>
      <section className="section">
        <div className="container-main">Page introuvable.</div>
      </section>
    </SiteShell>
  ),
  component: Triage,
});

function TriageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Le tri des demandes n’a pas pu être chargé</h3>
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

type TriageMission = Extract<
  Awaited<ReturnType<typeof import("@/lib/triage.functions").listTriage>>,
  { allowed: true }
>["missions"][number];

function Triage() {
  const { data } = useSuspenseQuery(triageOptions());
  if (!data.allowed) {
    return (
      <SiteShell>
        <section className="section">
          <div className="container-main empty-state">
            <ShieldAlert size={35} />
            <h1 className="text-xl font-medium">Accès réservé</h1>
            <p>Cette page est réservée à la personne chargée de confirmer les résumés.</p>
            <Button variant="outline" asChild>
              <Link to="/espace-client">Retour à mon espace</Link>
            </Button>
          </div>
        </section>
      </SiteShell>
    );
  }
  const pending = data.missions.filter((m) => m.mission_summaries?.status !== "confirmé").length;
  const delays = delayOverview(data.missions, new Date());
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main">
          <div className="eyebrow">CABINET · TRI DES DEMANDES</div>
          <h1 className="page-title">Résumés à confirmer</h1>
          <p className="page-intro">
            Chaque nouvelle demande reçoit un résumé automatique. Relisez-le, corrigez-le si
            nécessaire, puis confirmez-le : il ne vaut ni qualification ni avis professionnel.
          </p>
          <Button variant="outline" asChild className="me-3">
            <Link to="/prospects">Suivi des prospects</Link>
          </Button>
          <Button variant="outline" asChild className="me-3">
            <Link to="/documents-rh">Documents RH</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/suivi-mensuel">
              <CalendarCheck />
              Suivi mensuel des clients
            </Link>
          </Button>
          <div className="portal-stats">
            <div className="portal-stat">
              <strong>{data.missions.length}</strong>
              <span>Demandes reçues</span>
            </div>
            <div className="portal-stat">
              <strong>{pending}</strong>
              <span>Résumés à confirmer</span>
            </div>
            <div className="portal-stat">
              <strong>{data.missions.length - pending}</strong>
              <span>Résumés confirmés</span>
            </div>
            <div className="portal-stat" data-testid="triage-waiting">
              <strong>{delays.waiting}</strong>
              <span>Demandes à qualifier</span>
            </div>
            <div className="portal-stat" data-testid="triage-unassigned">
              <strong>{data.missions.filter((m) => !m.mission_assignments).length}</strong>
              <span>Demandes sans responsable</span>
            </div>
            <div className="portal-stat" data-testid="triage-oldest">
              <strong>{delays.oldestDays === null ? "—" : `${delays.oldestDays} j`}</strong>
              <span>Plus longue attente</span>
            </div>
          </div>
          <FirmOverview missions={data.missions} />
          <Profitability missions={data.missions} />
          <AuditTrail />
          {data.missions.length === 0 ? (
            <div className="empty-state">
              <FolderOpen size={35} />
              <h3>Aucune demande pour le moment</h3>
              <p>Les nouvelles demandes de mission apparaîtront ici avec leur résumé.</p>
            </div>
          ) : (
            data.missions.map((m) => <TriageRow key={m.id} mission={m} me={data.me} />)
          )}
        </div>
      </section>
    </SiteShell>
  );
}

function TriageRow({ mission, me }: { mission: TriageMission; me: string }) {
  const record = mission.mission_summaries;
  const [text, setText] = useState(record?.summary ?? "");
  const qc = useQueryClient();
  const confirm = useServerFn(confirmSummary);
  const regenerate = useServerFn(regenerateSummary);
  const refresh = () => qc.invalidateQueries({ queryKey: ["triage"] });
  const confirmMutation = useMutation({
    mutationFn: () => confirm({ data: { mission_id: mission.id, summary: text } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Résumé confirmé.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Confirmation impossible."),
  });
  const regenerateMutation = useMutation({
    mutationFn: () => regenerate({ data: { mission_id: mission.id } }),
    onSuccess: async (result) => {
      const fresh = await qc.fetchQuery({ ...triageOptions(), staleTime: 0 });
      const updated = fresh.missions.find((x) => x.id === mission.id);
      setText(updated?.mission_summaries?.summary ?? "");
      if (result.ok) toast.success("Nouveau résumé prêt à relire.");
      else toast.error("Le résumé n’a pas pu être produit. Réessayez plus tard.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Résumé impossible."),
  });
  const assign = useServerFn(assignMission);
  const assignee = mission.mission_assignments?.assignee;
  const mine = assignee === me;
  const assignMutation = useMutation({
    mutationFn: () => assign({ data: { mission_id: mission.id, take: !mine } }),
    onSuccess: async () => {
      await Promise.all([refresh(), qc.invalidateQueries({ queryKey: ["audit"] })]);
      toast.success(mine ? "Demande rendue : elle n’a plus de responsable." : "Demande prise en charge.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Affectation impossible."),
  });
  const follow = useServerFn(startMonthlyFollowup);
  const followMutation = useMutation({
    mutationFn: () => follow({ data: { mission_id: mission.id } }),
    onSuccess: async () => {
      await Promise.all([refresh(), qc.invalidateQueries({ queryKey: ["monthly-controls"] })]);
      toast.success("Client placé en suivi mensuel : la campagne du mois est ouverte.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Suivi impossible."),
  });
  const status = record?.status ?? "sans résumé";
  const confirmed = record?.status === "confirmé";
  const busy = confirmMutation.isPending || regenerateMutation.isPending;
  return (
    <article className="border-b border-border py-6" data-testid={`triage-${mission.reference}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-medium">{mission.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {mission.reference} · {mission.company || "Entreprise non précisée"} ·{" "}
            {mission.service_slug} ·{" "}
            {new Intl.DateTimeFormat("fr-FR").format(new Date(mission.created_at))}
            {mission.status === WAITING_STATUS
              ? ` · ${waitingLabel(waitingDays(mission.created_at, new Date()))}`
              : ` · ${mission.status}`}
          </p>
          <p className="mt-1 text-xs font-medium" data-testid="assignment">
            Responsable : {assignmentLabel(assignee, me)}
          </p>
        </div>
        <span className="status-tag shrink-0">Résumé : {status}</span>
      </div>
      <label className="mt-4 block text-xs font-medium" htmlFor={`summary-${mission.id}`}>
        Résumé pour le tri
      </label>
      <Textarea
        id={`summary-${mission.id}`}
        className="mt-2 min-h-28"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Aucun résumé pour cette demande. Générez-le ou rédigez-le ici."
        maxLength={3000}
      />
      {confirmed && record?.confirmed_at ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Confirmé le{" "}
          {new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(
            new Date(record.confirmed_at),
          )}
        </p>
      ) : null}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground">
          Lire la demande complète du client
        </summary>
        <p className="mt-2 whitespace-pre-wrap text-sm">{mission.description}</p>
      </details>
      {mission.preferred_slot ? (
        <p className="mt-3 text-xs">
          Échange à distance souhaité : {mission.meeting_mode} ·{" "}
          {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(
            new Date(mission.preferred_slot),
          )}{" "}
          — à confirmer au client par message
        </p>
      ) : null}
      <FirmPayments missionId={mission.id} />
      <MissionTime missionId={mission.id} />
      <MissionExchange missionId={mission.id} side="cabinet" />
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          onClick={() => confirmMutation.mutate()}
          disabled={busy || text.trim().length < 10 || (confirmed && text === record?.summary)}
        >
          <CheckCircle2 />
          {confirmed ? "Confirmer la correction" : "Confirmer le résumé"}
        </Button>
        <Button variant="outline" onClick={() => regenerateMutation.mutate()} disabled={busy}>
          <RefreshCw />
          {regenerateMutation.isPending ? "Résumé en cours…" : "Générer à nouveau"}
        </Button>
        <Button variant="outline" onClick={() => assignMutation.mutate()} disabled={assignMutation.isPending}>
          <UserRoundCheck />
          {mine ? "Rendre la demande" : assignee ? "Reprendre la demande" : "Prendre en charge"}
        </Button>
        {mission.service_slug !== MONTHLY_CONTROL_SLUG ? (
          <Button
            variant="outline"
            onClick={() => followMutation.mutate()}
            disabled={followMutation.isPending}
          >
            <CalendarCheck />
            Placer ce client en suivi mensuel
          </Button>
        ) : null}
      </div>
    </article>
  );
}
