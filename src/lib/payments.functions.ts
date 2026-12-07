import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PAYMENT_PROVIDERS, validAmount } from "@/lib/payments";
import { availableProviders, settleOpenAttempts, startAttempt } from "@/lib/payments.server";

const COLUMNS = "id, mission_id, amount, label, status, created_at, paid_at, paid_via";

/** The signed-in client's payment requests; before answering, recent open attempts are confirmed with the provider. */
export const listMyPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const load = () =>
      context.supabase
        .from("payment_requests")
        .select(COLUMNS)
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(200);
    let { data, error } = await load();
    if (error) throw new Error("Impossible de charger vos paiements.");
    const open = (data ?? []).filter((r) => r.status === "demandé").map((r) => r.id);
    if (open.length && (await settleOpenAttempts(open)) > 0) ({ data, error } = await load());
    if (error) throw new Error("Impossible de charger vos paiements.");
    return { requests: data ?? [], providers: availableProviders() };
  });

async function reviewer(context: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "reviewer")
    .maybeSingle();
  return Boolean(data);
}

/** Every payment request, for the firm only. */
export const listFirmPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await reviewer(context))) return { requests: [], providers: availableProviders() };
    const { data, error } = await context.supabase
      .from("payment_requests")
      .select(COLUMNS)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error("Impossible de charger les paiements.");
    return { requests: data ?? [], providers: availableProviders() };
  });

export const createPaymentRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      mission_id: z.string().uuid(),
      amount: z.number().int().refine(validAmount, "Montant invalide."),
      label: z.string().trim().min(3).max(180),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("request_payment", {
      _mission_id: data.mission_id,
      _amount: data.amount,
      _label: data.label,
    });
    if (error) {
      if (error.message.includes("already requested"))
        throw new Error("Un paiement est déjà demandé pour ce dossier.");
      throw new Error("La demande de paiement n’a pas pu être créée.");
    }
    return { ok: true };
  });

export const cancelPaymentRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: done, error } = await context.supabase.rpc("cancel_payment_request", { _id: data.id });
    if (error || !done) throw new Error("Cette demande de paiement ne peut plus être annulée.");
    return { ok: true };
  });

/** Opens the provider's payment page for the client's own request; the request stays "demandé" until the provider confirms. */
export const startPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), provider: z.enum(PAYMENT_PROVIDERS) }))
  .handler(async ({ data, context }) => {
    const { data: request } = await context.supabase
      .from("payment_requests")
      .select("id, amount, label, status")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!request || request.status !== "demandé") throw new Error("Ce paiement n’est plus à régler.");
    return { url: await startAttempt(request, data.provider) };
  });
