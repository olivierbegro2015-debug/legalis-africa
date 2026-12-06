import { useLang, useT } from "@/lib/i18n-context";
import { localeOf } from "@/lib/i18n";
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
} from "lucide-react";
import { MissionExchange } from "@/components/mission-exchange";
import { SiteShell, Brand } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { missionOptions } from "@/lib/mission-queries";
import { profileOptions } from "@/lib/profile-queries";
import { reviewerAccessOptions } from "@/lib/triage-queries";
import { formatPrice, pageHead, services } from "@/lib/catalog";
import { MissionActions } from "@/components/mission-actions";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/espace-client")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(missionOptions()),
      context.queryClient.ensureQueryData(profileOptions()),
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
  const { data: missions } = useSuspenseQuery(missionOptions());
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
              <Link to="/profil">
                <UserRound />
                {t("Mon profil")}</Link>
            </Button>
            {access?.reviewer ? (
              <Button variant="ghost" asChild>
                <Link to="/tri">
                  <ListChecks />
                  {t("Tri des demandes")}</Link>
              </Button>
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
            <div className="portal-stats">
              <div className="portal-stat">
                <strong>{t(missions.length)}</strong>
                <span>{t("Demandes enregistrées")}</span>
              </div>
              <div className="portal-stat">
                <strong>{t(missions.filter((m) => m.status === "à qualifier").length)}</strong>
                <span>{t("À qualifier")}</span>
              </div>
              <div className="portal-stat">
                <strong>{t(missions.filter((m) => m.status === "livré").length)}</strong>
                <span>{t("Missions livrées")}</span>
              </div>
            </div>
            <div className="section-heading">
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
