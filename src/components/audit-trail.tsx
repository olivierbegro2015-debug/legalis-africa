import { useSuspenseQuery } from "@tanstack/react-query";
import { auditActor, auditLabel } from "@/lib/audit";
import { auditOptions } from "@/lib/audit-queries";

const when = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Abidjan" });

/** Firm-only journal of sensitive actions, written by the database itself; nothing here can be edited. */
export function AuditTrail() {
  const { data } = useSuspenseQuery(auditOptions());
  return (
    <details className="firm-overview" data-testid="audit-trail">
      <summary className="cursor-pointer text-lg font-medium">
        Journal d’audit · {data.entries.length} dernière{data.entries.length > 1 ? "s" : ""} action
        {data.entries.length > 1 ? "s" : ""}
      </summary>
      <p className="mt-2 text-sm text-muted-foreground">
        Chaque action sensible est inscrite automatiquement, avec sa date (heure d’Abidjan) et son auteur. Aucun
        contenu de message ou de document n’y figure, et aucune ligne ne peut être modifiée ni supprimée depuis le site.
      </p>
      {data.entries.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="audit-empty">
          Aucune action enregistrée pour le moment.
        </p>
      ) : (
        <ul className="firm-unpaid" data-testid="audit-list">
          {data.entries.map((entry) => (
            <li key={entry.id}>
              <span className="min-w-0">
                <strong>{auditLabel(entry.action, entry.detail)}</strong>
                <span className="block text-sm text-muted-foreground">
                  {[auditActor(entry.actor_role, entry.actor_id), entry.context].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="shrink-0 text-sm text-muted-foreground">{when(entry.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
