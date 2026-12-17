/**
 * Reading deep-link parameters (`?note=…`, `#memory-…`).
 *
 * On the real site these are ordinary query strings and hashes. The private
 * preview build routes on the hash instead, so it stashes the query and anchor
 * on `window` (see scripts/kerrie-preview) and these helpers read from there.
 */
type PreviewWindow = Window & { __kerriePreview?: { query: string; anchor: string } };

export function currentQuery(): URLSearchParams {
  const p = (window as PreviewWindow).__kerriePreview;
  return new URLSearchParams(p ? p.query : window.location.search);
}

export function currentAnchor(): string {
  const p = (window as PreviewWindow).__kerriePreview;
  return p ? p.anchor : window.location.hash.slice(1);
}

/** Drops one-shot parameters (like `?new=1`) so a refresh doesn't repeat them. */
export function clearQuery() {
  const p = (window as PreviewWindow).__kerriePreview;
  if (p) p.query = "";
  else window.history.replaceState(null, "", window.location.pathname + window.location.hash);
}
