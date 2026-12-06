import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n-context";
import { clientCanChange } from "@/lib/mission-rules";
import { cancelMission, completeMission } from "@/lib/missions.functions";

/** Lets a client complete or cancel their request while the firm has not taken it in charge. */
export function MissionActions({
  mission,
}: {
  mission: { id: string; status: string; description: string };
}) {
  const t = useT();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"idle" | "edit" | "cancel">("idle");
  const [text, setText] = useState(mission.description);
  const complete = useServerFn(completeMission);
  const cancel = useServerFn(cancelMission);
  const done = async (ok: boolean, message: string) => {
    await qc.invalidateQueries({ queryKey: ["missions"] });
    setMode("idle");
    if (ok) toast.success(t(message));
    else toast.error(t("Cette demande est déjà prise en charge par le cabinet."));
  };
  const completeMutation = useMutation({
    mutationFn: () => complete({ data: { mission_id: mission.id, description: text } }),
    onSuccess: ({ ok }) => done(ok, "Votre demande est complétée."),
    onError: () => toast.error(t("Votre demande n’a pas pu être complétée.")),
  });
  const cancelMutation = useMutation({
    mutationFn: () => cancel({ data: { mission_id: mission.id } }),
    onSuccess: ({ ok }) => done(ok, "Votre demande est annulée."),
    onError: () => toast.error(t("Votre demande n’a pas pu être annulée.")),
  });
  if (!clientCanChange(mission.status)) return null;
  const busy = completeMutation.isPending || cancelMutation.isPending;

  if (mode === "edit") {
    return (
      <form
        className="mission-actions-form"
        onSubmit={(e) => {
          e.preventDefault();
          completeMutation.mutate();
        }}
      >
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t("Description de votre demande")}
          minLength={10}
          maxLength={5000}
          className="min-h-28"
        />
        <div className="mission-actions">
          <Button type="submit" size="sm" disabled={busy || text.trim().length < 10}>
            {t("Enregistrer")}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setMode("idle")}>
            {t("Fermer")}
          </Button>
        </div>
      </form>
    );
  }
  if (mode === "cancel") {
    return (
      <div className="mission-actions" role="group" aria-label={t("Annuler ma demande")}>
        <span>{t("Annuler définitivement cette demande ?")}</span>
        <Button
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={() => cancelMutation.mutate()}
        >
          {t("Oui, annuler")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setMode("idle")}>
          {t("Non, la garder")}
        </Button>
      </div>
    );
  }
  return (
    <div className="mission-actions">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setText(mission.description);
          setMode("edit");
        }}
      >
        <Pencil />
        {t("Compléter ma demande")}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setMode("cancel")}>
        <XCircle />
        {t("Annuler ma demande")}
      </Button>
    </div>
  );
}
