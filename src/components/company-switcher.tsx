import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { toast } from "sonner";
import { activeCompanyName, type CompanyList } from "@/lib/companies";
import { companiesOptions } from "@/lib/companies-queries";
import { setActiveCompany } from "@/lib/companies.functions";
import { useT } from "@/lib/i18n-context";

/** The account's companies and the name of the active one ("" when every company is shown). */
export function useActiveCompany() {
  const { data } = useSuspenseQuery(companiesOptions());
  return { ...data, active: activeCompanyName(data) };
}

/** Saves the active company; the choice follows the account on every page and device. */
export function useSetActiveCompany() {
  const t = useT();
  const qc = useQueryClient();
  const save = useServerFn(setActiveCompany);
  return useMutation({
    mutationFn: (id: string | null) => save({ data: { id } }),
    onMutate: (id) => {
      const key = companiesOptions().queryKey;
      const before = qc.getQueryData<CompanyList>(key);
      if (before) qc.setQueryData<CompanyList>(key, { ...before, activeId: id });
      return { before };
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.before) qc.setQueryData(companiesOptions().queryKey, ctx.before);
      toast.error(t("Le changement d’entreprise n’a pas pu être enregistré."));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["companies"] }),
  });
}

/** Shown on each client page once the account follows more than one company. */
export function CompanySwitcher() {
  const t = useT();
  const { companies, activeId } = useActiveCompany();
  const change = useSetActiveCompany();
  if (companies.length < 2) return null;
  return (
    <div className="company-switcher" data-testid="company-switcher">
      <Building2 aria-hidden="true" />
      <label>
        <span>{t("Entreprise active")}</span>
        <select value={activeId ?? ""} onChange={(e) => change.mutate(e.target.value || null)}>
          <option value="">{t("Toutes mes entreprises")}</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <Link to="/profil">{t("Gérer mes entreprises")}</Link>
    </div>
  );
}
