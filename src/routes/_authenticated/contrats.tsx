import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { CONTRACT_KINDS, contractDeadline, DEFAULT_NOTICE_DAYS } from "@/lib/contracts";
import { contractsOptions } from "@/lib/contracts-queries";
import { deleteContract, saveContract } from "@/lib/contracts.functions";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";

export const Route = createFileRoute("/_authenticated/contrats")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contractsOptions()),
  head: ({ match }) =>
    pageHead(
      "Registre des contrats",
      "Le registre des contrats de vos entreprises dans votre espace LEGALIS CLIENT 360.",
      match.context.lang,
    ),
  errorComponent: ContractsError,
  notFoundComponent: ContractsError,
  component: Contracts,
});

type Contract = Awaited<ReturnType<typeof import("@/lib/contracts.functions").listContracts>>[number];

function ContractsError() {
  const t = useT();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>{t("Impossible de charger vos contrats.")}</h3>
          <Button variant="outline" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function Contracts() {
  const t = useT();
  const { data: contracts } = useSuspenseQuery(contractsOptions());
  const [adding, setAdding] = useState(contracts.length === 0);
  return (
    <SiteShell>
      <PageBanner
        title={t("Registre des contrats")}
        description={t("Vos contrats, leurs échéances et leurs préavis, avec la demande d’analyse par le cabinet.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          {contracts.map((c) => (
            <ContractCard key={c.id} contract={c} />
          ))}
          {adding ? (
            <div className="legal-file">
              <h2>{t("Ajouter un contrat")}</h2>
              <ContractForm contract={null} onSaved={() => setAdding(false)} />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t("Ajouter un contrat")}
            </Button>
          )}
          <p className="price-note mt-8">
            {t("Repères indicatifs calculés à partir des dates que vous avez saisies. Seul le contrat fait foi ; le cabinet confirme les échéances lors de l’analyse.")}
          </p>
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function ContractCard({ contract: c }: { contract: Contract }) {
  const t = useT();
  const lang = useLang();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const remove = useServerFn(deleteContract);
  const removal = useMutation({
    mutationFn: () => remove({ data: { id: c.id } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["contracts"] });
      toast.success(t("Contrat supprimé."));
    },
    onError: () => toast.error(t("Le contrat n’a pas pu être supprimé.")),
  });
  const { status, end, noticeBy } = contractDeadline(c.end_date, c.notice_days, new Date());
  const day = (d: Date) =>
    new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(d);
  const alert = status === "Préavis dépassé" || status === "Préavis à surveiller";
  return (
    <article className="legal-file" data-testid={`contract-${c.title}`}>
      <header>
        <h2>{c.title}</h2>
        <span className="status-tag" data-testid="contract-status">
          {t(status)}
        </span>
      </header>
      {editing ? (
        <ContractForm contract={c} onSaved={() => setEditing(false)} />
      ) : (
        <>
          <dl>
            <div>
              <dt>{t("Type de contrat")}</dt>
              <dd>{t(c.kind)}</dd>
            </div>
            <div>
              <dt>{t("Cocontractant")}</dt>
              <dd>{c.counterparty || t("Non renseigné")}</dd>
            </div>
            <div>
              <dt>{t("Entreprise")}</dt>
              <dd>{c.company || t("Non renseigné")}</dd>
            </div>
          </dl>
          {end && noticeBy ? (
            <div className={`legal-calendar${alert ? " contract-alert" : ""}`} data-testid="contract-deadline">
              <p>
                {t("Fin du contrat")} : <strong>{day(end)}</strong>
                {c.auto_renewal ? ` · ${t("Reconduction tacite")}` : ""}
              </p>
              <p>
                {t("Préavis à notifier au plus tard le")} : <strong>{day(noticeBy)}</strong>
              </p>
            </div>
          ) : null}
          <Button variant="link" onClick={() => setEditing(true)}>
            {t("Modifier le contrat")}
          </Button>
          <Button
            variant="link"
            disabled={removal.isPending}
            onClick={() => {
              if (window.confirm(t("Supprimer ce contrat du registre ?"))) removal.mutate();
            }}
          >
            {t("Supprimer")}
          </Button>
        </>
      )}
      <div className="legal-operations mt-3">
        <Link
          to="/contact"
          search={{
            service: "analyse-contractuelle",
            objet: `${c.kind} — ${c.title}`.slice(0, 180),
            ...(c.company ? { entreprise: c.company } : {}),
          }}
        >
          {t("Demander l’analyse de ce contrat")} <ArrowRight />
        </Link>
      </div>
    </article>
  );
}

function ContractForm({ contract: c, onSaved }: { contract: Contract | null; onSaved: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const save = useServerFn(saveContract);
  const mutation = useMutation({
    mutationFn: (f: FormData) => {
      const text = (name: string) => String(f.get(name) ?? "").trim();
      const notice = text("notice_days");
      return save({
        data: {
          id: c?.id ?? null,
          company: text("company"),
          title: text("title"),
          counterparty: text("counterparty"),
          kind: text("kind") as (typeof CONTRACT_KINDS)[number],
          start_date: text("start_date") || null,
          end_date: text("end_date") || null,
          notice_days: notice === "" ? DEFAULT_NOTICE_DAYS : Number(notice),
          auto_renewal: f.get("auto_renewal") === "on",
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["contracts"] });
      toast.success(t("Contrat enregistré."));
      onSaved();
    },
    onError: () => toast.error(t("Le contrat n’a pas pu être enregistré. Vérifiez les dates.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate(new FormData(e.currentTarget));
  };
  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="field-label">
        {t("Intitulé du contrat")}
        <input name="title" required maxLength={180} defaultValue={c?.title ?? ""} />
      </label>
      <label className="field-label">
        {t("Type de contrat")}
        <select name="kind" defaultValue={c?.kind ?? CONTRACT_KINDS[0]}>
          {CONTRACT_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(k)}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        {t("Cocontractant")}
        <input name="counterparty" maxLength={180} defaultValue={c?.counterparty ?? ""} />
      </label>
      <label className="field-label">
        {t("Entreprise")}
        <input name="company" maxLength={180} defaultValue={c?.company ?? ""} />
      </label>
      <div className="contract-form-row">
        <label className="field-label">
          {t("Date de début")}
          <input name="start_date" type="date" defaultValue={c?.start_date ?? ""} />
        </label>
        <label className="field-label">
          {t("Date de fin")}
          <input name="end_date" type="date" defaultValue={c?.end_date ?? ""} />
        </label>
      </div>
      <small className="price-note">{t("Laissez la date de fin vide si le contrat est à durée indéterminée.")}</small>
      <label className="field-label">
        {t("Préavis (jours)")}
        <input
          name="notice_days"
          type="number"
          min={0}
          max={730}
          step={1}
          defaultValue={c?.notice_days ?? DEFAULT_NOTICE_DAYS}
        />
      </label>
      <label className="contract-check">
        <input name="auto_renewal" type="checkbox" defaultChecked={c?.auto_renewal ?? false} />
        {t("Reconduction tacite")}
      </label>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Enregistrement…" : "Enregistrer le contrat")}
      </Button>
    </form>
  );
}
