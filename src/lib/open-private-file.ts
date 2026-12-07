import { supabase } from "@/integrations/supabase/client";

/**
 * Opens a private file from one of the app's own `/api/...` addresses. Call it straight from a click.
 * The file is fetched with the session itself, so there is no link that works without being signed in.
 * PDFs and images open in a tab (opened during the click so the browser allows it); other files are saved.
 */
export async function openPrivateFile(url: string, name: string) {
  const tab = /\.(pdf|png|jpe?g)$/i.test(name) ? window.open("", "_blank") : null;
  if (tab) tab.opener = null;
  try {
    const { data: auth } = await supabase.auth.getSession();
    const token = auth.session?.access_token;
    if (!token) throw new Error("Votre session a expiré. Reconnectez-vous.");
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error("Le document n’a pas pu être ouvert.");
    const blobUrl = URL.createObjectURL(await response.blob());
    if (tab) {
      tab.location.href = blobUrl;
    } else {
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}
