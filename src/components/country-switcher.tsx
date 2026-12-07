import { ChevronDown, MapPin } from "lucide-react";
import { Link, useLocation } from "@tanstack/react-router";
import { useT } from "@/lib/i18n-context";
import { OHADA_COUNTRIES, ohadaCountry } from "@/lib/ohada";
import { OhadaFlag } from "@/components/ohada-flag";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Header list of the 17 OHADA country pages, each with its flag, beside the language choice. */
export function CountrySwitcher() {
  const t = useT();
  const pathname = useLocation({ select: (l) => l.pathname });
  const current = pathname.startsWith("/pays/") ? ohadaCountry(pathname.slice(6).replace(/\/$/, "")) : undefined;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="lang-switch country-switch" data-testid="country-switch" aria-label={t("Page de votre pays")} title={t("Page de votre pays")}>
        {current ? <OhadaFlag code={current.code} /> : <MapPin aria-hidden="true" />}
        <span className="country-switch-name">{current ? t(current.name) : t("Pays OHADA")}</span>
        <ChevronDown aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] overflow-y-auto">
        {OHADA_COUNTRIES.map((c) => (
          <DropdownMenuItem key={c.code} asChild>
            <Link to="/pays/$code" params={{ code: c.code }} data-testid={`country-${c.code}`}>
              <OhadaFlag code={c.code} />
              <span>{t(c.name)}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
