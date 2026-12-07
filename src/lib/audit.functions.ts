import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Latest audit entries. Row-level rules return them to the firm's reviewers only; anyone else gets an empty list. */
export const listAudit = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("audit_log")
      .select("id, created_at, actor_id, actor_role, action, context, detail")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("Le journal d’audit n’a pas pu être chargé.");
    return { entries: data };
  });
