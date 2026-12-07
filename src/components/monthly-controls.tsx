import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";
import { REPORT_PUBLISHED } from "@/lib/monthly-control";

type Control = {
  id: string;
  company: string;
  period: string;
  status: string;
  report: string;
  validated_at: string | null;
  monthly_control_items: {
    id: string;
    position: number;
    domain: string;
    label: string;
    status: string;
    note: string;
  }[];
};

/** The client's view of their monthly controls: what the firm expects, what it found, and the validated report. */
export function MonthlyControls({ controls }: { controls: Control[] }) {
  const t = useT();
  const lang = useLang();
  const month = (period: string) =>
    new Intl.DateTimeFormat(localeOf(lang), { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${period}T00:00:00Z`),
    );
  return (
    <>
      <div className="section-heading mt-10">
        <h2 className="text-xl">{t("Contrôle mensuel")}</h2>
      </div>
      <p className="price-note">
        {t("Déposez les pièces du mois dans le dossier « Contrôle mensuel » de vos demandes. Le cabinet les contrôle puis publie ici son rapport.")}
      </p>
      {controls.map((c) => (
        <article className="monthly-control" key={c.id} data-testid={`control-${c.period}`}>
          <header>
            <h3>
              {month(c.period)}
              {c.company ? ` · ${c.company}` : ""}
            </h3>
            <span className="status-tag">{t(c.status)}</span>
          </header>
          <ul>
            {[...c.monthly_control_items]
              .sort((a, b) => a.position - b.position)
              .map((i) => (
                <li key={i.id} data-status={i.status}>
                  <div>
                    <small>{t(i.domain)}</small>
                    <span>{t(i.label)}</span>
                    {i.note ? <em>{i.note}</em> : null}
                  </div>
                  <span className="status-tag">{t(i.status)}</span>
                </li>
              ))}
          </ul>
          {c.status === REPORT_PUBLISHED ? (
            <div className="monthly-report">
              <h4>{t("Rapport mensuel du cabinet")}</h4>
              <p>{c.report}</p>
              {c.validated_at ? (
                <small>
                  {t("Rapport validé par le cabinet le")}{" "}
                  {new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long" }).format(
                    new Date(c.validated_at),
                  )}
                </small>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
    </>
  );
}
