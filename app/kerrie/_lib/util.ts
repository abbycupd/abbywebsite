/** Small, dependency-free helpers shared across the private section. */

export function newId(prefix = ""): string {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  const id =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix + id;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Today's date as YYYY-MM-DD in the viewer's local time zone. */
export function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Parse YYYY-MM-DD as a local date (avoids the UTC off-by-one). */
export function parseDay(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/**
 * Day, month and (if known) year of a stored date. Dates we only know the day
 * and month of are stored as --MM-DD (ISO 8601's "no year" form), so no year
 * ever has to be made up.
 */
export function dateParts(iso: string): { y: number | null; m: number; d: number } | null {
  const full = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (full) return { y: Number(full[1]), m: Number(full[2]), d: Number(full[3]) };
  const noYear = /^--(\d{2})-(\d{2})$/.exec(iso);
  if (noYear) return { y: null, m: Number(noYear[1]), d: Number(noYear[2]) };
  return null;
}

export function formatDay(iso: string, opts: { short?: boolean } = {}): string {
  const p = dateParts(iso);
  if (p && p.y === null) return new Date(2000, p.m - 1, p.d).toLocaleDateString("en-GB", { day: "numeric", month: opts.short ? "short" : "long" });
  const d = parseDay(iso);
  if (!d) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(opts.short ? {} : { year: "numeric" }),
  });
}

export function monthLabel(iso: string): string {
  const d = parseDay(iso);
  if (!d) return "Undated";
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

/** Deterministic 32-bit hash — used for stable "random" rotations, pins, tape. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Seeded PRNG (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * Days until the next yearly return of a date, and which one it will be.
 * `years` is null when the date was stored without a year.
 */
export function nextAnniversary(iso: string, today: Date): { days: number; years: number | null } | null {
  const p = dateParts(iso);
  if (!p) return null;
  const next = new Date(today.getFullYear(), p.m - 1, p.d);
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  const days = Math.round((next.getTime() - today.getTime()) / 86400000);
  return { days, years: p.y === null ? null : next.getFullYear() - p.y };
}
