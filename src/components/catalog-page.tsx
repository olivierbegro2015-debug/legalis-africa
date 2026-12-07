import { useT } from "@/lib/i18n-context";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { ServiceCard } from "@/components/service-card";
import { categories, services } from "@/lib/catalog";
export function CatalogPage({ expertise = false }: { expertise?: boolean }) {
  const t = useT();
  const [category, setCategory] = useState("Toutes les expertises");
  const [search, setSearch] = useState("");
  const filtered = services.filter(
    (s) =>
      (category === "Toutes les expertises" || s.category === category) &&
      `${t(s.title)} ${t(s.description)}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <SiteShell>
      <PageBanner
        title={t(expertise ? "Nos expertises" : "Services en ligne")}
        description={t("Un accompagnement adapté aux enjeux de votre entreprise, du conseil ponctuel aux missions d’externalisation.")}
      />
      <section className="section">
        <div className="container-main">
          <div className="dual-note" aria-label={t("Deux façons de travailler avec le cabinet")}>
            <div>
              <h2>{t("Missions professionnelles")}</h2>
              <p>{t("Consultations, actes, déclarations et contrôles réalisés et validés par les professionnels du cabinet, sur devis.")}</p>
            </div>
            <div>
              <h2>{t("Services numériques")}</h2>
              <p>{t("Les outils de votre espace client : suivi des demandes, dépôt de pièces, échéances et registres. Ils préparent et suivent le travail ; ils ne remplacent pas la validation professionnelle.")}</p>
            </div>
          </div>
          <label className="flex items-center gap-3">
            <Search size={19} />
            <input
              className="search-box"
              aria-label={t("Rechercher une prestation")}
              placeholder={t("Rechercher une prestation…")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="filters" aria-label={t("Filtrer par expertise")}>
            {categories.map((c) => (
              <Button
                key={c}
                variant={category === c ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(c)}
              >
                {t(c)}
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
              <h3>{t("Aucune prestation trouvée")}</h3>
              <p>{t("Essayez un autre terme ou une autre expertise.")}</p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setCategory("Toutes les expertises");
                }}
              >
                {t("Réinitialiser la recherche")}</Button>
            </div>
          )}
          <p className="price-note">
            {t("Tarifs indicatifs à confirmer par devis. Les frais officiels, volumes et délais sont précisés dans la proposition du cabinet.")}</p>
        </div>
      </section>
    </SiteShell>
  );
}
