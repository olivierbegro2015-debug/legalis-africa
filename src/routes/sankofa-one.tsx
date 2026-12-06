import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
import { sankofaOptions } from "@/lib/sankofa-queries";
export const Route = createFileRoute("/sankofa-one")({
  loader: ({ context }) => context.queryClient.ensureQueryData(sankofaOptions()),
  head: () =>
    pageHead(
      "SANKOFA ONE et LEGALIS AFRICA",
      "Accédez à SANKOFA ONE et consultez les conditions de liaison sécurisée avec LEGALIS AFRICA DIGITAL.",
    ),
  component: Sankofa,
});
function Sankofa() {
  const { data } = useSuspenseQuery(sankofaOptions());
  return (
    <SiteShell>
      <PageBanner
        title="SANKOFA ONE & LEGALIS AFRICA"
        description="Deux services complémentaires. Vos entreprises, vos autorisations et une séparation claire des responsabilités."
      />
      <section className="section">
        <div className="container-main content-columns">
          <div className="prose">
            <div className="eyebrow">VOTRE ÉCOSYSTÈME</div>
            <h2>Créer et gérer avec SANKOFA ONE</h2>
            <p>
              SANKOFA ONE accompagne la formalisation et la gestion courante. LEGALIS AFRICA prend
              en charge les besoins de conseil spécialisé, de supervision et d’externalisation.
            </p>
            <Button asChild>
              <a href="https://www.sankofaone.com" target="_blank" rel="noopener noreferrer">
                Ouvrir SANKOFA ONE <ArrowUpRight />
              </a>
            </Button>
            <h2>Une autorisation par entreprise</h2>
            <p>
              Une application partenaire doit disposer d’un accès approuvé. Le dirigeant autorise
              ensuite chaque entreprise depuis « Mon compte › Entreprises » dans SANKOFA ONE. Il
              peut retirer cet accès.
            </p>
            <p>
              La connexion ne transfère pas automatiquement les fichiers confidentiels, ne fusionne
              pas les comptes et ne déclenche aucun dépôt officiel.
            </p>
          </div>
          <aside>
            <div className="notice">
              <ShieldCheck className="mb-3" />
              <strong>Synchronisation non activée</strong>
              <p className="mt-3 mb-0">
                {data.available
                  ? "L’interface de SANKOFA ONE est joignable."
                  : "La disponibilité de SANKOFA ONE n’a pas pu être confirmée."}{" "}
                Aucun dossier n’est actuellement échangé avec LEGALIS AFRICA.
              </p>
            </div>
            <div className="prose">
              <h2>Conditions d’activation</h2>
              <ul>
                <li>Accès partenaire LEGALIS AFRICA approuvé</li>
                <li>Convention et périmètre des données validés</li>
                <li>Accord explicite du dirigeant de chaque entreprise</li>
                <li>Vérification de la correspondance des comptes et des droits</li>
              </ul>
              <Button variant="outline" asChild>
                <a
                  href="https://www.sankofaone.com/developpeurs"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Documentation SANKOFA ONE <ArrowUpRight />
                </a>
              </Button>
            </div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
