import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Rows behind the firm's integrated report per client. Row-level rules return nothing to anyone but a reviewer. */
export const listClientReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { data: role } = await db.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "reviewer").maybeSingle();
    const empty = { missions: [], contracts: [], obligations: [], controls: [], payments: [] };
    if (!role) return empty;
    const [missions, contracts, obligations, controls, payments] = await Promise.all([
      db.from("missions").select("user_id, company, service_slug, status").limit(1000),
      db.from("client_contracts").select("id, user_id, company, title, end_date, notice_days, auto_renewal").limit(1000),
      db.from("fiscal_obligations").select("id, user_id, company, kind, periodicity, due_day, due_month, created_at, fiscal_filings(due_date, reviewed_at)").limit(1000),
      db.from("monthly_controls").select("user_id, company, status, monthly_control_items(status)").eq("status", "ouvert").limit(500),
      db.from("payment_requests").select("user_id, amount, status").eq("status", "demandé").limit(1000),
    ]);
    if (missions.error || contracts.error || obligations.error || controls.error || payments.error) {
      throw new Error("Impossible de charger le rapport par client.");
    }
    return { missions: missions.data, contracts: contracts.data, obligations: obligations.data, controls: controls.data, payments: payments.data };
  });
