import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const listMissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("missions")
      .select("*, mission_events(id, label, created_at)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Impossible de charger vos demandes.");
    return data;
  });
export const createMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      service_slug: z.string().min(1).max(120),
      title: z.string().min(3).max(180),
      company: z.string().max(180),
      description: z.string().min(10).max(5000),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: mission, error } = await context.supabase
      .from("missions")
      .insert({ ...data, user_id: context.userId, status: "à qualifier" })
      .select()
      .single();
    if (error) throw new Error("Votre demande n’a pas pu être enregistrée.");
    return mission;
  });
