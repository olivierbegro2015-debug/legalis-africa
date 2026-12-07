import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useT } from "@/lib/i18n-context";
import { ecosystem } from "@/lib/ecosystem";

export function EcosystemList() {
  const t = useT();
  return (
    <div className="ecosystem-list">
      {ecosystem.map((e) => (
        <article key={e.name}>
          <h3>{e.name}</h3>
          <p>{t(e.text)}</p>
          {e.to ? (
            <Link to={e.to}>
              {t("Découvrir la solution")} <ArrowRight />
            </Link>
          ) : e.href ? null : (
            <span>{t("Plateforme distincte")}</span>
          )}
          {e.href ? (
            <a href={e.href} target="_blank" rel="noopener noreferrer" data-testid={`open-${e.name}`}>
              {t("Ouvrir le site")} {e.name} <ArrowUpRight />
            </a>
          ) : null}
        </article>
      ))}
    </div>
  );
}
