import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n-context";
import { sendConvocation } from "@/lib/governance.functions";

/** Emails the notice of an upcoming meeting to the client's own address, after explicit confirmation; they forward it themselves. */
export function ConvocationEmail({ decisionId }: { decisionId: string }) {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const send = useServerFn(sendConvocation);
  const mutation = useMutation({
    mutationFn: () => send({ data: { id: decisionId, confirmed: true } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["decisions"] });
      toast.success(t("Convocation envoyée à votre adresse."));
      setOpen(false);
    },
    onError: (e) => toast.error(t(e instanceof Error ? e.message : "La convocation n’a pas pu être envoyée.")),
  });
  if (!open)
    return (
      <Button variant="outline" className="mt-3" onClick={() => setOpen(true)}>
        <Mail />
        {t("Recevoir la convocation par e-mail")}
      </Button>
    );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate();
  };
  return (
    <form className="form-stack mt-3" onSubmit={submit} data-testid="convocation-email">
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required className="mt-1" />
        <span>
          {t("Je confirme avoir vérifié la date, le lieu et l’ordre du jour, et savoir que cet e-mail ne remplace pas la convocation dans les formes prévues par la loi et les statuts.")}
        </span>
      </label>
      <p className="price-note">
        {t("La convocation est envoyée à l’adresse de votre compte, au nom de LEGALIS AFRICA. Transférez-la ensuite vous-même aux personnes convoquées.")}
      </p>
      <p className="price-note">{t("Au plus 3 envois par réunion et 10 envois par 24 heures pour votre compte.")}</p>
      <Button type="submit" disabled={mutation.isPending}>
        {t(mutation.isPending ? "Envoi…" : "Envoyer à mon adresse")}
      </Button>
    </form>
  );
}
