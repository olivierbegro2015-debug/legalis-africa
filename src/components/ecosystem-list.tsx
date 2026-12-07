import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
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
          {e.internal ? (
            <Link to="/sankofa-one">
              {t("Découvrir la solution")} <ArrowRight />
            </Link>
          ) : (
            <span>{t("Plateforme distincte")}</span>
          )}
        </article>
      ))}
    </div>
  );
}
