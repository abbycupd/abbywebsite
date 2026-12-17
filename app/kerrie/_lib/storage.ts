/**
 * localStorage, or an in-memory stand-in when the browser refuses it
 * (private modes, sandboxed frames). Nothing here is the source of truth
 * once the private data layer is connected.
 */
const memory = new Map<string, string>();

function real(): Storage | null {
  try {
    const k = "kerrie:probe";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    return null;
  }
}

let cached: Storage | null | undefined;
const ls = () => (cached === undefined ? (cached = typeof window === "undefined" ? null : real()) : cached);

export const storage = {
  getItem(key: string): string | null {
    const s = ls();
    try {
      return s ? s.getItem(key) : memory.get(key) ?? null;
    } catch {
      return memory.get(key) ?? null;
    }
  },
  /** Throws on quota errors so callers can explain what happened. */
  setItem(key: string, value: string) {
    const s = ls();
    if (s) s.setItem(key, value);
    else memory.set(key, value);
  },
  removeItem(key: string) {
    const s = ls();
    try {
      if (s) s.removeItem(key);
    } catch {
      /* ignore */
    }
    memory.delete(key);
  },
};
