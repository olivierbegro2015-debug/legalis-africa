import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CompanySwitcher, useActiveCompany } from "@/components/company-switcher";
import { forCompany } from "@/lib/companies";
import { companiesOptions } from "@/lib/companies-queries";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, FileText, Paperclip, PenLine, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";
import { CONTRACT_TEMPLATES } from "@/lib/contract-templates";
import {
  CONTRACT_KINDS,
  contractDeadline,
  DEFAULT_NOTICE_DAYS,
  SIGNED_COPY_BUCKET,
  signatureRefusal,
  signedCopyRefusal,
} from "@/lib/contracts";
import { documentPath } from "@/lib/mission-exchange";
import { openPrivateFile } from "@/lib/open-private-file";
import { contractsOptions } from "@/lib/contracts-queries";
import { deleteContract, recordSignedCopy, saveContract, signContractDocument } from "@/lib/contracts.functions";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";

export const Route = createFileRoute("/_authenticated/contrats")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(contractsOptions()),
      context.queryClient.ensureQueryData(companiesOptions()),
    ]),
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
type Preset = { kind: (typeof CONTRACT_KINDS)[number]; title: string };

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
  const { data: allContracts } = useSuspenseQuery(contractsOptions());
  const { active } = useActiveCompany();
  const contracts = forCompany(allContracts, active);
  const [adding, setAdding] = useState(contracts.length === 0);
  // Starting from a model opens the form with the model's type and title already filled in.
  const [preset, setPreset] = useState<Preset | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const startFromTemplate = (p: Preset) => {
    setPreset(p);
    setAdding(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  return (
    <SiteShell>
      <PageBanner
        title={t("Registre des contrats")}
        description={t("Vos contrats, leurs échéances et leurs préavis, avec la demande d’analyse par le cabinet.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          <CompanySwitcher />
          {contracts.map((c) => (
            <ContractCard key={c.id} contract={c} />
          ))}
          {adding ? (
            <div className="legal-file" ref={formRef}>
              <h2>{t("Ajouter un contrat")}</h2>
              <ContractForm
                key={`${preset?.title ?? "blank"}-${active}`}
                contract={null}
                preset={preset}
                onSaved={() => {
                  setAdding(false);
                  setPreset(null);
                }}
              />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t("Ajouter un contrat")}
            </Button>
          )}
          <h2 className="mt-10 text-xl">{t("Modèles de contrats")}</h2>
          <p className="price-note mb-4">
            {t("Trames indicatives des clauses à prévoir. Elles ne constituent pas un contrat : le cabinet rédige et valide le texte adapté à votre situation.")}
          </p>
          {CONTRACT_TEMPLATES.map((m) => (
            <details className="contract-template" key={m.title} data-testid={`template-${m.title}`}>
              <summary>{t(m.title)}</summary>
              <h3>{t("Clauses à prévoir")}</h3>
              <ul>
                {m.clauses.map((c) => (
                  <li key={c}>{t(c)}</li>
                ))}
              </ul>
              <div className="contract-template-actions">
                <Button variant="outline" onClick={() => startFromTemplate({ kind: m.kind, title: m.title })}>
                  {t("Utiliser ce modèle")}
                </Button>
                <Button variant="link" asChild>
                  <Link
                    to="/contact"
                    search={{ service: "analyse-contractuelle", objet: `Rédaction — ${m.title}` }}
                  >
                    {t("Demander la rédaction au cabinet")}
                  </Link>
                </Button>
              </div>
            </details>
          ))}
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
          {c.contract_documents.length === 0 ? (
            <Button
              variant="link"
              disabled={removal.isPending}
              onClick={() => {
                if (window.confirm(t("Supprimer ce contrat du registre ?"))) removal.mutate();
              }}
            >
              {t("Supprimer")}
            </Button>
          ) : null}
        </>
      )}
      <SignedCopies contract={c} />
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

/** Signed copies of one contract: private files, added once and never changed or removed. */
function SignedCopies({ contract: c }: { contract: Contract }) {
  const t = useT();
  const lang = useLang();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const record = useServerFn(recordSignedCopy);
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const refusal = signedCopyRefusal(file);
      if (refusal) throw new Error(refusal);
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Votre session a expiré. Reconnectez-vous.");
      const path = documentPath(auth.user.id, c.id, crypto.randomUUID(), file.name);
      const { error } = await supabase.storage
        .from(SIGNED_COPY_BUCKET)
        .upload(path, file, { contentType: file.type });
      if (error) throw new Error("Le contrat signé n’a pas pu être déposé.");
      await record({
        data: {
          contract_id: c.id,
          file_name: file.name.slice(0, 200),
          storage_path: path,
          size_bytes: file.size,
          content_type: file.type as never,
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["contracts"] });
      toast.success(t("Contrat signé déposé."));
    },
    onError: (e) =>
      toast.error(t(e instanceof Error ? e.message : "Le contrat signé n’a pas pu être déposé.")),
  });
  const open = (id: string, name: string) =>
    openPrivateFile(`/api/contract-documents/${id}`, name).catch((e: unknown) =>
      toast.error(t(e instanceof Error ? e.message : "Le document n’a pas pu être ouvert.")),
    );
  return (
    <div className="contract-signed" data-testid="contract-signed">
      <h3>{t("Contrat signé")}</h3>
      {c.contract_documents.length === 0 ? (
        <p className="exchange-note">{t("Aucun contrat signé déposé.")}</p>
      ) : (
        <ul className="exchange-documents">
          {c.contract_documents.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => open(d.id, d.file_name)}>
                <FileText />
                <span>{d.file_name}</span>
              </button>
              <small className="exchange-note">
                {new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "short" }).format(new Date(d.created_at))}
              </small>
              {d.contract_signatures.length > 0 ? (
                d.contract_signatures.map((s) => (
                  <p className="contract-signature" key={s.signed_at} data-testid="contract-signature">
                    {t("Signé électroniquement par")} <strong>{s.signer_name}</strong>
                    {s.signer_capacity ? ` (${s.signer_capacity})` : ""} ·{" "}
                    {new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeStyle: "short" }).format(
                      new Date(s.signed_at),
                    )}
                    <small>
                      {t("Empreinte du document")} : <code>{s.document_sha256}</code>
                    </small>
                  </p>
                ))
              ) : (
                <SignDocument documentId={d.id} fileName={d.file_name} onOpen={() => open(d.id, d.file_name)} />
              )}
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png"
        aria-label={t("Choisir le contrat signé")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload.mutate(file);
        }}
      />
      <Button variant="outline" size="sm" disabled={upload.isPending} onClick={() => input.current?.click()}>
        <Paperclip />
        {t(upload.isPending ? "Dépôt en cours…" : "Déposer le contrat signé")}
      </Button>
      <p className="exchange-note">
        {t("Fichier privé (PDF, JPG ou PNG, 10 Mo au plus) : seuls vous et le cabinet pouvez l’ouvrir. Un dépôt ne peut pas être retiré, et le contrat reste alors au registre.")}
      </p>
    </div>
  );
}

