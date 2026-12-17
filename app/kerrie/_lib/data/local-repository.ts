import type { CollectionMap, CollectionName } from "../types";
import { COLLECTIONS } from "../types";
import type { ConnectResult, KerrieRepository, LocalDemoControls } from "./repository";
import { RepositoryError } from "./repository";
import {
  demoBakeries,
  demoCafeVisits,
  demoCookies,
  demoDates,
  demoEstablishments,
  demoLandmarks,
  demoLexicon,
  demoLinks,
  demoMemories,
  demoOutings,
  demoPlaces,
  demoQuotes,
  demoScreenings,
  demoSongs,
  demoWishes,
  demoWords,
} from "./demo-data";
import { demoBeaches, demoBooks, demoDips, demoFeatures, demoFoods, demoLetters, demoMagnets, demoPassages, demoPlans, demoQuiz, demoRecipes, demoTrips } from "./demo-rooms";
import { storage } from "../storage";
import { linkEstablishments } from "../establishments";

/**
 * Prototype storage: this browser's localStorage only.
 * Nothing leaves the device. Each collection is seeded the first time it is
 * seen (so new collections appear in old browsers).
 *
 * The seed is the fictional demo data, unless the page was built as a
 * *private local preview*: then `window.__kerrieSeed` holds our real data,
 * loaded from a git-ignored file next to the page (see
 * scripts/kerrie-preview/build.mjs --private). That file never ships in the
 * public bundle, and its storage keys are kept apart from the demo's.
 */
type Seed = { label: string; key: string; collections: Partial<{ [K in CollectionName]: CollectionMap[K][] }> };

function privateSeed(): Seed | null {
  if (typeof window === "undefined") return null;
  const s = (window as Window & { __kerrieSeed?: Seed }).__kerrieSeed;
  return s && typeof s === "object" && s.collections ? s : null;
}

const DEMO: { [K in CollectionName]: CollectionMap[K][] } = {
  quotes: demoQuotes,
  places: demoPlaces,
  memories: demoMemories,
  wishes: demoWishes,
  establishments: demoEstablishments,
  cafeVisits: demoCafeVisits,
  cookies: demoCookies,
  bakeries: demoBakeries,
  outings: demoOutings,
  words: demoWords,
  dates: demoDates,
  landmarks: demoLandmarks,
  lexicon: demoLexicon,
  songs: demoSongs,
  screenings: demoScreenings,
  links: demoLinks,
  outfits: [],
  bakes: [],
  scores: [],
  matches: [],
  artwork: [],
  decor: [],
  features: demoFeatures,
  books: demoBooks,
  passages: demoPassages,
  quiz: demoQuiz,
  trips: demoTrips,
  beaches: demoBeaches,
  dips: demoDips,
  foods: demoFoods,
  recipes: demoRecipes,
  magnets: demoMagnets,
  plans: demoPlans,
  letters: demoLetters,
};

/** Rows in the seed before this day count as already handed out to older browsers. */
const SEED_LOG_STARTED = "2026-12-16";

export class LocalRepository implements KerrieRepository, LocalDemoControls {
  private readonly seed = privateSeed();
  private readonly prefix = this.seed ? `kerrie:private:${this.seed.key}:` : "kerrie:v2:";

  readonly source = this.seed
    ? {
        kind: "local-demo" as const,
        label: this.seed.label,
        detail: "Our real town, built on this computer only. It is saved in this browser and never published.",
        badge: "private preview · this computer only",
      }
    : {
        kind: "local-demo" as const,
        label: "Prototype · this browser only",
        detail:
          "Everything you add is saved in this browser's local storage. It is not synced anywhere and nobody else can see it.",
        badge: "prototype · made-up data",
      };

  async connect(): Promise<ConnectResult> {
    this.seedIfNeeded();
    this.upgrade();
    return { status: "ready", person: null };
  }

  async list<K extends CollectionName>(collection: K): Promise<CollectionMap[K][]> {
    return this.read(collection);
  }

