/** Links people paste in: only ever http(s), and only a few known players get embedded. */

export function safeLink(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") ? u.href : "";
  } catch {
    return "";
  }
}

export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^(www|open|music|m)\./, "");
  } catch {
    return "";
  }
}

/** The official player for a Spotify, Apple Music or YouTube link, if that's what it is. */
export function playerFor(url: string): { src: string; tall: boolean } | null {
  const safe = safeLink(url);
  if (!safe) return null;
  const u = new URL(safe);
  const host = u.hostname.replace(/^www\./, "");
  if (host === "open.spotify.com") {
    const m = /\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/.exec(u.pathname);
    return m ? { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, tall: m[1] !== "track" } : null;
  }
  if (host === "music.apple.com") return { src: `https://embed.music.apple.com${u.pathname}${u.search}`, tall: !u.searchParams.has("i") };
  const id = host === "youtu.be" ? u.pathname.slice(1) : /(^|\.)youtube\.com$/.test(host) ? u.searchParams.get("v") ?? "" : "";
  return /^[\w-]{11}$/.test(id) ? { src: `https://www.youtube-nocookie.com/embed/${id}`, tall: true } : null;
}
