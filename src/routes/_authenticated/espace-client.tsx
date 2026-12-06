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
import { SiteShell, Brand } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { missionOptions } from "@/lib/mission-queries";
import { profileOptions } from "@/lib/profile-queries";
import { reviewerAccessOptions } from "@/lib/triage-queries";
import { pageHead } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/espace-client")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(missionOptions()),
      context.queryClient.ensureQueryData(profileOptions()),
    ]);
  },
  head: () =>
    pageHead(
      "LEGALIS CLIENT 360",
      "Votre espace personnel pour créer et retrouver vos demandes de mission au cabinet LEGALIS AFRICA.",
    ),
  component: Portal,
});
function Portal() {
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
              Tableau de bord
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/contact">
                <Plus />
                Nouvelle demande
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/contact">
                <CircleHelp />
                Contacter le cabinet
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/profil">
                <UserRound />
                Mon profil
              </Link>
            </Button>
            {access?.reviewer ? (
              <Button variant="ghost" asChild>
                <Link to="/tri">
                  <ListChecks />
                  Tri des demandes
                </Link>
              </Button>
            ) : null}
            <Button variant="ghost" asChild>
              <Link to="/sankofa-one">SANKOFA ONE</Link>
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
              Déconnexion
            </Button>
          </aside>
          <div>
            <div className="eyebrow">LEGALIS CLIENT 360</div>
            <h1 className="page-title">Bonjour {profile.display_name || "et bienvenue"}.</h1>
            <p className="page-intro">
              Votre espace personnel, vos demandes, votre accompagnement.
            </p>
            <div className="portal-stats">
              <div className="portal-stat">
                <strong>{missions.length}</strong>
                <span>Demandes enregistrées</span>
              </div>
              <div className="portal-stat">
                <strong>{missions.filter((m) => m.status === "à qualifier").length}</strong>
                <span>À qualifier</span>
              </div>
              <div className="portal-stat">
                <strong>{missions.filter((m) => m.status === "livré").length}</strong>
                <span>Missions livrées</span>
              </div>
            </div>
            <div className="section-heading">
              <h2 className="text-xl">Mes demandes</h2>
              <Button asChild>
                <Link to="/contact">
                  <Plus />
                  Nouvelle demande
                </Link>
              </Button>
            </div>
            {missions.length === 0 ? (
              <div className="empty-state">
                <FolderOpen size={35} />
                <h3>Votre première mission commence ici</h3>
                <p>Parcourez les prestations du cabinet et décrivez votre besoin.</p>
                <Button variant="outline" asChild>
                  <Link to="/services">Découvrir les prestations</Link>
                </Button>
              </div>
            ) : (
              missions.map((m) => (
                <article className="mission-row" key={m.id}>
                  <div>
                    <h3>{m.title}</h3>
                    <p>
                      {m.reference} · {m.company} ·{" "}
                      {new Intl.DateTimeFormat("fr-FR").format(new Date(m.created_at))}
                    </p>
                    <p className="mt-2">{m.description}</p>
                    <div className="mt-3 space-y-2">
                      {m.mission_events.map((event) => (
                        <p key={event.id} className="text-xs text-muted-foreground">
                          {event.label} ·{" "}
                          {new Intl.DateTimeFormat("fr-FR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(event.created_at))}
                        </p>
                      ))}
                    </div>
                  </div>
                  <span className="status-tag">{m.status}</span>
                </article>
              ))
            )}
            <p className="price-note">
              Une demande n’engage pas la mission. Le cabinet doit qualifier le besoin et confirmer
              ses conditions.
            </p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
