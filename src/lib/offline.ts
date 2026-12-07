// Offline support for the published site only. The single place that registers the app's service worker.
const SW_URL = "/sw.js";
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PREVIEW_DOMAINS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PROJECT_ID = "6b5abf61-9b04-4953-8a7b-bcbbed1b8415";

/** True where a worker must never run: development, the editor's previews and iframes, or when `?sw=off` asks to switch it off. */
export function offlineRefused(hostname: string, search: string, inIframe: boolean, prod: boolean): boolean {
  const host = hostname.toLowerCase();
  const label = host.split(".")[0] ?? "";
  const onLovableDomain = PREVIEW_DOMAINS.some((d) => host.endsWith(d));
  return (
    !prod ||
    inIframe ||
    (onLovableDomain && PREVIEW_LABEL.test(label)) ||
    (onLovableDomain && label === `project--${PROJECT_ID}-dev`) ||
    host === "lovableproject.com" ||
    host.endsWith(".lovableproject.com") ||
    host === "lovableproject-dev.com" ||
    host.endsWith(".lovableproject-dev.com") ||
    host === "beta.lovable.dev" ||
    host.endsWith(".beta.lovable.dev") ||
    new URLSearchParams(search).get("sw") === "off"
  );
}

/** Registers the worker on the published site; anywhere else, removes one left over from an earlier visit. */
export async function setUpOffline(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  let inIframe = true;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }
  if (offlineRefused(window.location.hostname, window.location.search, inIframe, import.meta.env.PROD)) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((r) => (r.active ?? r.waiting ?? r.installing)?.scriptURL.endsWith(SW_URL))
        .map((r) => r.unregister()),
    );
    return;
  }
  const registration = await navigator.serviceWorker.register(SW_URL);
  // The worker keeps only pages loaded after it took control: add the page that brought the visitor here.
  try {
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    if (!(await cache.match(window.location.pathname))) await cache.add(window.location.pathname);
  } catch {
    // Offline copy of this page is a bonus; the site works without it.
  }
}
