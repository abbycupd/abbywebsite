/**
 * Hash routing for the private preview. The artifact host only passes a
 * plain `#name` between the page and its URL, so `/kerrie/notices?note=x`
 * becomes `#notices`, and the query/anchor are kept on `window` where
 * app/kerrie/_lib/url.ts reads them.
 */
type PreviewWindow = Window & { __kerriePreview?: { query: string; anchor: string } };

const listeners = new Set<() => void>();

export function routeOf(href: string): { route: string; query: string; anchor: string } {
  const [beforeHash, anchor = ""] = href.split("#");
  const [path, query = ""] = beforeHash.split("?");
  const route = path.replace(/^\/kerrie\/?/, "").replace(/\/$/, "");
  return { route, query, anchor };
}

export function hrefToHash(href: string) {
  const { route } = routeOf(href);
  return `#${route || "town"}`;
}

export function currentRoute() {
  const h = window.location.hash.slice(1);
  return h === "town" ? "" : h;
}

export function navigate(href: string) {
  if (/^https?:/.test(href)) {
    window.location.href = href;
    return;
  }
  const { route, query, anchor } = routeOf(href);
  (window as PreviewWindow).__kerriePreview = { query, anchor };
  const hash = `#${route || "town"}`;
  if (window.location.hash !== hash) window.location.hash = hash;
  else listeners.forEach((l) => l());
}

export function onNavigate(l: () => void) {
  listeners.add(l);
  window.addEventListener("hashchange", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("hashchange", l);
  };
}
