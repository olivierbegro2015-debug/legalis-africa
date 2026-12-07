import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { HR_CATEGORIES, HR_FILE_TYPES, MAX_HR_FILE_BYTES } from "@/lib/hr-documents";

const FIELDS = "id, company, full_name, position, client_id, hr_documents(id, category, label, file_name, created_at)";

/** Employees and their documents. Row-level rules return nothing to anyone but a reviewer. */
export const listHrEmployees = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "reviewer")
      .maybeSingle();
    if (!role) return { allowed: false as const, employees: [], clients: [] };
    const [employees, clients] = await Promise.all([
      context.supabase
        .from("hr_employees")
        .select(FIELDS)
        .order("created_at", { referencedTable: "hr_documents", ascending: false })
        .limit(1000),
      // Companies of client accounts, to choose whose space shows an employee. The reviewer's own are left out.
      context.supabase.from("client_companies").select("id, user_id, name").neq("user_id", context.userId).order("name").limit(1000),
    ]);
    if (employees.error || clients.error) throw new Error("Impossible de charger les documents RH.");
    return { allowed: true as const, employees: employees.data, clients: clients.data };
  });

export const saveHrEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid().optional(),
      // A client account's company: the employee then shows in that client's space. Null keeps it to the firm.
      client_company_id: z.string().uuid().nullable(),
      company: z.string().trim().max(180),
      full_name: z.string().trim().min(1).max(180),
      position: z.string().trim().max(180),
    }),
  )
  .handler(async ({ data, context }) => {
    const { id, client_company_id, ...typed } = data;
    let fields = { ...typed, client_id: null as string | null };
    if (client_company_id) {
      // Read as the caller: only a reviewer sees another account's companies.
      const { data: chosen } = await context.supabase.from("client_companies").select("user_id, name").eq("id", client_company_id).maybeSingle();
      if (!chosen) throw new Error("Le salarié n’a pas pu être enregistré.");
      fields = { ...typed, company: chosen.name, client_id: chosen.user_id };
    }
    if (!fields.company) throw new Error("Indiquez l’entreprise du salarié.");
    const { data: rows, error } = id
      ? await context.supabase.from("hr_employees").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", id).select("id")
      : await context.supabase.from("hr_employees").insert({ ...fields, created_by: context.userId }).select("id");
    if (error || !rows?.length) throw new Error("Le salarié n’a pas pu être enregistré.");
    return { ok: true };
  });

/** Records a file already placed in the employee's private folder. Row-level rules check the caller is a reviewer and the folder matches. */
export const recordHrDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      employee_id: z.string().uuid(),
      category: z.enum(HR_CATEGORIES),
      label: z.string().trim().max(160),
      file_name: z.string().trim().min(1).max(200),
      storage_path: z.string().min(10).max(400),
      size_bytes: z.number().int().positive().max(MAX_HR_FILE_BYTES),
      content_type: z.enum(HR_FILE_TYPES),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("hr_documents").insert({ ...data, uploaded_by: context.userId });
    if (error) throw new Error("Le document n’a pas pu être déposé.");
    return { ok: true };
  });

/** The caller's own employees and their documents, read-only. Row-level rules return only employees linked to their account. */
export const listMyHrEmployees = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hr_employees")
      .select("id, company, full_name, position, hr_documents(id, category, label, file_name, created_at)")
      .eq("client_id", context.userId)
      .order("created_at", { referencedTable: "hr_documents", ascending: false })
      .limit(1000);
    if (error) throw new Error("Impossible de charger vos documents RH.");
    return data;
  });
