import type { KerrieRepository } from "./data/repository";
import { COLLECTIONS, type BaseRecord, type CollectionMap, type CollectionName, type Person } from "./types";
import { nowIso } from "./util";

/*
 * Town records: everything in one file, pictures included, and a careful way
 * back in. Putting a file back only ever adds what's missing. It never
 * replaces something newer, and never writes on the other person's behalf.
 */
type AnyRecord = BaseRecord & Record<string, unknown>;
export interface TownRecords {
  realville: 1;
  savedAt: string;
  savedBy: Person;
  collections: Partial<Record<CollectionName, AnyRecord[]>>;
  /** Pictures by where they were kept, as data: URLs. */
  pictures: Record<string, string>;
}

/** Every `bucket:` picture a record mentions. */
export function picturesIn(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (typeof value === "string") {
    if (value.startsWith("bucket:")) out.add(value);
  } else if (value && typeof value === "object") Object.values(value).forEach((v) => picturesIn(v, out));
  return out;
}

const asDataUrl = (blob: Blob) =>
  new Promise<string>((ok, no) => {
    const f = new FileReader();
    f.onload = () => ok(String(f.result));
    f.onerror = () => no(new Error("picture"));
    f.readAsDataURL(blob);
  });

export async function gather(repo: KerrieRepository, me: Person, withPictures: boolean, onStep: (text: string) => void): Promise<{ records: TownRecords; missing: number }> {
  const collections: TownRecords["collections"] = {};
  for (const c of COLLECTIONS) collections[c] = (await repo.list(c)) as unknown as AnyRecord[];
  const pictures: Record<string, string> = {};
  let missing = 0;
  if (withPictures) {
    const all = Array.from(picturesIn(collections));
    for (let i = 0; i < all.length; i++) {
      onStep(`fetching picture ${i + 1} of ${all.length}`);
      try {
        pictures[all[i]] = await asDataUrl(await (await fetch(await repo.picture(all[i]))).blob());
      } catch {
        missing++;
      }
    }
  }
  return { records: { realville: 1, savedAt: nowIso(), savedBy: me, collections, pictures }, missing };
}

export function readRecords(text: string): TownRecords | null {
  try {
    const p = JSON.parse(text) as TownRecords;
    if (p.realville !== 1 || !p.collections || typeof p.collections !== "object") return null;
    const clean: TownRecords["collections"] = {};
    for (const c of COLLECTIONS) {
      const list = p.collections[c];
      if (Array.isArray(list)) clean[c] = list.filter((r) => r && typeof r === "object" && typeof r.id === "string" && r.id.length > 0 && r.id.length <= 120);
    }
    return { ...p, collections: clean, pictures: p.pictures && typeof p.pictures === "object" ? p.pictures : {} };
  } catch {
    return null;
  }
}

/** Is this one only the other person's to write? */
export function belongsToOther(c: CollectionName, r: AnyRecord, me: Person): boolean {
  if (c === "letters") return r.from !== me;
  if (c === "songs" || c === "scores") return r.person !== me;
  if (c === "outfits" || c === "bakes") return r.id !== me;
  if (c === "matches") return r.startedBy !== me;
  return false;
}

export interface Comparison { missing: { c: CollectionName; r: AnyRecord }[]; theirs: number; here: number }
export function compare(file: TownRecords, now: { [K in CollectionName]: CollectionMap[K][] }, me: Person): Comparison {
  const out: Comparison = { missing: [], theirs: 0, here: 0 };
  for (const c of COLLECTIONS) {
    const have = new Set((now[c] as BaseRecord[]).map((r) => r.id));
    for (const r of file.collections[c] ?? []) {
      if (have.has(r.id)) out.here++;
      else if (belongsToOther(c, r, me)) out.theirs++;
      else out.missing.push({ c, r });
    }
  }
  return out;
}

/** Swaps stored-picture references for wherever they've just been put. */
function repoint(value: unknown, moved: Map<string, string>): unknown {
  if (typeof value === "string") return moved.get(value) ?? value;
  if (Array.isArray(value)) return value.map((v) => repoint(v, moved));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, repoint(v, moved)]));
  return value;
}

export async function putBack(repo: KerrieRepository, file: TownRecords, list: Comparison["missing"], me: Person, onStep: (text: string) => void): Promise<{ added: number; failed: number }> {
  const moved = new Map<string, string>();
  let added = 0;
  let failed = 0;
  for (let i = 0; i < list.length; i++) {
    const { c, r } = list[i];
    onStep(`putting back ${i + 1} of ${list.length}`);
    for (const p of Array.from(picturesIn(r)))
      if (!moved.has(p) && file.pictures[p]?.startsWith("data:image/")) {
        try {
          moved.set(p, await repo.keepPicture(file.pictures[p]));
        } catch {
          /* the record is still worth having */
        }
      }
    const rec = repoint(r, moved) as AnyRecord;
    const write = (x: AnyRecord) => repo.saveMany(c, [x] as unknown as CollectionMap[typeof c][]);
    try {
      await write(rec);
      added++;
    } catch {
      // The other person's rating is theirs to give, so put the rest back without it.
      const other = me === "abby" ? "Kerrie" : "Abby";
      if (rec[`score${other}`] == null && !rec[`favourite${other}`]) {
        failed++;
        continue;
      }
      try {
        await write({ ...rec, ...(`score${other}` in rec ? { [`score${other}`]: null } : {}), ...(`favourite${other}` in rec ? { [`favourite${other}`]: false } : {}) });
        added++;
      } catch {
        failed++;
      }
    }
  }
  return { added, failed };
}
