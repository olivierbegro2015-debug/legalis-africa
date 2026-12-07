import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n-context";
import { convocationRecipients } from "@/lib/governance";
import { sendConvocation } from "@/lib/governance.functions";

/** Sends the notice of an upcoming meeting by email, only after the client's explicit confirmation. */
export function ConvocationEmail({ decisionId }: { decisionId: string }) {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const send = useServerFn(sendConvocation);
  const mutation = useMutation({
    mutationFn: (recipients: string) => send({ data: { id: decisionId, recipients, confirmed: true } }),
    onSuccess: async (result) => {
      await qc.invalidateQueries({ queryKey: ["decisions"] });
      if (result.sent > 0) toast.success(t("Convocation envoyée à {n} adresse(s).").replace("{n}", String(result.sent)));
      if (result.failed > 0) toast.error(t("Certaines adresses n’ont pas pu recevoir l’e-mail."));
      if (result.sent > 0 && result.failed === 0) setOpen(false);
    },
    onError: (e) => toast.error(t(e instanceof Error ? e.message : "La convocation n’a pas pu être envoyée.")),
  });
  if (!open)
    return (
      <Button variant="outline" className="mt-3" onClick={() => setOpen(true)}>
        <Mail />
        {t("Envoyer la convocation par e-mail")}
      </Button>
    );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const recipients = String(new FormData(e.currentTarget).get("recipients"));
    if (!convocationRecipients(recipients)) {
      toast.error(t("Indiquez entre 1 et 30 adresses e-mail valides."));
      return;
    }
    mutation.mutate(recipients);
  };
  return (
    <form className="form-stack mt-3" onSubmit={submit} data-testid="convocation-email">
      <label className="field-label">
        {t("Adresses e-mail des personnes convoquées (une par ligne, 30 au maximum)")}
        <textarea name="recipients" required maxLength={10000} />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required className="mt-1" />
        <span>
          {t("Je confirme avoir vérifié la date, le lieu et l’ordre du jour, et savoir que cet e-mail ne remplace pas la convocation dans les formes prévues par la loi et les statuts.")}
        </span>
      </label>
      <p className="price-note">
        {t("L’e-mail part au nom de LEGALIS AFRICA, avec votre adresse pour les réponses. Une même adresse ne le reçoit qu’une fois pour une même date de réunion.")}
      </p>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Envoi…" : "Envoyer aux personnes convoquées")}
      </Button>
    </form>
  );
}
