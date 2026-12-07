import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { FileText, Paperclip, ShieldAlert, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/catalog";
import {
  clientCompanyChoices,
  groupEmployees,
  HR_BUCKET,
  HR_CATEGORIES,
  hrFileRefusal,
  hrOverview,
  linkedClientCompany,
} from "@/lib/hr-documents";
import { listHrEmployees, recordHrDocument, saveHrEmployee } from "@/lib/hr-documents.functions";
import { documentPath } from "@/lib/mission-exchange";
import { openPrivateFile } from "@/lib/open-private-file";

const hrOptions = () => queryOptions({ queryKey: ["hr-documents"], queryFn: () => listHrEmployees(), staleTime: 15000 });

// Internal page of the firm, in French only: employees of client companies and their HR documents.
export const Route = createFileRoute("/_authenticated/documents-rh")({
  loader: ({ context }) => context.queryClient.ensureQueryData(hrOptions()),
  head: () => ({
    ...pageHead("Documents RH des salariés", "Documents RH des salariés suivis par le cabinet, par entreprise."),
  }),
  errorComponent: HrError,
  notFoundComponent: () => (
    <SiteShell>
      <section className="section">
        <div className="container-main">Page introuvable.</div>
      </section>
    </SiteShell>
  ),
  component: HrDocuments,
});

function HrError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Les documents RH n’ont pas pu être chargés</h3>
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

type Listing = Extract<Awaited<ReturnType<typeof listHrEmployees>>, { allowed: true }>;
type Employee = Listing["employees"][number];
type Clients = Listing["clients"];

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(iso));

