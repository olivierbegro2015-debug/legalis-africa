import { createClient } from "@supabase/supabase-js";

/** Id of the signed-in client behind a raw request's bearer token, or null when there is none. */
export async function signedInUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (token.split(".").length !== 3) return null;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims.sub) return null;
    return data.claims.sub;
  } catch {
    // A token that cannot even be decoded is no sign-in at all, not a server failure.
    return null;
  }
}
