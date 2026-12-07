import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead, services } from "@/lib/catalog";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";
import { PARTNER_ACTIVITIES, partnerAccess, referralCounts } from "@/lib/partners";
import { partnerSpaceOptions } from "@/lib/partners-queries";
import { applyAsPartner, createReferral } from "@/lib/partners.functions";

export const Route = createFileRoute("/_authenticated/espace-partenaire")({
  loader: ({ context }) => context.queryClient.ensureQueryData(partnerSpaceOptions()),
  head: ({ match }) =>
    pageHead(
      "Mon espace partenaire",
      "Votre accès partenaire LEGALIS AFRICA et le suivi de vos recommandations.",
      match.context.lang,
    ),
  component: PartnerSpace,
});

function PartnerSpace() {
  const t = useT();
  const lang = useLang();
  const { data } = useSuspenseQuery(partnerSpaceOptions());
  const access = partnerAccess(data.application);
  const counts = referralCounts(data.referrals);
  const day = (iso: string) => new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long" }).format(new Date(iso));
  return (
    <SiteShell>
      <PageBanner
        title={t("Mon espace partenaire")}
        description={t("Votre accès partenaire et le suivi de vos recommandations.")}
      />
      <section className="section">
        <div className="container-main max-w-3xl">
          {access === "aucune demande" ? (
            <div className="legal-file">
              <h2>{t("Demander l’accès partenaire")}</h2>
              <ApplicationForm />
            </div>
          ) : (
            <article className="legal-file" data-testid="partner-application">
              <header>
                <h2>{data.application?.organisation}</h2>
                <span className="status-tag">{t(`Demande ${access}`)}</span>
              </header>
              <p>
                {t(
                  access === "acceptée"
                    ? "Le cabinet a accepté votre demande. Vous pouvez recommander une entreprise."
                    : access === "refusée"
                      ? "Le cabinet n’a pas donné suite à votre demande. Vous pouvez lui écrire depuis la page Contact."
                      : "Votre demande est enregistrée. Le cabinet l’étudie et vous répondra ici.",
                )}
              </p>
            </article>
          )}
          {access === "acceptée" ? (
            <>
              <div className="legal-file">
                <dl data-testid="partner-counts">
                  <div>
                    <dt>{t("Recommandations")}</dt>
                    <dd>{counts.total}</dd>
                  </div>
                  <div>
                    <dt>{t("En cours de suivi")}</dt>
                    <dd>{counts.open}</dd>
                  </div>
                  <div>
                    <dt>{t("Devenues clientes")}</dt>
                    <dd>{counts.converted}</dd>
                  </div>
                </dl>
              </div>
              <div className="legal-file">
                <h2>{t("Recommander une entreprise")}</h2>
                <ReferralForm />
              </div>
              {data.referrals.map((r) => (
                <article key={r.id} className="legal-file" data-testid={`referral-${r.company}`}>
                  <header>
                    <h2>{r.company}</h2>
                    <span className="status-tag">{t(`Recommandation ${r.status}`)}</span>
                  </header>
                  <p>
                    {r.contact_name} · {t("Transmise le")} {day(r.created_at)}
                  </p>
                  <p>{r.need}</p>
                </article>
              ))}
              <p className="price-note mt-8">
                {t("Le cabinet contacte lui-même l’entreprise recommandée. Vous voyez l’état de la recommandation, jamais le dossier du client.")}
              </p>
            </>
          ) : null}
          <Button variant="link" asChild>
            <Link to="/espace-client">{t("Retour à mon espace")}</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function ApplicationForm() {
  const t = useT();
  const qc = useQueryClient();
  const apply = useServerFn(applyAsPartner);
  const mutation = useMutation({
    mutationFn: (f: FormData) =>
      apply({
        data: {
          organisation: String(f.get("organisation")),
          activity: String(f.get("activity")) as (typeof PARTNER_ACTIVITIES)[number],
          contact_name: String(f.get("contact_name")),
          phone: String(f.get("phone")),
          country: String(f.get("country")),
          message: String(f.get("message")),
        },
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["partners"] });
      toast.success(t("Votre demande de partenariat est enregistrée."));
    },
    onError: (e) =>
      toast.error(t(e instanceof Error ? e.message : "Votre demande de partenariat n’a pas pu être enregistrée.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate(new FormData(e.currentTarget));
  };
  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="field-label">
        {t("Organisme")}
        <input name="organisation" required maxLength={180} />
      </label>
      <label className="field-label">
        {t("Activité")}
        <select name="activity" defaultValue={PARTNER_ACTIVITIES[0]}>
          {PARTNER_ACTIVITIES.map((a) => (
            <option key={a} value={a}>
              {t(a)}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        {t("Votre nom et votre fonction")}
        <input name="contact_name" required maxLength={180} />
      </label>
      <label className="field-label">
        {t("Téléphone")}
        <input name="phone" type="tel" maxLength={40} />
      </label>
      <label className="field-label">
        {t("Pays")}
        <input name="country" maxLength={80} />
      </label>
      <label className="field-label">
        {t("Votre projet de partenariat (facultatif)")}
        <textarea name="message" maxLength={2000} />
      </label>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Enregistrement…" : "Envoyer ma demande")}
      </Button>
    </form>
  );
}

function ReferralForm() {
  const t = useT();
  const qc = useQueryClient();
  const create = useServerFn(createReferral);
  const mutation = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const f = new FormData(form);
      await create({
        data: {
          company: String(f.get("company")),
          contact_name: String(f.get("contact_name")),
          contact_phone: String(f.get("contact_phone")),
          contact_email: String(f.get("contact_email")).trim(),
          need: String(f.get("need")),
          service_slug: String(f.get("service_slug")),
          consent: true,
        },
      });
      form.reset();
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["partners"] });
      toast.success(t("Recommandation transmise au cabinet."));
    },
    onError: (e) =>
      toast.error(t(e instanceof Error ? e.message : "La recommandation n’a pas pu être enregistrée.")),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!String(f.get("contact_phone")).trim() && !String(f.get("contact_email")).trim()) {
      toast.error(t("Indiquez un téléphone ou un e-mail pour joindre l’entreprise."));
      return;
    }
    mutation.mutate(e.currentTarget);
  };
  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="field-label">
        {t("Entreprise recommandée")}
        <input name="company" required maxLength={180} />
      </label>
      <label className="field-label">
        {t("Personne à contacter")}
        <input name="contact_name" required maxLength={180} />
      </label>
      <label className="field-label">
        {t("Téléphone de la personne")}
        <input name="contact_phone" type="tel" maxLength={40} />
      </label>
      <label className="field-label">
        {t("E-mail de la personne")}
        <input name="contact_email" type="email" maxLength={254} />
      </label>
      <label className="field-label">
        {t("Prestation pressentie (facultatif)")}
        <select name="service_slug" defaultValue="">
          <option value="">{t("À déterminer par le cabinet")}</option>
          {services.map((s) => (
            <option key={s.slug} value={s.slug}>
              {t(s.title)}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        {t("Besoin de l’entreprise")}
        <textarea name="need" required minLength={10} maxLength={2000} />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>{t("Je confirme que cette personne a accepté que ses coordonnées soient transmises à LEGALIS AFRICA pour être contactée.")}</span>
      </label>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Enregistrement…" : "Transmettre la recommandation")}
      </Button>
    </form>
  );
}
