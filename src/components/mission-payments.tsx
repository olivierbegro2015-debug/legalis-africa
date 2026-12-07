import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n-context";
import { formatFcfa, PAYMENT_PROVIDERS, PROVIDER_LABEL, validAmount } from "@/lib/payments";
import { firmPaymentsOptions, myPaymentsOptions } from "@/lib/payments-queries";
import { cancelPaymentRequest, createPaymentRequest, startPayment } from "@/lib/payments.functions";

/** Client side: the fees the firm asked for on this request, and the way to pay them online. */
export function MissionPayments({ missionId }: { missionId: string }) {
  const t = useT();
  const { data } = useQuery(myPaymentsOptions());
  const start = useServerFn(startPayment);
  const pay = useMutation({
    mutationFn: (input: { id: string; provider: (typeof PAYMENT_PROVIDERS)[number] }) => start({ data: input }),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e) => toast.error(e instanceof Error ? t(e.message) : t("Le paiement n’a pas pu être préparé.")),
  });
  const rows = (data?.requests ?? []).filter((r) => r.mission_id === missionId && r.status !== "annulé");
  if (!data || rows.length === 0) return null;
  const offered = PAYMENT_PROVIDERS.filter((p) => data.providers[p]);
  return (
    <div className="payment-box" data-testid={`payments-${missionId}`}>
      {rows.map((r) => (
        <div key={r.id} className="payment-line">
          <div className="min-w-0">
            <strong>{r.label}</strong>
            <span>{formatFcfa(r.amount)}</span>
          </div>
          {r.status === "payé" ? (
            <p className="payment-paid">
              <ShieldCheck size={16} aria-hidden="true" /> {t("Paiement confirmé")}
            </p>
          ) : offered.length ? (
            <div className="flex flex-wrap gap-2">
              {offered.map((p) => (
                <Button key={p} size="sm" disabled={pay.isPending} onClick={() => pay.mutate({ id: r.id, provider: p })}>
                  <CreditCard /> {t(PROVIDER_LABEL[p])}
                </Button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("Le paiement en ligne n’est pas encore activé. Le cabinet vous indiquera comment régler ce montant.")}
            </p>
          )}
          {r.status === "demandé" && offered.length ? (
            <p className="text-xs text-muted-foreground">
              {t("Vous payez sur la page sécurisée du prestataire. Le paiement n’apparaît ici qu’après sa confirmation.")}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** Firm side (French only, internal tool): ask for a payment on a request, follow or cancel it. */
export function FirmPayments({ missionId }: { missionId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery(firmPaymentsOptions());
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const create = useServerFn(createPaymentRequest);
  const cancel = useServerFn(cancelPaymentRequest);
  const refresh = () => qc.invalidateQueries({ queryKey: ["payments"] });
  const value = Number(amount);
  const createMutation = useMutation({
    mutationFn: () => create({ data: { mission_id: missionId, amount: value, label } }),
    onSuccess: async () => {
      setAmount("");
      setLabel("");
      await refresh();
      toast.success("Paiement demandé au client.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Demande impossible."),
  });
  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancel({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Demande de paiement annulée.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Annulation impossible."),
  });
  const rows = (data?.requests ?? []).filter((r) => r.mission_id === missionId);
  const open = rows.some((r) => r.status === "demandé");
  return (
    <details className="mt-3 text-sm" data-testid={`firm-payments-${missionId}`}>
      <summary className="cursor-pointer text-xs text-muted-foreground">
        Paiement des honoraires{rows.length ? ` (${rows.length})` : ""}
      </summary>
      {data && !data.providers.cinetpay && !data.providers.wave ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Aucun prestataire de paiement n’est encore activé : le client verra le montant, sans pouvoir payer en ligne.
        </p>
      ) : null}
      {rows.map((r) => (
        <div key={r.id} className="payment-line">
          <div className="min-w-0">
            <strong>{r.label}</strong>
            <span>
              {formatFcfa(r.amount)} · {r.status}
              {r.status === "payé" && r.paid_at
                ? ` le ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(r.paid_at))} (${r.paid_via === "wave" ? "Wave" : "CinetPay"})`
                : ""}
            </span>
          </div>
          {r.status === "demandé" ? (
            <Button variant="outline" size="sm" disabled={cancelMutation.isPending} onClick={() => cancelMutation.mutate(r.id)}>
              Annuler la demande
            </Button>
          ) : null}
        </div>
      ))}
      {open ? null : (
        <form
          className="mt-3 grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <label className="text-xs">
            Montant (FCFA)
            <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="50000" />
          </label>
          <label className="text-xs">
            Libellé vu par le client
            <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={180} placeholder="Honoraires selon devis" />
          </label>
          <Button type="submit" className="self-end" disabled={createMutation.isPending || !validAmount(value) || label.trim().length < 3}>
            Demander le paiement
          </Button>
          <p className="text-xs text-muted-foreground sm:col-span-3">
            Montant entier, multiple de 5, à partir de 100 FCFA. Le dossier n’est marqué « payé » qu’après confirmation du prestataire.
          </p>
        </form>
      )}
    </details>
  );
}
