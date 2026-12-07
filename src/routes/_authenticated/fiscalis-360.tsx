import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CompanySwitcher, useActiveCompany } from "@/components/company-switcher";
import { forCompany } from "@/lib/companies";
import { companiesOptions } from "@/lib/companies-queries";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { MissionExchange } from "@/components/mission-exchange";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { DEFAULT_DUE_DAY, FISCAL_KINDS, fiscalDeadlines, PERIODICITIES, type Periodicity } from "@/lib/fiscalis";
import { fiscalOptions } from "@/lib/fiscalis-queries";
import {
  declareFiscalFiling,
  deleteFiscalObligation,
  saveFiscalObligation,
  withdrawFiscalFiling,
} from "@/lib/fiscalis.functions";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";

export const Route = createFileRoute("/_authenticated/fiscalis-360")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(fiscalOptions()),
      context.queryClient.ensureQueryData(companiesOptions()),
    ]),
  head: ({ match }) =>
    pageHead(
      "FISCALIS 360",
      "Votre conformité fiscale dans votre espace LEGALIS CLIENT 360 : échéances, pièces et suivi par le cabinet.",
      match.context.lang,
    ),
  errorComponent: FiscalError,
  notFoundComponent: FiscalError,
  component: Fiscal,
});

type Obligation = Awaited<ReturnType<typeof import("@/lib/fiscalis.functions").listFiscal>>["obligations"][number];

