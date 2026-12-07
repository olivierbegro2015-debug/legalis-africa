import { activeCompanyName } from "@/lib/companies";
import { listCompanies } from "@/lib/companies.functions";
import { MEETING_MODES, meetingWish } from "@/lib/mission-rules";
import { useT } from "@/lib/i18n-context";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { services, pageHead } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";
import { createMission } from "@/lib/missions.functions";
export const Route = createFileRoute("/contact")({
  // `objet` and `entreprise` prefill the request when it is started from a company's legal file.
  validateSearch: z.object({
    service: z.string().optional(),
    objet: z.string().max(180).optional(),
    entreprise: z.string().max(180).optional(),
  }),
  head: ({ match }) =>
    pageHead(
      "Contact et demande de mission",
      "Décrivez votre besoin au cabinet LEGALIS AFRICA et demandez une consultation ou une mission d’accompagnement.", match.context.lang),
  component: Contact,
});
/** What a signed-out visitor typed, kept in this browser tab only until they come back signed in. */
const DRAFT_KEY = "legalis-contact-draft";
const DRAFT_FIELDS = ["title", "company", "description", "preferred_slot", "meeting_mode"] as const;
function Contact() {
  const t = useT();
  const { service, objet, entreprise } = Route.useSearch();
  const [selected, setSelected] = useState(service || "consultation-juridique");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const create = useServerFn(createMission);
  const loadCompanies = useServerFn(listCompanies);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  // Back from sign-in: put the visitor's text back so nothing has to be typed again.
  useEffect(() => {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    const form = formRef.current;
    if (!raw || !form) return;
    try {
      const draft = JSON.parse(raw) as Record<string, unknown>;
      for (const name of DRAFT_FIELDS) {
        const field = form.elements.namedItem(name);
        const value = draft[name];
        if (
          typeof value === "string" &&
          (field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement ||
            field instanceof HTMLSelectElement)
        )
          field.value = value;
      }
      const wanted = draft["service"];
      if (typeof wanted === "string" && wanted) setSelected(wanted);
    } catch {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  }, []);
  // A signed-in client starts from their active company (or their only one); what is already typed is kept.
  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      try {
        const list = await loadCompanies();
        const name = activeCompanyName(list) || (list.companies.length === 1 ? (list.companies[0]?.name ?? "") : "");
        const field = formRef.current?.elements.namedItem("company");
        if (name && field instanceof HTMLInputElement && !field.value) field.value = name;
      } catch {
        // The company can still be typed by hand.
      }
    })();
  }, [loadCompanies]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const f = new FormData(form);
      if (!user) {
        const draft: Record<string, string> = { service: selected };
        for (const name of DRAFT_FIELDS) draft[name] = String(f.get(name) ?? "");
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        setNeedsAuth(true);
        return;
      }
      const wished = String(f.get("preferred_slot") ?? "");
      const slot = meetingWish(wished, new Date());
      if (wished && !slot) {
        toast.error(t("Choisissez un créneau à venir."));
        return;
      }
      await create({
        data: {
          service_slug: selected,
          title: String(f.get("title")),
          company: String(f.get("company")),
          description: String(f.get("description")),
          preferred_slot: slot,
          meeting_mode: slot ? (String(f.get("meeting_mode")) as (typeof MEETING_MODES)[number]) : null,
        },
      });
      await qc.invalidateQueries({ queryKey: ["missions"] });
      sessionStorage.removeItem(DRAFT_KEY);
      setNeedsAuth(false);
      setDone(true);
    } catch {
      toast.error(t("Impossible d’enregistrer votre demande. Veuillez réessayer."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteShell>
      <PageBanner
        title={t("Parlons de votre besoin")}
        description={t("Une consultation, un projet ou une mission à confier. Donnez-nous les premiers éléments pour préparer votre accompagnement.")}
      />
      <section className="section">
        <div className="container-main content-columns">
          <div>
            {done ? (
              <div className="empty-state">
                <CheckCircle2 size={35} />
                <h2>{t("Votre demande est enregistrée")}</h2>
                <p>
                  {t("Elle est à qualifier par le cabinet. Aucun paiement ni engagement contractuel n’a été effectué.")}</p>
                <Button onClick={() => navigate({ to: "/espace-client" })}>
                  {t("Retrouver ma demande")}{" "}<ArrowRight />
                </Button>
              </div>
            ) : (
              <form className="form-stack" onSubmit={submit} ref={formRef}>
                <label className="field-label">
                  {t("Prestation")}<select value={selected} onChange={(e) => setSelected(e.target.value)}>
                    {!services.some((s) => s.slug === selected) && (
                      <option value={selected}>{t(selected)}</option>
                    )}
                    {services.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {t(s.title)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  {t("Objet de la demande")}<input
                    required
                    minLength={3}
                    maxLength={180}
                    name="title"
                    defaultValue={objet ?? ""}
                    placeholder={t("Ex. Revue d’un contrat commercial")}
                  />
                </label>
                <label className="field-label">
                  {t("Entreprise")}<input
                    required
                    name="company"
                    maxLength={180}
                    defaultValue={entreprise ?? ""}
                    placeholder={t("Nom de votre entreprise")}
                  />
                </label>
                <label className="field-label">
                  {t("Votre besoin")}<textarea
                    required
                    minLength={10}
                    maxLength={5000}
                    name="description"
                    placeholder={t("Présentez le contexte, votre objectif et le pays concerné. Ne transmettez pas de données sensibles à ce stade.")}
                  />
                </label>
                <fieldset className="form-stack">
                  <legend className="field-label">
                    {t("Échange à distance souhaité (facultatif)")}
                  </legend>
                  <label className="field-label">
                    {t("Créneau souhaité")}
                    <input type="datetime-local" name="preferred_slot" />
                  </label>
                  <label className="field-label">
                    {t("Mode")}
                    <select name="meeting_mode" defaultValue={MEETING_MODES[0]}>
                      {MEETING_MODES.map((m) => (
                        <option key={m} value={m}>
                          {t(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-xs text-muted-foreground">
                    {t("Tout se fait en ligne. Le cabinet vous confirme le rendez-vous par message dans votre espace client.")}
                  </p>
                </fieldset>
                <label className="flex items-start gap-2 text-xs text-muted-foreground">
                  <input required type="checkbox" className="mt-1" />
                  <span>
                    {t("J’ai pris connaissance des")}{" "}
                    <Link to="/confidentialite" className="underline">
                      {t("informations de confidentialité")}</Link>{" "}
                    {t("et souhaite que le cabinet examine ma demande.")}</span>
                </label>
                {needsAuth && (
                  <div className="notice" role="alert" data-testid="contact-needs-auth">
                    <strong>{t("Connectez-vous pour enregistrer votre demande.")}</strong>
                    <p className="mb-2">
                      {t("Votre compte permet de retrouver votre demande dans votre espace privé.")}{" "}
                      {t("Votre texte est conservé sur cet appareil le temps de vous connecter.")}</p>
                    <Button variant="outline" asChild>
                      <Link to="/auth" search={{ retour: "/contact" }}>{t("Se connecter ou créer un compte")}</Link>
                    </Button>
                  </div>
                )}
                <Button disabled={busy} type="submit" size="lg">
                  {t(busy ? "Enregistrement…" : "Envoyer ma demande")}
                  <ArrowRight />
                </Button>
              </form>
            )}
          </div>
          <aside className="prose">
            <div className="eyebrow">{t("UN PREMIER ÉCHANGE")}</div>
            <h2>{t("Votre mission commence par l’écoute.")}</h2>
            <p>
              {t("Le cabinet étudie votre situation et confirme le périmètre, les disponibilités et les conditions avant tout engagement.")}</p>
            <ul>
              <li>{t("Conseil juridique et droit OHADA")}</li>
              <li>{t("Fiscalité et comptabilité")}</li>
              <li>{t("Gouvernance, conformité et ressources humaines")}</li>
            </ul>
            <div className="notice mt-7">
              <LockKeyhole size={20} className="mb-3" />
              {t("Ne transmettez ni mot de passe, ni pièce d’identité, ni document confidentiel dans ce formulaire. Les pièces nécessaires seront demandées après qualification, selon un canal approprié.")}</div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
