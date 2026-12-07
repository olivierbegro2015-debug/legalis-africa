import { useState } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatFcfa } from "@/lib/payments";
import { firmPaymentsOptions } from "@/lib/payments-queries";
import { RATES, clientProfitability, entryValue, hoursLabel, roleLabel } from "@/lib/profitability";
import { addTimeEntry, listTimeEntries, removeTimeEntry } from "@/lib/profitability.functions";

export const timeEntriesOptions = () =>
  queryOptions({ queryKey: ["time-entries"], queryFn: () => listTimeEntries(), staleTime: 15000 });

type Mission = { id: string; user_id: string; company: string | null };

/** Firm-only: profitability per client, from recorded time and provider-confirmed payments. */
export function Profitability({ missions }: { missions: Mission[] }) {
  const { data } = useSuspenseQuery(timeEntriesOptions());
  const payments = useSuspenseQuery(firmPaymentsOptions()).data.requests;
  const lines = clientProfitability(missions, data.entries, payments);
  return (
    <div className="firm-overview" data-testid="profitability">
      <h2 className="text-lg font-medium">Rentabilité par client</h2>
      <p className="text-sm text-muted-foreground">
        Marge = paiements confirmés par le prestataire − coût interne des temps saisis. La valeur au tarif de vente
        est indicative. Données internes, jamais visibles des clients.
      </p>
      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="profitability-empty">
          Aucun temps saisi pour l’instant. Ajoutez le temps passé sur une demande, plus bas.
        </p>
      ) : (
        <ul className="firm-unpaid" data-testid="profitability-list">
          {lines.map((l) => (
            <li key={l.client}>
              <strong className="min-w-0">{l.company || "Entreprise non précisée"}</strong>
              <span className="min-w-0 text-sm">
                {hoursLabel(l.minutes)} · coût {formatFcfa(l.cost)} · valeur indicative {formatFcfa(l.sale)} ·
                encaissé {formatFcfa(l.paid)} · <strong>marge {formatFcfa(l.margin)}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Firm-only: time spent on one request. */
export function MissionTime({ missionId }: { missionId: string }) {
  const { data } = useSuspenseQuery(timeEntriesOptions());
  const [role, setRole] = useState<string>(RATES[0].role);
  const [hours, setHours] = useState("");
  const qc = useQueryClient();
  const add = useServerFn(addTimeEntry);
  const remove = useServerFn(removeTimeEntry);
  const refresh = () => qc.invalidateQueries({ queryKey: ["time-entries"] });
  const minutes = Math.round(Number(hours.replace(",", ".")) * 60);
  const valid = Number.isFinite(minutes) && minutes >= 5 && minutes <= 6000;
  const addMutation = useMutation({
    mutationFn: () => add({ data: { mission_id: missionId, role, minutes } }),
    onSuccess: async () => {
      await refresh();
      setHours("");
      toast.success("Temps enregistré.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Enregistrement impossible."),
  });
  const removeMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Retrait impossible."),
  });
  const entries = data.entries.filter((e) => e.mission_id === missionId);
  const total = entries.reduce((sum, e) => sum + e.minutes, 0);
  const cost = entries.reduce((sum, e) => sum + entryValue(e).cost, 0);
  return (
    <details className="mt-3 text-sm" data-testid="mission-time">
      <summary className="cursor-pointer text-xs text-muted-foreground">
        Temps passé{total ? ` : ${hoursLabel(total)} · coût interne ${formatFcfa(cost)}` : " : aucun temps saisi"}
      </summary>
      {entries.length ? (
        <ul className="mt-2 space-y-1 text-xs">
          {entries.map((e) => (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <span className="min-w-0">
                {new Intl.DateTimeFormat("fr-FR").format(new Date(e.worked_on))} · {roleLabel(e.role)} ·{" "}
                {hoursLabel(e.minutes)} · {formatFcfa(entryValue(e).cost)}
              </span>
              {e.created_by === data.me ? (
                <Button variant="ghost" size="sm" onClick={() => removeMutation.mutate(e.id)} disabled={removeMutation.isPending}>
                  Retirer
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <label className="block text-xs font-medium" htmlFor={`time-role-${missionId}`}>
            Intervenant
          </label>
          <select
            id={`time-role-${missionId}`}
            className="mt-1 h-9 max-w-full rounded-md border border-input bg-background px-2 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {RATES.map((r) => (
              <option key={r.role} value={r.role}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium" htmlFor={`time-hours-${missionId}`}>
            Heures
          </label>
          <Input
            id={`time-hours-${missionId}`}
            className="mt-1 w-24"
            inputMode="decimal"
            placeholder="1,5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </div>
        <Button variant="outline" onClick={() => addMutation.mutate()} disabled={!valid || addMutation.isPending}>
          Ajouter le temps
        </Button>
      </div>
    </details>
  );
}