function FiscalError() {
  const t = useT();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>{t("Impossible de charger votre suivi fiscal.")}</h3>
          <Button variant="outline" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function Fiscal() {
  const t = useT();
  const { data } = useSuspenseQuery(fiscalOptions());
  const { active } = useActiveCompany();
  const obligations = forCompany(data.obligations, active);
  const [adding, setAdding] = useState(data.obligations.length === 0);
  return (
    <SiteShell>
      <PageBanner
        title="FISCALIS 360"
        description={t("Vos échéances fiscales, vos pièces et le suivi du cabinet, au même endroit.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          <CompanySwitcher />
          {obligations.map((o) => (
            <ObligationCard key={o.id} obligation={o} />
          ))}
          {adding ? (
            <div className="legal-file">
              <h2>{t("Ajouter une obligation fiscale")}</h2>
              <ObligationForm key={active} obligation={null} onSaved={() => setAdding(false)} />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t("Ajouter une obligation fiscale")}
            </Button>
          )}
          <h2 className="mt-10 text-xl">{t("Pièces fiscales et échanges avec le cabinet")}</h2>
          {data.folderId ? (
            <div className="legal-file" data-testid="fiscal-folder">
              <p className="price-note mb-3">
                {t("Déposez ici vos déclarations, quittances et justificatifs : seuls vous et le cabinet pouvez les ouvrir.")}
              </p>
              <MissionExchange missionId={data.folderId} side="client" />
            </div>
          ) : (
            <p className="price-note">
              {t("Votre dossier de pièces s’ouvre automatiquement dès votre première obligation enregistrée.")}
            </p>
          )}
          <p className="price-note mt-8">
            {t("Échéances indicatives calculées à partir de vos saisies. Seul le calendrier fiscal de l’administration fait foi ; le cabinet confirme vos dates lors du suivi.")}
          </p>
          <div className="legal-operations mt-3">
            <Link to="/contact" search={{ service: "diagnostic-fiscal", objet: "FISCALIS 360 — revue de ma situation fiscale" }}>
              {t("Demander une revue fiscale au cabinet")} <ArrowRight />
            </Link>
          </div>
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function ObligationCard({ obligation: o }: { obligation: Obligation }) {
  const t = useT();
  const lang = useLang();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["fiscal"] });
  const remove = useServerFn(deleteFiscalObligation);
  const declare = useServerFn(declareFiscalFiling);
  const withdraw = useServerFn(withdrawFiscalFiling);
  const removal = useMutation({
    mutationFn: () => remove({ data: { id: o.id } }),
    onSuccess: async () => {
      await refresh();
      toast.success(t("Obligation supprimée."));
    },
    onError: () => toast.error(t("L’obligation n’a pas pu être supprimée.")),
  });
  const declaration = useMutation({
    mutationFn: (due_date: string) =>
      declare({ data: { obligation_id: o.id, due_date, declared_on: new Date().toISOString().slice(0, 10) } }),
    onSuccess: async () => {
      await refresh();
      toast.success(t("Déclaration enregistrée."));
    },
    onError: () => toast.error(t("La déclaration n’a pas pu être enregistrée.")),
  });
  const withdrawal = useMutation({
    mutationFn: (id: string) => withdraw({ data: { id } }),
    onSuccess: refresh,
    onError: () => toast.error(t("La déclaration n’a pas pu être retirée.")),
  });
  const day = (date: string) =>
    new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const deadlines = fiscalDeadlines(o, o.fiscal_filings.map((f) => f.due_date), new Date());
  const history = [...o.fiscal_filings].sort((a, b) => b.due_date.localeCompare(a.due_date)).slice(0, 6);
  const verified = o.fiscal_filings.some((f) => f.reviewed_at);
  return (
    <article className="legal-file" data-testid={`fiscal-${o.kind}`}>
      <header>
        <h2>{t(o.kind)}</h2>
        <span className="status-tag">{t(o.periodicity)}</span>
      </header>
      {editing ? (
        <ObligationForm obligation={o} onSaved={() => setEditing(false)} />
      ) : (
        <>
          {o.company ? <p className="exchange-note">{o.company}</p> : null}
          {deadlines.map((d) => (
            <div
              className={`legal-calendar fiscal-deadline${d.status === "À venir" ? "" : " contract-alert"}`}
              key={d.date}
              data-testid="fiscal-deadline"
            >
              <p>
                {t("Échéance")} : <strong>{day(d.date)}</strong> · {t(d.status)}
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={declaration.isPending}
                onClick={() => declaration.mutate(d.date)}
              >
                {t("Marquer comme déclarée")}
              </Button>
            </div>
          ))}
          {history.length > 0 ? (
            <>
              <h3>{t("Déclarations enregistrées")}</h3>
              <ul className="fiscal-history" data-testid="fiscal-history">
                {history.map((f) => (
                  <li key={f.id}>
                    <span>
                      {t("Échéance")} {day(f.due_date)} · {t("déclarée le")} {day(f.declared_on)}
                    </span>
                    {f.reviewed_at ? (
                      <span className="status-tag">{t("Vérifiée par le cabinet")}</span>
                    ) : (
                      <>
                        <small className="exchange-note">{t("En attente de vérification par le cabinet")}</small>
                        <Button
                          variant="link"
                          size="sm"
                          disabled={withdrawal.isPending}
                          onClick={() => withdrawal.mutate(f.id)}
                        >
                          {t("Retirer")}
                        </Button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <Button variant="link" onClick={() => setEditing(true)}>
            {t("Modifier l’obligation")}
          </Button>
          {verified ? null : (
            <Button
              variant="link"
              disabled={removal.isPending}
              onClick={() => {
                if (window.confirm(t("Supprimer cette obligation et ses déclarations ?"))) removal.mutate();
              }}
            >
              {t("Supprimer")}
            </Button>
          )}
        </>
      )}
    </article>
  );
}

function ObligationForm({ obligation: o, onSaved }: { obligation: Obligation | null; onSaved: () => void }) {
  const t = useT();
  const { active } = useActiveCompany();
  const lang = useLang();
  const qc = useQueryClient();
  const [periodicity, setPeriodicity] = useState<Periodicity>((o?.periodicity as Periodicity | undefined) ?? "Mensuelle");
  const save = useServerFn(saveFiscalObligation);
  const mutation = useMutation({
    mutationFn: (f: FormData) => {
      const text = (name: string) => String(f.get(name) ?? "").trim();
      const dueDay = text("due_day");
      return save({
        data: {
          id: o?.id ?? null,
          company: text("company"),
          kind: text("kind") as (typeof FISCAL_KINDS)[number],
          periodicity,
          due_day: dueDay === "" ? DEFAULT_DUE_DAY : Number(dueDay),
          due_month: Number(text("due_month") || 1),
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["fiscal"] });
      toast.success(t("Obligation enregistrée."));
      onSaved();
    },
    onError: () => toast.error(t("L’obligation n’a pas pu être enregistrée.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate(new FormData(e.currentTarget));
  };
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(localeOf(lang), { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, m - 1, 1)));
  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="field-label">
        {t("Obligation fiscale")}
        <select name="kind" defaultValue={o?.kind ?? FISCAL_KINDS[0]}>
          {FISCAL_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(k)}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        {t("Entreprise")}
        <input name="company" maxLength={180} defaultValue={o?.company ?? active} />
      </label>
      <div className="contract-form-row">
        <label className="field-label">
          {t("Périodicité")}
          <select value={periodicity} onChange={(e) => setPeriodicity(e.target.value as Periodicity)}>
            {PERIODICITIES.map((p) => (
              <option key={p} value={p}>
                {t(p)}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          {t("Jour limite dans le mois")}
          <input name="due_day" type="number" min={1} max={28} step={1} defaultValue={o?.due_day ?? DEFAULT_DUE_DAY} />
        </label>
      </div>
      {periodicity === "Mensuelle" ? null : (
        <label className="field-label">
          {t(periodicity === "Annuelle" ? "Mois de l’échéance" : "Mois de la première échéance")}
          <select name="due_month" defaultValue={o?.due_month ?? 1}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
      )}
      <small className="price-note">
        {t("Sans jour indiqué, le 10 du mois est retenu pour vous alerter tôt. Vérifiez la date sur votre calendrier fiscal.")}
      </small>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Enregistrement…" : "Enregistrer l’obligation")}
      </Button>
    </form>
  );
}
