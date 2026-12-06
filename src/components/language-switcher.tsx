import { Globe } from "lucide-react";
import { LANGS, isLang } from "@/lib/i18n";
import { useLang, useSetLang, useT } from "@/lib/i18n-context";

export function LanguageSwitcher() {
  const lang = useLang();
  const setLang = useSetLang();
  const t = useT();
  return (
    <label className="lang-switch">
      <Globe aria-hidden="true" />
      <span className="sr-only">{t("Langue du site")}</span>
      <select
        value={lang}
        aria-label={t("Langue du site")}
        onChange={(e) => {
          if (isLang(e.target.value)) setLang(e.target.value);
        }}
      >
        {LANGS.map(([code, name]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
