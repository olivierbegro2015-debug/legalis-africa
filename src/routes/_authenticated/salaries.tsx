import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { FileText, Users } from "lucide-react";
import { toast } from "sonner";
import { CompanySwitcher, useActiveCompany } from "@/components/company-switcher";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { forCompany } from "@/lib/companies";
import { companiesOptions } from "@/lib/companies-queries";
import { groupEmployees } from "@/lib/hr-documents";
import { listMyHrEmployees } from "@/lib/hr-documents.functions";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";
import { openPrivateFile } from "@/lib/open-private-file";

const myHrOptions = () => queryOptions({ queryKey: ["hr-documents", "mine"], queryFn: () => listMyHrEmployees(), staleTime: 30000 });

// The client's read-only view of the HR documents the firm deposited for their employees.
export const Route = createFileRoute("/_authenticated/salaries")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(myHrOptions()),
      context.queryClient.ensureQueryData(companiesOptions()),
    ]),
  head: ({ match }) =>
    pageHead(
      "Salariés et documents RH",
      "Les documents RH de vos salariés déposés par le cabinet : contrats, bulletins de paie, pièces et attestations.",
      match.context.lang,
    ),
  errorComponent: HrError,
  notFoundComponent: HrError,
  component: MyHrDocuments,
});

function HrError() {
  const t = useT();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>{t("Impossible de charger vos documents RH.")}</h3>
          <Button variant="outline" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function MyHrDocuments() {
  const t = useT();
  const lang = useLang();
  const { data: all } = useSuspenseQuery(myHrOptions());
  const { active } = useActiveCompany();
  const groups = groupEmployees(forCompany(all, active));
  const open = (id: string, name: string) =>
    openPrivateFile(`/api/hr-documents/${id}`, name).catch((e: unknown) =>
      toast.error(t(e instanceof Error ? e.message : "Le document n’a pas pu être ouvert.")),
    );
  return (
    <SiteShell>
      <PageBanner
        title={t("Salariés et documents RH")}
        description={t("Les documents RH de vos salariés déposés par le cabinet : contrats, bulletins de paie, pièces et attestations.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          <CompanySwitcher />
          {groups.length === 0 ? (
            <div className="empty-state">
              <Users size={35} />
              <h3>{t("Aucun document RH n’a encore été déposé par le cabinet pour vos salariés.")}</h3>
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.company} className="mb-8" aria-label={g.company}>
                <h2 className="text-xl">{g.company}</h2>
                {g.employees.map((e) => (
                  <article className="legal-file mt-4" key={e.id} data-testid={`my-employee-${e.full_name}`}>
                    <h3 className="text-base font-medium">{e.full_name}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{e.position || t("Fonction non renseignée")}</p>
                    {e.hr_documents.length === 0 ? (
                      <p className="exchange-note mt-3">{t("Aucun document déposé.")}</p>
                    ) : (
                      <ul className="exchange-documents mt-3">
                        {e.hr_documents.map((d) => (
                          <li key={d.id}>
                            <button type="button" onClick={() => open(d.id, d.file_name)}>
                              <FileText />
                              <span>
                                {t(d.category)}
                                {d.label ? ` — ${d.label}` : ""}
                              </span>
                            </button>
                            <small className="exchange-note">
                              {d.file_name} ·{" "}
                              {new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "medium" }).format(new Date(d.created_at))}
                            </small>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </section>
            ))
          )}
          <p className="price-note mt-8">
            {t("Ces documents sont déposés par le cabinet. Seuls vous et le cabinet pouvez les ouvrir ; chaque ouverture est enregistrée.")}
          </p>
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
