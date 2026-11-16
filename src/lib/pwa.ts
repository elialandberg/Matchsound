/**
 * The only place that registers the service worker. It refuses to register in
 * development, inside iframes (the Lovable editor preview) and on Lovable
 * preview hosts, and removes any stale registration there.
 */

const SW_URL = "/sw.js";
const PAGES_CACHE = "matchsound-pages";
const APP_PAGES = ["/", "/library", "/settings"];

function isPreviewHost(hostname: string): boolean {
  const lovableHost = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(hostname);
  if (lovableHost) {
    const label = hostname.split(".")[0] ?? "";
    if (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label)) return true;
    if (/^project--.+-dev$/.test(label)) return true;
  }
  if (hostname === "lovableproject.com" || hostname.endsWith(".lovableproject.com")) return true;
  if (hostname === "lovableproject-dev.com" || hostname.endsWith(".lovableproject-dev.com"))
    return true;
  if (hostname === "beta.lovable.dev" || hostname.endsWith(".beta.lovable.dev")) return true;
  return false;
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function shouldRefuse(): boolean {
  if (!import.meta.env.PROD) return true;
  if (inIframe()) return true;
  if (isPreviewHost(window.location.hostname.toLowerCase())) return true;
  if (new URLSearchParams(window.location.search).get("sw") === "off") return true;
  return false;
}

async function unregisterAppWorkers() {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    regs
      .filter((r) => {
        const url = (r.active ?? r.waiting ?? r.installing)?.scriptURL ?? "";
        return new URL(url || "about:blank", window.location.href).pathname === SW_URL;
      })
      .map((r) => r.unregister()),
  );
}

/** Store both app pages so the app opens offline even if a page was never visited. */
async function warmPageCache() {
  if (!("caches" in window)) return;
  const cache = await caches.open(PAGES_CACHE);
  await Promise.all(
    APP_PAGES.map(async (path) => {
      try {
        const res = await fetch(path, { credentials: "same-origin", cache: "no-cache" });
        if (res.ok) await cache.put(path, res);
      } catch {
        // offline right now — the next online launch will try again
      }
    }),
  );
}

export async function setupServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    if (shouldRefuse()) {
      await unregisterAppWorkers();
      return;
    }
    await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    await navigator.serviceWorker.ready;
    if (navigator.onLine) await warmPageCache();
  } catch (err) {
    console.warn("Service worker setup failed", err);
  }
}

export type PersistStatus = "persistent" | "best-effort" | "unsupported";

/** Ask the browser not to evict our stored sounds. */
export async function requestPersistentStorage(): Promise<PersistStatus> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return "unsupported";
  try {
    if (await navigator.storage.persisted()) return "persistent";
    return (await navigator.storage.persist()) ? "persistent" : "best-effort";
  } catch {
    return "unsupported";
  }
}
