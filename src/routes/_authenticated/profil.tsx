import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { profileOptions } from "@/lib/profile-queries";
import { saveProfile } from "@/lib/profile.functions";
import { pageHead } from "@/lib/catalog";
import { useActiveCompany, useSetActiveCompany } from "@/components/company-switcher";
import { companiesOptions } from "@/lib/companies-queries";
import { addCompany, removeCompany } from "@/lib/companies.functions";
export const Route = createFileRoute("/_authenticated/profil")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileOptions()),
      context.queryClient.ensureQueryData(companiesOptions()),
    ]),
  head: ({ match }) =>
    pageHead(
      "Mon profil client",
      "Vos coordonnées et votre entreprise dans votre espace LEGALIS CLIENT 360.", match.context.lang),
  component: Profile,
});
function Profile() {
  const t = useT();
  const { data: profile } = useSuspenseQuery(profileOptions());
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveProfile);
  const qc = useQueryClient();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await save({
        data: { display_name: String(f.get("name")) },
      });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success(t("Votre profil est enregistré."));
    } catch {
      toast.error(t("Impossible d’enregistrer votre profil."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteShell>
      <PageBanner
        title={t("Mon profil")}
        description={t("Les coordonnées associées à votre compte client.")}
      />
      <section className="section">
        <div className="container-main max-w-xl">
          <form onSubmit={submit} className="form-stack">
            <label className="field-label">
              {t("Votre nom")}<input name="name" required maxLength={180} defaultValue={profile.display_name} />
            </label>
            <Button type="submit" disabled={busy}>
              {t(busy ? "Enregistrement…" : "Enregistrer mon profil")}
            </Button>
          </form>
          <Companies />
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

/** The companies followed by this account: add one, choose the active one, remove one that has no record. */
function Companies() {
  const t = useT();
  const qc = useQueryClient();
  const { companies, activeId } = useActiveCompany();
  const activate = useSetActiveCompany();
  const add = useServerFn(addCompany);
  const remove = useServerFn(removeCompany);
  const refresh = () => qc.invalidateQueries({ queryKey: ["companies"] });
  const fail = (e: unknown, fallback: string) => toast.error(t(e instanceof Error ? e.message : fallback));
  const adding = useMutation({
    mutationFn: (name: string) => add({ data: { name } }),
    onSuccess: async () => {
      await refresh();
      toast.success(t("Entreprise ajoutée."));
    },
    onError: (e) => fail(e, "L’entreprise n’a pas pu être enregistrée."),
  });
  const removing = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      toast.success(t("Entreprise retirée."));
    },
    onError: (e) => fail(e, "L’entreprise n’a pas pu être enregistrée."),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get("company") ?? "").trim();
    if (name) adding.mutate(name, { onSuccess: () => form.reset() });
  };
  return (
    <section className="company-list" aria-labelledby="mes-entreprises">
      <h2 id="mes-entreprises">{t("Mes entreprises")}</h2>
      <p className="price-note">
        {t("L’entreprise active filtre votre tableau de bord, vos contrats, vos décisions, votre suivi fiscal et votre dossier juridique, et préremplit vos nouvelles saisies.")}{" "}
        {t("Les éléments sans entreprise restent toujours visibles.")}
      </p>
      {companies.length === 0 ? (
        <p className="price-note">{t("Aucune entreprise enregistrée pour le moment.")}</p>
      ) : (
        <ul>
          {companies.map((c) => (
            <li key={c.id} data-active={c.id === activeId} data-testid={`company-${c.name}`}>
              <strong>{c.name}</strong>
              {c.id === activeId ? (
                <span className="status-tag">{t("Active")}</span>
              ) : companies.length > 1 ? (
                <Button variant="outline" size="sm" disabled={activate.isPending} onClick={() => activate.mutate(c.id)}>
                  {t("Activer")}
                </Button>
              ) : (
                <span />
              )}
              <Button variant="ghost" size="sm" disabled={removing.isPending} onClick={() => removing.mutate(c.id)}>
                {t("Retirer")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {companies.length > 1 ? (
        activeId ? (
          <Button variant="link" onClick={() => activate.mutate(null)}>
            {t("Tout afficher")}
          </Button>
        ) : (
          <p className="price-note">{t("Toutes mes entreprises sont affichées.")}</p>
        )
      ) : null}
      <form className="company-add" onSubmit={submit}>
        <label className="field-label">
          {t("Nom de l’entreprise")}
          <input name="company" required maxLength={180} />
        </label>
        <Button type="submit" variant="outline" disabled={adding.isPending}>
          {t("Ajouter")}
        </Button>
      </form>
    </section>
  );
}
