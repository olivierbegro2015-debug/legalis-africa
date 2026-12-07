import { useLang, useT } from "@/lib/i18n-context";
import { localeOf } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FolderOpen,
  Plus,
  LogOut,
  LayoutDashboard,
  CircleHelp,
  UserRound,
  ListChecks,
  CalendarCheck,
  Scale,
  FileSignature,
  Landmark, Handshake, Receipt, UserRoundPlus } from "lucide-react";
import { fiscalActions } from "@/lib/fiscalis";
import { fiscalOptions } from "@/lib/fiscalis-queries";
import { MissionExchange } from "@/components/mission-exchange";
import { MissionPayments } from "@/components/mission-payments";
import { SiteShell, Brand } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { missionOptions } from "@/lib/mission-queries";
import { profileOptions } from "@/lib/profile-queries";
import { reviewerAccessOptions } from "@/lib/triage-queries";
import { formatPrice, pageHead, services } from "@/lib/catalog";
import { MissionActions } from "@/components/mission-actions";
import { MonthlyControls } from "@/components/monthly-controls";
import { myControlsOptions } from "@/lib/monthly-control-queries";
import { portalDashboard } from "@/lib/portal-dashboard";
import { contractActions } from "@/lib/contracts";
import { contractsOptions } from "@/lib/contracts-queries";
import { governanceActions } from "@/lib/governance";
import { decisionsOptions } from "@/lib/governance-queries";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/espace-client")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(missionOptions()),
      context.queryClient.ensureQueryData(profileOptions()),
      context.queryClient.ensureQueryData(myControlsOptions()),
      context.queryClient.ensureQueryData(contractsOptions()),
      context.queryClient.ensureQueryData(decisionsOptions()),
      context.queryClient.ensureQueryData(fiscalOptions()),
    ]);
  },
  head: ({ match }) =>
    pageHead(
      "LEGALIS CLIENT 360",
      "Votre espace personnel pour créer et retrouver vos demandes de mission au cabinet LEGALIS AFRICA.", match.context.lang),
  component: Portal,
});
function Portal() {
  const t = useT();
  const lang = useLang();
  const { data: allMissions } = useSuspenseQuery(missionOptions());
  const { data: allControls } = useSuspenseQuery(myControlsOptions());
  // One account can follow several companies: the dashboard can be narrowed to one of them.
  const [company, setCompany] = useState("");
  const companies = [...new Set(allMissions.map((m) => m.company).filter(Boolean))].sort();
  const missions = company ? allMissions.filter((m) => m.company === company) : allMissions;
  const controls = company ? allControls.filter((c) => c.company === company) : allControls;
  const dashboard = portalDashboard(
    missions.map((m) => ({ ...m, documents: m.mission_documents[0]?.count ?? 0 })),
    controls.map((c) => ({ ...c, items: c.monthly_control_items })),
    new Date(),
  );
  // Contract deadlines join the next actions on their own, from the client's register.
  const { data: allContracts } = useSuspenseQuery(contractsOptions());
  const { data: allDecisions } = useSuspenseQuery(decisionsOptions());
  const { data: fiscal } = useSuspenseQuery(fiscalOptions());
  const actions = [
    ...dashboard.actions,
    ...[
      ...contractActions(company ? allContracts.filter((c) => c.company === company) : allContracts, new Date()),
      // Missing minutes and meetings coming up join the list the same way, from the decisions register.
      ...governanceActions(company ? allDecisions.filter((d) => d.company === company) : allDecisions, new Date()),
      // Tax deadlines missed or coming up, from the client's FISCALIS 360 calendar.
      ...fiscalActions(company ? fiscal.obligations.filter((o) => o.company === company) : fiscal.obligations, new Date()),
    ].map((a) => ({
      key: a.key,
      kind: a.kind,
      detail: a.detail,
      note: new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(a.date),
    })),
  ];
  const { data: profile } = useSuspenseQuery(profileOptions());
  const { data: access } = useQuery(reviewerAccessOptions());
  const router = useRouter();
  const qc = useQueryClient();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main portal-layout">
          <aside className="portal-nav">
            <Brand />
            <Button variant="secondary">
              <LayoutDashboard />
              {t("Tableau de bord")}</Button>
            <Button variant="ghost" asChild>
              <Link to="/contact">
                <Plus />
                {t("Nouvelle demande")}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/contact">
                <CircleHelp />
                {t("Contacter le cabinet")}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/dossier-juridique">
                <Scale />
                {t("Dossier juridique")}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/contrats">
                <FileSignature />
                {t("Contrats")}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/gouvernance">
                <Landmark />
                {t("Décisions")}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/fiscalis-360">
                <Receipt />
                FISCALIS 360</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/espace-partenaire">
                <Handshake />
                {t("Espace partenaires")}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/profil">
                <UserRound />
                {t("Mon profil")}</Link>
            </Button>
            {access?.reviewer ? (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/tri">
                    <ListChecks />
                    {t("Tri des demandes")}</Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link to="/fiches-clients">
                    <Scale />
                    {t("Fiches juridiques")}</Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link to="/partenaires-cabinet">
                    <Handshake />
                    {t("Partenaires du cabinet")}</Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link to="/prospects">
                    <UserRoundPlus />
                    {t("Prospects")}</Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link to="/suivi-mensuel">
                    <CalendarCheck />
                    {t("Suivi mensuel")}</Link>
                </Button>
              </>
            ) : null}
            <Button variant="ghost" asChild>
              <Link to="/sankofa-one">{t("SANKOFA ONE")}</Link>
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                await supabase.auth.signOut();
                qc.clear();
                await router.invalidate();
                await router.navigate({ to: "/auth" });
              }}
            >
              <LogOut />
              {t("Déconnexion")}</Button>
          </aside>
          <div>
            <div className="eyebrow">{t("LEGALIS CLIENT 360")}</div>
            <h1 className="page-title">{t("Bonjour")}{" "}{profile.display_name || "et bienvenue"}.</h1>
            <p className="page-intro">
              {t("Votre espace personnel, vos demandes, votre accompagnement.")}</p>
            {companies.length > 1 ? (
              <label className="portal-company">
                {t("Entreprise affichée")}
                <select value={company} onChange={(e) => setCompany(e.target.value)}>
                  <option value="">{t("Toutes mes entreprises")}</option>
                  {companies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div className="portal-stats portal-stats-4">
              <div className="portal-stat">
                <strong data-testid="stat-active">{dashboard.active}</strong>
                <span>{t("Missions en cours")}</span>
              </div>
              <div className="portal-stat">
                <strong data-testid="stat-documents">{dashboard.documents}</strong>
                <span>{t("Documents déposés")}</span>
              </div>
              <div className="portal-stat">
                <strong data-testid="stat-meetings">{dashboard.meetings}</strong>
                <span>{t("Rendez-vous à venir")}</span>
              </div>
              <div className="portal-stat">
                <strong data-testid="stat-actions">{actions.length}</strong>
                <span>{t("Actions à faire")}</span>
              </div>
            </div>
            <div className="section-heading">
              <h2 className="text-xl">{t("Mes prochaines actions")}</h2>
            </div>
            {actions.length === 0 ? (
              <p className="price-note">{t("Aucune action n’est attendue de votre part pour le moment.")}</p>
            ) : (
              <ul className="portal-actions">
                {actions.map((a) => (
                  <li key={a.key}>
                    <strong>{t(a.kind)}</strong>
                    <span>{t(a.detail)}</span>
                    {a.note ? <em>{a.note}</em> : null}
                  </li>
                ))}
              </ul>
            )}
            {controls.length > 0 ? <MonthlyControls controls={controls} /> : null}
            <div className="section-heading mt-10">
              <h2 className="text-xl">{t("Mes demandes")}</h2>
              <Button asChild>
                <Link to="/contact">
                  <Plus />
                  {t("Nouvelle demande")}</Link>
              </Button>
            </div>
            {missions.length === 0 ? (
              <div className="empty-state">
                <FolderOpen size={35} />
                <h3>{t("Votre première mission commence ici")}</h3>
                <p>{t("Parcourez les prestations du cabinet et décrivez votre besoin.")}</p>
                <Button variant="outline" asChild>
                  <Link to="/services">{t("Découvrir les prestations")}</Link>
                </Button>
              </div>
            ) : (
              missions.map((m) => (
                <article className="mission-row" key={m.id}>
                  <div>
                    <h3>{m.title}</h3>
                    <p>
                      {m.reference} · {m.company} ·{" "}
                      {new Intl.DateTimeFormat(localeOf(lang)).format(new Date(m.created_at))}
                    </p>
                    <p className="mt-2">{m.description}</p>
                    {m.preferred_slot ? (
                      <p className="mt-2 text-xs">
                        {t("Échange à distance souhaité")} : {t(m.meeting_mode)} ·{" "}
                        {new Intl.DateTimeFormat(localeOf(lang), {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(m.preferred_slot))}{" "}
                        — {t("à confirmer par le cabinet")}
                      </p>
                    ) : null}
                    <div className="mt-3 space-y-2">
                      {m.mission_events.map((event) => (
                        <p key={event.id} className="text-xs text-muted-foreground">
                          {t(event.label)} ·{" "}
                          {new Intl.DateTimeFormat(localeOf(lang), {
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(event.created_at))}
                        </p>
                      ))}
                    </div>
                    <MissionPayments missionId={m.id} />
                    <MissionActions mission={m} />
                    <MissionExchange missionId={m.id} side="client" />
                  </div>
                  <span className="status-tag">{t(m.status)}</span>
                </article>
              ))
            )}
            <div className="section-heading mt-10">
              <h2 className="text-xl">{t("Commander une prestation")}</h2>
            </div>
            <div className="portal-services">
              {services.map((s) => (
                <Link key={s.slug} to="/contact" search={{ service: s.slug }}>
                  <strong>{t(s.title)}</strong>
                  <small>{formatPrice(s.price, lang)}</small>
                </Link>
              ))}
            </div>
            <p className="price-note">
              {t("Une demande n’engage pas la mission. Le cabinet doit qualifier le besoin et confirmer ses conditions.")}</p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
