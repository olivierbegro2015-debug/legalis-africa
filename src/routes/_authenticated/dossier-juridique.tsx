import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";
import { annualMeeting, LEGAL_FORMS, LEGAL_OPERATIONS } from "@/lib/legal-file";
import { legalFilesOptions } from "@/lib/legal-file-queries";
import { saveLegalFile } from "@/lib/legal-file.functions";
import { CompanySwitcher, useActiveCompany } from "@/components/company-switcher";
import { forCompany } from "@/lib/companies";
import { companiesOptions } from "@/lib/companies-queries";

export const Route = createFileRoute("/_authenticated/dossier-juridique")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(legalFilesOptions()),
      context.queryClient.ensureQueryData(companiesOptions()),
    ]),
  head: ({ match }) =>
    pageHead(
      "Dossier juridique",
      "Le dossier juridique permanent de vos entreprises dans votre espace LEGALIS CLIENT 360.",
      match.context.lang,
    ),
  component: LegalFiles,
});

type LegalFile = Awaited<ReturnType<typeof import("@/lib/legal-file.functions").listLegalFiles>>[number];

function LegalFiles() {
  const t = useT();
  const { data: allFiles } = useSuspenseQuery(legalFilesOptions());
  const { active } = useActiveCompany();
  const files = forCompany(allFiles, active);
  const [adding, setAdding] = useState(files.length === 0);
  return (
    <SiteShell>
      <PageBanner
        title={t("Dossier juridique")}
        description={t("La fiche permanente de chaque entreprise, son calendrier annuel et vos opérations de droit des sociétés.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          <CompanySwitcher />
          {files.map((f) => (
            <LegalFileCard key={f.id} file={f} />
          ))}
          {adding ? (
            <div className="legal-file">
              <h2>{t("Ajouter une entreprise")}</h2>
              <LegalFileForm key={active} file={null} onSaved={() => setAdding(false)} />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t("Ajouter une entreprise")}
            </Button>
          )}
          <p className="price-note mt-8">
            {t("Ces informations aident le cabinet à préparer vos dossiers. Elles ne remplacent ni vos registres légaux ni les formalités officielles.")}
          </p>
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function LegalFileCard({ file }: { file: LegalFile }) {
  const t = useT();
  const lang = useLang();
  const [editing, setEditing] = useState(false);
  const meeting = annualMeeting(file.legal_form, file.fiscal_year_end_month, new Date());
  const day = (d: Date) =>
    new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(d);
  return (
    <article className="legal-file" data-testid={`legal-file-${file.company}`}>
      <header>
        <h2>{file.company}</h2>
        <span className="status-tag">{t(file.legal_form)}</span>
      </header>
      {editing ? (
        <LegalFileForm file={file} onSaved={() => setEditing(false)} />
      ) : (
        <>
          <dl>
            <div>
              <dt>{t("Capital social")}</dt>
              <dd>
                {file.share_capital === null
                  ? t("Non renseigné")
                  : `${new Intl.NumberFormat(localeOf(lang)).format(file.share_capital)} FCFA`}
              </dd>
            </div>
            <div>
              <dt>{t("Numéro RCCM")}</dt>
              <dd>{file.rccm || t("Non renseigné")}</dd>
            </div>
            <div>
              <dt>{t("Dirigeant")}</dt>
              <dd>{file.manager || t("Non renseigné")}</dd>
            </div>
          </dl>
          <Button variant="link" onClick={() => setEditing(true)}>
            {t("Modifier la fiche")}
          </Button>
        </>
      )}
      {meeting ? (
        <div className="legal-calendar" data-testid="legal-calendar">
          <h3>{t("Calendrier juridique annuel")}</h3>
          <p>
            {t("Clôture de l’exercice")} : <strong>{day(meeting.closing)}</strong>
          </p>
          <p>
            {t("Assemblée annuelle d’approbation des comptes, au plus tard le")} :{" "}
            <strong>{day(meeting.deadline)}</strong>
          </p>
          <small>
            {t("Repère indicatif : six mois après la clôture, en droit OHADA. Le cabinet confirme l’échéance selon votre forme sociale et vos statuts.")}
          </small>
        </div>
      ) : null}
      <h3>{t("Demander une opération")}</h3>
      <div className="legal-operations">
        {LEGAL_OPERATIONS.map((o) => (
          <Link
            key={o}
            to="/contact"
            search={{ service: "gouvernance-ohada", objet: o, entreprise: file.company }}
          >
            {t(o)} <ArrowRight />
          </Link>
        ))}
      </div>
    </article>
  );
}

function LegalFileForm({ file, onSaved }: { file: LegalFile | null; onSaved: () => void }) {
  const t = useT();
  const lang = useLang();
  const qc = useQueryClient();
  const save = useServerFn(saveLegalFile);
  const { active } = useActiveCompany();
  const mutation = useMutation({
    mutationFn: (f: FormData) => {
      const capital = String(f.get("share_capital") ?? "").trim();
      return save({
        data: {
          id: file?.id ?? null,
          company: String(f.get("company")),
          legal_form: String(f.get("legal_form")) as (typeof LEGAL_FORMS)[number],
          share_capital: capital === "" ? null : Number(capital),
          rccm: String(f.get("rccm")),
          manager: String(f.get("manager")),
          fiscal_year_end_month: Number(f.get("fiscal_year_end_month")),
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["legal-files"] });
      toast.success(t("Fiche juridique enregistrée."));
      onSaved();
    },
    onError: (e) =>
      toast.error(t(e instanceof Error ? e.message : "La fiche juridique n’a pas pu être enregistrée.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate(new FormData(e.currentTarget));
  };
  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="field-label">
        {t("Entreprise")}
        <input name="company" required maxLength={180} defaultValue={file?.company ?? active} />
      </label>
      <label className="field-label">
        {t("Forme juridique")}
        <select name="legal_form" defaultValue={file?.legal_form ?? LEGAL_FORMS[0]}>
          {LEGAL_FORMS.map((f) => (
            <option key={f} value={f}>
              {t(f)}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        {t("Capital social (FCFA)")}
        <input
          name="share_capital"
          type="number"
          min={0}
          step={1}
          defaultValue={file?.share_capital ?? ""}
        />
      </label>
      <label className="field-label">
        {t("Numéro RCCM")}
        <input name="rccm" maxLength={80} defaultValue={file?.rccm ?? ""} />
      </label>
      <label className="field-label">
        {t("Dirigeant")}
        <input name="manager" maxLength={180} defaultValue={file?.manager ?? ""} />
      </label>
      <label className="field-label">
        {t("Mois de clôture de l’exercice")}
        <select name="fiscal_year_end_month" defaultValue={file?.fiscal_year_end_month ?? 12}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i + 1}>
              {new Intl.DateTimeFormat(localeOf(lang), { month: "long", timeZone: "UTC" }).format(
                new Date(Date.UTC(2024, i, 1)),
              )}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Enregistrement…" : "Enregistrer la fiche")}
      </Button>
    </form>
  );
}
