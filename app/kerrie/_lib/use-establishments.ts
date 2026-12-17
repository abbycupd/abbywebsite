"use client";

import { useCallback, useMemo } from "react";
import { useCollection } from "./store";
import { blankEstablishment, findByName } from "./establishments";
import type { Establishment } from "./types";

const META = { createdAt: "", updatedAt: "", createdBy: null, updatedBy: null } as const;

/**
 * The shared list of cafés and bakeries. `ensure` finds a place by name or
 * creates it, so the Coffee Trail and the Bakery List never make duplicates.
 */
export function useEstablishments() {
  const { items, save, remove } = useCollection("establishments");
  const byId = useMemo(() => new Map(items.map((e) => [e.id, e])), [items]);

  const ensure = useCallback(
    async (name: string, location: string, patch: Partial<Establishment> = {}): Promise<Establishment | null> => {
      const where = location.trim();
      const found = findByName(items, name);
      if (found) {
        const next: Establishment = { ...found, ...(where && where !== found.location ? { location: where } : {}), ...patch };
        const changed = (Object.keys(next) as (keyof Establishment)[]).some((key) => next[key] !== found[key]);
        if (!changed) return found;
        return (await save(next)) ? next : null;
      }
      const e = { ...META, ...blankEstablishment(name, where), ...patch } as Establishment;
      return (await save(e)) ? e : null;
    },
    [items, save],
  );

  /** The place's name, falling back to the name an older row carried itself. */
  const nameOf = useCallback((id: string, fallback = "") => byId.get(id)?.name ?? fallback, [byId]);

  return { items, byId, ensure, nameOf, save, remove };
}