/**
 * Simple electronic signature of one deposited document. Nothing is signed in one click: the client names
 * themselves and ticks both statements, then a second screen asks to confirm the irreversible signature.
 */
function SignDocument({ documentId, fileName, onOpen }: { documentId: string; fileName: string; onOpen: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState("");
  const [read, setRead] = useState(false);
  const [consent, setConsent] = useState(false);
  const sign = useServerFn(signContractDocument);
  const refusal = signatureRefusal({ name, read, consent });
  const signing = useMutation({
    mutationFn: () =>
      sign({ data: { document_id: documentId, signer_name: name, signer_capacity: capacity, read, consent } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["contracts"] });
      setOpenDialog(false);
      toast.success(t("Document signé électroniquement."));
    },
    onError: (e) => {
      const known = ["Ce document est déjà signé.", "Le document n’a pas pu être signé."];
      toast.error(t(e instanceof Error && known.includes(e.message) ? e.message : known[1]!));
    },
  });
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setStep("form");
          setRead(false);
          setConsent(false);
          setOpenDialog(true);
        }}
      >
        <PenLine />
        {t("Signer électroniquement")}
      </Button>
      <Dialog open={openDialog} onOpenChange={(o) => !signing.isPending && setOpenDialog(o)}>
        <DialogContent data-testid="sign-dialog">
          <DialogHeader>
            <DialogTitle>
              {t(step === "form" ? "Signature électronique du document" : "Confirmer la signature")}
            </DialogTitle>
            <DialogDescription className="break-all">{fileName}</DialogDescription>
          </DialogHeader>
          {step === "form" ? (
            <div className="grid gap-3 text-sm">
              <Button variant="outline" size="sm" className="justify-self-start" onClick={onOpen}>
                <FileText />
                {t("Ouvrir le document")}
              </Button>
              <label className="grid gap-1">
                {t("Nom et prénom du signataire")}
                <input
                  className="rounded-md border border-input bg-background px-3 py-2"
                  value={name}
                  maxLength={120}
                  autoComplete="name"
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="grid gap-1">
                {t("Qualité (gérant, directeur…)")}
                <input
                  className="rounded-md border border-input bg-background px-3 py-2"
                  value={capacity}
                  maxLength={120}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </label>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={read} onChange={(e) => setRead(e.target.checked)} />
                <span>{t("J’ai lu ce document en entier.")}</span>
              </label>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  {t("Je consens à signer ce document par voie électronique et je reconnais que cette signature m’engage.")}
                </span>
              </label>
              <p className="exchange-note">
                {t("Signature électronique simple : elle enregistre votre nom, la date et l’empreinte du fichier. Elle n’est pas certifiée par un prestataire agréé et n’engage que vous, pas votre cocontractant.")}
              </p>
              {refusal ? <p className="exchange-note">{t(refusal)}</p> : null}
            </div>
          ) : (
            <p className="text-sm" data-testid="sign-confirm">
              <strong>{name.trim()}</strong>
              {capacity.trim() ? ` (${capacity.trim()})` : ""} —{" "}
              {t("Vous êtes sur le point de signer ce document. Cette signature est définitive : elle ne peut être ni modifiée ni retirée.")}
            </p>
          )}
          <DialogFooter>
            {step === "form" ? (
              <>
                <Button variant="outline" onClick={() => setOpenDialog(false)}>
                  {t("Annuler")}
                </Button>
                <Button disabled={refusal !== null} onClick={() => setStep("confirm")}>
                  {t("Continuer")}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" disabled={signing.isPending} onClick={() => setStep("form")}>
                  {t("Revenir")}
                </Button>
                <Button disabled={signing.isPending} onClick={() => signing.mutate()}>
                  {t(signing.isPending ? "Signature en cours…" : "Confirmer et signer")}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ContractForm({
  contract: c,
  preset = null,
  onSaved,
}: {
  contract: Contract | null;
  preset?: Preset | null;
  onSaved: () => void;
}) {
  const t = useT();
  const { active } = useActiveCompany();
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
        <input name="title" required maxLength={180} defaultValue={c?.title ?? preset?.title ?? ""} />
      </label>
      <label className="field-label">
        {t("Type de contrat")}
        <select name="kind" defaultValue={c?.kind ?? preset?.kind ?? CONTRACT_KINDS[0]}>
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
        <input name="company" maxLength={180} defaultValue={c?.company ?? active} />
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