function HrDocuments() {
  const { data } = useSuspenseQuery(hrOptions());
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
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
  const overview = hrOverview(data.employees);
  const groups = groupEmployees(data.employees, search);
  const clients = data.clients;
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main">
          <div className="eyebrow">CABINET · RESSOURCES HUMAINES</div>
          <h1 className="page-title">Documents RH des salariés</h1>
          <p className="page-intro">
            Les salariés des entreprises suivies et leurs documents : contrats, bulletins de paie, pièces et attestations.
            Le cabinet dépose ; un salarié rattaché à l’entreprise d’un client est visible, en lecture seule, dans
            l’espace de ce client. Chaque dépôt et chaque ouverture est inscrit au journal d’audit.
          </p>
          <div className="portal-stats portal-stats-4">
            <div className="portal-stat">
              <strong>{overview.companies}</strong>
              <span>Entreprises</span>
            </div>
            <div className="portal-stat" data-testid="hr-employees">
              <strong>{overview.employees}</strong>
              <span>Salariés</span>
            </div>
            <div className="portal-stat" data-testid="hr-documents">
              <strong>{overview.documents}</strong>
              <span>Documents déposés</span>
            </div>
            <div className="portal-stat" data-testid="hr-without-contract">
              <strong>{overview.withoutContract}</strong>
              <span>Salariés sans contrat déposé</span>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <label className="field-label">
              Rechercher un salarié ou une entreprise
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={120} />
            </label>
            {adding ? null : (
              <Button onClick={() => setAdding(true)}>
                <UserRoundPlus />
                Ajouter un salarié
              </Button>
            )}
          </div>
          {adding ? (
            <div className="legal-file mt-6">
              <h2>Ajouter un salarié</h2>
              <EmployeeForm employee={null} clients={clients} onDone={() => setAdding(false)} />
            </div>
          ) : null}
          {data.employees.length === 0 ? (
            <div className="empty-state mt-6">
              <UserRoundPlus size={35} />
              <h3>Aucun salarié pour le moment</h3>
              <p>Ajoutez un salarié, puis déposez ses documents dans son dossier.</p>
            </div>
          ) : groups.length === 0 ? (
            <p className="price-note mt-6">Aucun salarié ne correspond à cette recherche.</p>
          ) : (
            groups.map((g) => (
              <section key={g.company} className="mt-10" aria-label={g.company}>
                <h2 className="text-xl">
                  {g.company} <small className="text-sm text-muted-foreground">· {g.employees.length} salarié(s)</small>
                </h2>
                {g.employees.map((e) => (
                  <EmployeeCard key={e.id} employee={e} clients={clients} />
                ))}
              </section>
            ))
          )}
          <p className="price-note mt-10">
            Fichiers privés (PDF, JPG, PNG, Word ou Excel, 10 Mo au plus). Un document déposé ne peut être ni modifié ni
            retiré. Ces données personnelles sont à traiter dans le respect des règles de protection des données.
          </p>
          <Button variant="link" asChild>
            <Link to="/tri">Retour au tri des demandes</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function EmployeeCard({ employee: e, clients }: { employee: Employee; clients: Clients }) {
  const [editing, setEditing] = useState(false);
  const open = (id: string, name: string) =>
    openPrivateFile(`/api/hr-documents/${id}`, name).catch((err: unknown) =>
      toast.error(err instanceof Error ? err.message : "Le document n’a pas pu être ouvert."),
    );
  return (
    <article className="legal-file mt-4" data-testid={`hr-employee-${e.full_name}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h3 className="text-base font-medium">{e.full_name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{e.position || "Fonction non renseignée"}</p>
          <p className="mt-1 text-xs" data-testid="hr-sharing">
            {e.client_id ? "Visible dans l’espace de l’entreprise cliente" : "Cabinet seul : aucun compte client rattaché"}
          </p>
        </div>
        <span className="status-tag shrink-0">{e.hr_documents.length} document(s)</span>
      </div>
      {e.hr_documents.length === 0 ? (
        <p className="exchange-note mt-3">Aucun document déposé.</p>
      ) : (
        <ul className="exchange-documents mt-3">
          {e.hr_documents.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => open(d.id, d.file_name)}>
                <FileText />
                <span>
                  {d.category}
                  {d.label ? ` — ${d.label}` : ""}
                </span>
              </button>
              <small className="exchange-note">
                {d.file_name} · {day(d.created_at)}
              </small>
            </li>
          ))}
        </ul>
      )}
      <DocumentUpload employeeId={e.id} />
      {editing ? (
        <EmployeeForm employee={e} clients={clients} onDone={() => setEditing(false)} />
      ) : (
        <Button variant="link" size="sm" onClick={() => setEditing(true)}>
          Corriger la fiche du salarié
        </Button>
      )}
    </article>
  );
}

/** Adds one file to an employee's folder: the category is chosen first, then the file. */
function DocumentUpload({ employeeId }: { employeeId: string }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<(typeof HR_CATEGORIES)[number]>(HR_CATEGORIES[0]);
  const [label, setLabel] = useState("");
  const record = useServerFn(recordHrDocument);
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const refusal = hrFileRefusal(file);
      if (refusal) throw new Error(refusal);
      const path = documentPath(employeeId, "rh", crypto.randomUUID(), file.name);
      const { error } = await supabase.storage.from(HR_BUCKET).upload(path, file, { contentType: file.type });
      if (error) throw new Error("Le document n’a pas pu être déposé.");
      await record({
        data: {
          employee_id: employeeId,
          category,
          label,
          file_name: file.name.slice(0, 200),
          storage_path: path,
          size_bytes: file.size,
          content_type: file.type as never,
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["hr-documents"] });
      setLabel("");
      toast.success("Document déposé.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Le document n’a pas pu être déposé."),
  });
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
      <label className="field-label">
        Catégorie
        <select value={category} onChange={(e) => setCategory(e.target.value as (typeof HR_CATEGORIES)[number])}>
          {HR_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        Précision (période, date…)
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={160} placeholder="Ex. Novembre 2026" />
      </label>
      <input
        ref={input}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx"
        aria-label="Choisir le document RH"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload.mutate(file);
        }}
      />
      <Button variant="outline" disabled={upload.isPending} onClick={() => input.current?.click()}>
        <Paperclip />
        {upload.isPending ? "Dépôt en cours…" : "Déposer un document"}
      </Button>
    </div>
  );
}

function EmployeeForm({ employee: e, clients, onDone }: { employee: Employee | null; clients: Clients; onDone: () => void }) {
  // "" means a company with no client account: the employee then stays with the firm.
  const [client, setClient] = useState(e ? linkedClientCompany(e, clients) : (clients[0]?.id ?? ""));
  const qc = useQueryClient();
  const save = useServerFn(saveHrEmployee);
  const mutation = useMutation({
    mutationFn: (f: FormData) => {
      const text = (name: string) => String(f.get(name) ?? "").trim();
      return save({
        data: {
          client_company_id: client || null,
          company: client ? "" : text("company"),
          full_name: text("full_name"),
          position: text("position"),
          ...(e ? { id: e.id } : {}),
        },
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["hr-documents"] });
      toast.success("Salarié enregistré.");
      onDone();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Enregistrement impossible."),
  });
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    mutation.mutate(new FormData(ev.currentTarget));
  };
  return (
    <form className="form-stack mt-3" onSubmit={submit}>
      <label className="field-label">
        Entreprise cliente
        <select value={client} onChange={(ev) => setClient(ev.target.value)}>
          {clientCompanyChoices(clients).map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
          <option value="">Autre entreprise (sans compte client)</option>
        </select>
      </label>
      {client ? (
        <p className="exchange-note">Le client verra ce salarié et ses documents dans son espace, sans pouvoir les modifier.</p>
      ) : (
        <label className="field-label">
          Nom de l’entreprise
          <input name="company" required maxLength={180} defaultValue={e?.company ?? ""} />
          <span className="exchange-note">Sans compte client rattaché, ce salarié reste visible du cabinet seul.</span>
        </label>
      )}
      <label className="field-label">
        Nom et prénoms du salarié
        <input name="full_name" required maxLength={180} defaultValue={e?.full_name ?? ""} />
      </label>
      <label className="field-label">
        Fonction
        <input name="position" maxLength={180} defaultValue={e?.position ?? ""} />
      </label>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Enregistrement…" : "Enregistrer le salarié"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
