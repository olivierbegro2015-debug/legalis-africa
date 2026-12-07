import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n-context";
import { voteSummary, type Resolution } from "@/lib/governance";
import { agendaItems } from "@/lib/governance-documents";
import { saveResolutions } from "@/lib/governance.functions";

type Row = { title: string; body: string; votes_for: string; votes_against: string; abstentions: string };
const blank = (title = ""): Row => ({ title, body: "", votes_for: "", votes_against: "", abstentions: "" });
const count = (value: string) => value.trim() === "" ? null : Number(value);

export function ResolutionSheet({ decisionId, agenda, title, saved }: {
  decisionId: string; agenda: string; title: string; saved: Resolution[];
}) {
  const t = useT();
  const qc = useQueryClient();
  const save = useServerFn(saveResolutions);
  const [rows, setRows] = useState<Row[]>(() => saved.map(r => ({
    title: r.title, body: r.body, votes_for: r.votes_for === null ? "" : String(r.votes_for),
    votes_against: r.votes_against === null ? "" : String(r.votes_against),
    abstentions: r.abstentions === null ? "" : String(r.abstentions),
  })));
  const entries = rows.map(r => ({ ...r, votes_for: count(r.votes_for), votes_against: count(r.votes_against), abstentions: count(r.abstentions) }));
  const set = (i: number, patch: Partial<Row>) => setRows(all => all.map((r, j) => i === j ? { ...r, ...patch } : r));
  const mutation = useMutation({
    mutationFn: () => save({ data: { decision_id: decisionId, entries } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["decisions"] });
      toast.success(t("Résolutions enregistrées."));
    },
    onError: () => toast.error(t("Les résolutions n’ont pas pu être enregistrées.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); mutation.mutate(); };
  const fromAgenda = () => {
    if (rows.length && !window.confirm(t("Remplacer les résolutions en cours par l’ordre du jour ? Les votes seront effacés dans ce formulaire."))) return;
    setRows(agendaItems({ agenda, title }).slice(0, 100).map(item => blank(item.slice(0, 180))));
  };
  return (
    <details className="contract-template" data-testid="resolution-sheet">
      <summary>{t("Résolutions et votes")}{saved.length ? ` (${saved.length})` : ""}</summary>
      <form className="form-stack" onSubmit={submit}>
        <fieldset disabled={mutation.isPending} className="min-w-0 space-y-6">
          {rows.map((r, i) => {
            const tally = voteSummary(entries[i] ?? { votes_for: null, votes_against: null, abstentions: null });
            return (
              <div className="border-b border-border pb-5 space-y-3" key={i} data-testid="resolution-row">
                <div className="flex items-center justify-between gap-3">
                  <h3>{t("Résolution")} {i + 1}</h3>
                  <Button type="button" variant="ghost" size="icon" aria-label={t("Retirer")} title={t("Retirer")} onClick={() => setRows(all => all.filter((_, j) => i !== j))}><X /></Button>
                </div>
                <label className="field-label">{t("Objet de la résolution")}
                  <input required maxLength={180} value={r.title} onChange={e => set(i, { title: e.target.value })} />
                </label>
                <label className="field-label">{t("Texte proposé")}
                  <textarea rows={4} maxLength={5000} value={r.body} onChange={e => set(i, { body: e.target.value })} />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {([ ["votes_for", "Voix pour"], ["votes_against", "Voix contre"], ["abstentions", "Abstentions"] ] as const).map(([key, label]) => (
                    <label className="field-label" key={key}>{t(label)}
                      <input type="number" min={0} max={1_000_000_000_000} step={1} value={r[key]} onChange={e => set(i, { [key]: e.target.value })} />
                    </label>
                  ))}
                </div>
                <p className="price-note" data-testid="vote-tally">
                  {tally ? `${t("Total des voix renseignées")} : ${tally.total}${tally.percentFor === null ? "" : ` · ${t("Voix pour")} : ${tally.percentFor} %`}` : t("Décompte incomplet")}
                </p>
              </div>
            );
          })}
          <div className="contract-template-actions">
            <Button type="button" variant="outline" disabled={rows.length >= 100} onClick={() => setRows(all => [...all, blank()])}><Plus />{t("Ajouter une résolution")}</Button>
            <Button type="button" variant="outline" onClick={fromAgenda}>{t("Préparer depuis l’ordre du jour")}</Button>
            <Button type="submit">{t(mutation.isPending ? "Enregistrement…" : "Enregistrer les résolutions")}</Button>
          </div>
        </fieldset>
      </form>
      <p className="price-note">{t("Les votes restent non renseignés par défaut. Le décompte n’établit ni quorum ni adoption : le cabinet vérifie la loi et les statuts avant toute validation du procès-verbal.")}</p>
    </details>
  );
}