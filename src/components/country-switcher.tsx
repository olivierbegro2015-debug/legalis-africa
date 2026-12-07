import { MapPin } from "lucide-react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useT } from "@/lib/i18n-context";
import { OHADA_COUNTRIES, ohadaCountry } from "@/lib/ohada";

/** Header list of the 17 OHADA country pages, beside the language choice. */
export function CountrySwitcher() {
  const t = useT();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const current = pathname.startsWith("/pays/") ? (ohadaCountry(pathname.slice(6).replace(/\/$/, ""))?.code ?? "") : "";
  return (
    <label className="lang-switch country-switch">
      <MapPin aria-hidden="true" />
      <span className="sr-only">{t("Page de votre pays")}</span>
      <select
        value={current}
        aria-label={t("Page de votre pays")}
        data-testid="country-switch"
        onChange={(e) => {
          const country = ohadaCountry(e.target.value);
          if (country) void navigate({ to: "/pays/$code", params: { code: country.code } });
        }}
      >
        <option value="">{t("Pays OHADA")}</option>
        {OHADA_COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {t(c.name)}
          </option>
        ))}
      </select>
    </label>
  );
}
