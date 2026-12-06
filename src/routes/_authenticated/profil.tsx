import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { profileOptions } from "@/lib/profile-queries";
import { saveProfile } from "@/lib/profile.functions";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/_authenticated/profil")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileOptions()),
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
        data: { display_name: String(f.get("name")), company: String(f.get("company")) },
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
            <label className="field-label">
              {t("Votre entreprise")}<input name="company" required maxLength={180} defaultValue={profile.company} />
            </label>
            <Button type="submit" disabled={busy}>
              {t(busy ? "Enregistrement…" : "Enregistrer mon profil")}
            </Button>
            <Button variant="link" asChild>
              <Link to="/espace-client">{t("Retour à mon espace")}</Link>
            </Button>
          </form>
        </div>
      </section>
    </SiteShell>
  );
}