  async saveMany<K extends CollectionName>(collection: K, records: CollectionMap[K][]): Promise<void> {
    const byId = new Map(this.read(collection).map((r) => [r.id, r]));
    for (const r of records) byId.set(r.id, r);
    this.write(collection, Array.from(byId.values()));
  }

  async remove<K extends CollectionName>(collection: K, id: string): Promise<void> {
    this.write(
      collection,
      this.read(collection).filter((r) => r.id !== id),
    );
  }

  async picture(src: string): Promise<string> {
    return src;
  }

  async keepPicture(dataUrl: string): Promise<string> {
    return dataUrl;
  }

  subscribe(listener: (collection: CollectionName) => void): () => void {
    // Fires when another tab changes storage — a stand-in for "the other
    // person changed something".
    const onStorage = (e: StorageEvent) => {
      if (!e.key?.startsWith(this.prefix)) return;
      const name = e.key.slice(this.prefix.length) as CollectionName;
      if (COLLECTIONS.includes(name)) listener(name);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }

  resetDemo(): void {
    for (const c of COLLECTIONS) storage.removeItem(this.prefix + c);
    storage.removeItem(`${this.prefix}seeded`);
    this.seedIfNeeded();
    this.upgrade();
  }

  clearEverything(): void {
    for (const c of COLLECTIONS) this.write(c, []);
  }

  /* ── internals ── */

  private seedIfNeeded() {
    // Every seeded id is logged once, so rows added to the seed later reach
    // browsers that already have data, without undoing edits or deletions.
    const logKey = `${this.prefix}seeded`;
    let log: Set<string> | null = null;
    try {
      const raw = storage.getItem(logKey);
      log = raw ? new Set(JSON.parse(raw) as string[]) : null;
    } catch {
      log = null;
    }
    const seen = new Set<string>(log ?? []);
    for (const c of COLLECTIONS) {
      const rows = ((this.seed ? this.seed.collections[c] : DEMO[c]) ?? []) as CollectionMap[typeof c][];
      const stored = storage.getItem(this.prefix + c) !== null;
      const have = new Set(stored ? this.read(c).map((r) => r.id) : []);
      const fresh = !stored ? rows : rows.filter((r) => !have.has(r.id) && (log ? !log.has(`${c}/${r.id}`) : r.createdAt >= SEED_LOG_STARTED));
      if (!stored || fresh.length) this.write(c, [...(stored ? this.read(c) : []), ...fresh] as CollectionMap[typeof c][]);
      for (const r of rows) seen.add(`${c}/${r.id}`);
    }
    if (!log || seen.size !== log.size) storage.setItem(logKey, JSON.stringify(Array.from(seen)));
  }

  /** Links coffee visits and bakery entries saved before establishments existed. */
  private upgrade() {
    const now = new Date().toISOString();
    const out = linkEstablishments(
      { establishments: this.read("establishments"), cafeVisits: this.read("cafeVisits"), bakeries: this.read("bakeries") },
      () => ({ createdAt: now, updatedAt: now, createdBy: null, updatedBy: null }),
    );
    if (!out.changed) return;
    this.write("establishments", out.establishments);
    this.write("cafeVisits", out.cafeVisits);
    this.write("bakeries", out.bakeries);
  }

  private read<K extends CollectionName>(collection: K): CollectionMap[K][] {
    try {
      const raw = storage.getItem(this.prefix + collection);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private write<K extends CollectionName>(collection: K, records: CollectionMap[K][]) {
    try {
      storage.setItem(this.prefix + collection, JSON.stringify(records));
    } catch (err) {
      const full = err instanceof DOMException && /quota/i.test(err.name + err.message);
      throw new RepositoryError(
        full
          ? "This browser's storage is full — try fewer or smaller photos."
          : "Couldn't save to this browser's storage.",
        full ? "storage-full" : "unknown",
      );
    }
  }
}
