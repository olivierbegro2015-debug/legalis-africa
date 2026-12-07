import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exactPattern } from "@/lib/companies";

/** Tables whose rows name a company; a company still named there cannot leave the list. */
const USED_IN = ["missions", "client_contracts", "governance_decisions", "fiscal_obligations", "legal_files"] as const;

export const listCompanies = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [companies, profile] = await Promise.all([
      context.supabase.from("client_companies").select("id, name").eq("user_id", context.userId).order("name").limit(100),
      context.supabase.from("profiles").select("active_company_id").eq("id", context.userId).maybeSingle(),
    ]);
    if (companies.error || profile.error) throw new Error("Impossible de charger vos entreprises.");
    const activeId = profile.data?.active_company_id ?? null;
    // An active company that is no longer in the caller's list counts as none.
    return { companies: companies.data, activeId: companies.data.some((c) => c.id === activeId) ? activeId : null };
  });

export const addCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: z.string().trim().min(1).max(180) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("client_companies").insert({ name: data.name, user_id: context.userId });
    if (error?.code === "23505") throw new Error("Cette entreprise figure déjà dans votre liste.");
    if (error) throw new Error("L’entreprise n’a pas pu être enregistrée.");
    return { ok: true };
  });

export const setActiveCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid().nullable() }))
  .handler(async ({ data, context }) => {
    if (data.id) {
      // Row-level rules return only the caller's own companies.
      const { data: own } = await context.supabase.from("client_companies").select("id").eq("id", data.id).eq("user_id", context.userId).maybeSingle();
      if (!own) throw new Error("Le changement d’entreprise n’a pas pu être enregistré.");
    }
    const { error } = await context.supabase.from("profiles").update({ active_company_id: data.id }).eq("id", context.userId);
    if (error) throw new Error("Le changement d’entreprise n’a pas pu être enregistré.");
    return { ok: true };
  });

export const removeCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: company } = await context.supabase.from("client_companies").select("name").eq("id", data.id).eq("user_id", context.userId).maybeSingle();
    if (!company) throw new Error("L’entreprise n’a pas pu être enregistrée.");
    const uses = await Promise.all(
      USED_IN.map((table) =>
        context.supabase.from(table).select("id", { count: "exact", head: true }).eq("user_id", context.userId).ilike("company", exactPattern(company.name)),
      ),
    );
    if (uses.some((u) => u.error)) throw new Error("L’entreprise n’a pas pu être enregistrée.");
    if (uses.some((u) => (u.count ?? 0) > 0)) throw new Error("Cette entreprise a encore des dossiers : elle ne peut pas être retirée.");
    const { error } = await context.supabase.from("client_companies").delete().eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error("L’entreprise n’a pas pu être enregistrée.");
    return { ok: true };
  });
