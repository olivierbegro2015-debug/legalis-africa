import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { ServiceCard } from "@/components/service-card";
import { categories, services } from "@/lib/catalog";
export function CatalogPage({ expertise = false }: { expertise?: boolean }) {
  const [category, setCategory] = useState("Toutes les expertises");
  const [search, setSearch] = useState("");
  const filtered = services.filter(
    (s) =>
      (category === "Toutes les expertises" || s.category === category) &&
      `${s.title} ${s.description}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <SiteShell>
      <PageBanner
        title={expertise ? "Nos expertises" : "Services en ligne"}
        description="Un accompagnement adapté aux enjeux de votre entreprise, du conseil ponctuel aux missions d’externalisation."
      />
      <section className="section">
        <div className="container-main">
          <label className="flex items-center gap-3">
            <Search size={19} />
            <input
              className="search-box"
              aria-label="Rechercher une prestation"
              placeholder="Rechercher une prestation…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="filters" aria-label="Filtrer par expertise">
            {categories.map((c) => (
              <Button
                key={c}
                variant={category === c ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(c)}
              >
                {c}
              </Button>
            ))}
          </div>
          <div className="service-grid">
            {filtered.map((s) => (
              <ServiceCard key={s.slug} service={s} />
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="empty-state">
              <h3>Aucune prestation trouvée</h3>
              <p>Essayez un autre terme ou une autre expertise.</p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setCategory("Toutes les expertises");
                }}
              >
                Réinitialiser la recherche
              </Button>
            </div>
          )}
          <p className="price-note">
            Tarifs indicatifs à confirmer par devis. Les frais officiels, volumes et délais sont
            précisés dans la proposition du cabinet.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
