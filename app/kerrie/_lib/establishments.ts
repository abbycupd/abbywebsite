/**
 * Cafés and bakeries live once, in `establishments`. Coffee visits and Bakery
 * List entries point at them by id, so a bakery that also does a good flat
 * white shows up on both lists without being stored twice.
 *
 * Pure functions only, so they can run anywhere (the local prototype, tests).
 */
import type { Bakery, CafeVisit, Establishment } from "./types";
import { newId } from "./util";

export const nameKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function blankEstablishment(name: string, location = ""): Omit<Establishment, "createdAt" | "updatedAt" | "createdBy" | "updatedBy"> {
  return { id: newId("est-"), name: name.trim(), location: location.trim(), favourite: false, wantCafe: false, marker: "", notes: "" };
}

/** Looks a place up by name (case- and spacing-insensitive). */
export function findByName(list: Establishment[], name: string): Establishment | undefined {
  const k = nameKey(name);
  return k ? list.find((e) => nameKey(e.name) === k) : undefined;
}

/**
 * Upgrades data written before establishments existed: older visits and
 * bakery entries carried the place's name themselves. Each name becomes one
 * establishment; "want" visit rows become `wantCafe` and are dropped.
 * Already-linked rows are left alone, so running it twice changes nothing.
 */
export function linkEstablishments(input: { establishments: Establishment[]; cafeVisits: CafeVisit[]; bakeries: Bakery[] }, stamp: () => Pick<Establishment, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">) {
  const establishments = input.establishments.map((e) => ({ ...e }));
  const byId = new Set(establishments.map((e) => e.id));
  let changed = false;

  const ensure = (name: string, location: string): Establishment | null => {
    if (!name.trim()) return null;
    const found = findByName(establishments, name);
    if (found) {
      if (!found.location && location.trim()) {
        Object.assign(found, { location: location.trim() });
        changed = true;
      }
      return found;
    }
    const e = { ...blankEstablishment(name, location), ...stamp() } as Establishment;
    establishments.push(e);
    byId.add(e.id);
    changed = true;
    return e;
  };

  const cafeVisits: CafeVisit[] = [];
  for (const v of input.cafeVisits) {
    if (v.establishmentId && byId.has(v.establishmentId)) {
      cafeVisits.push(v);
      continue;
    }
    const e = ensure(v.cafe ?? "", v.location ?? "");
    changed = true;
    if (!e) continue;
    if (v.status === "want") {
      if (!e.wantCafe) Object.assign(e, { wantCafe: true, notes: e.notes || v.notes });
      continue;
    }
    cafeVisits.push({ ...v, establishmentId: e.id, status: "visited", order: v.order ?? "" });
  }

  const bakeries: Bakery[] = [];
  for (const b of input.bakeries) {
    if (b.establishmentId && byId.has(b.establishmentId)) {
      bakeries.push(b);
      continue;
    }
    const e = ensure(b.name ?? "", b.location ?? "");
    changed = true;
    if (e) bakeries.push({ ...b, establishmentId: e.id });
  }

  return { establishments, cafeVisits, bakeries, changed };
}
