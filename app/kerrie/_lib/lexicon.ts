"use client";

import { useMemo } from "react";
import { useData } from "./store";
import { LEXICON_DEFAULTS, type LexiconKey } from "./data/demo-data";
import { storage } from "./storage";

export type Lexicon = Record<LexiconKey, string>;

/**
 * The town's private vocabulary: sign text, nicknames and in-jokes. Code only
 * knows generic defaults; the real words arrive from the (private) data layer
 * as `lexicon` rows keyed by id, so they never sit in the public bundle.
 */
export function useLexicon(): Lexicon {
  const { data } = useData();
  return useMemo(() => {
    const out: Lexicon = { ...LEXICON_DEFAULTS };
    for (const e of data.lexicon) {
      if (e.id in out && e.value.trim()) out[e.id as LexiconKey] = e.value;
    }
    return out;
  }, [data.lexicon]);
}

export { LEXICON_DEFAULTS, type LexiconKey };

/** Small per-browser counters (dog pats, sightings) for the Gazette. */
export function bumpCounter(name: string): number {
  try {
    const key = `kerrie:v2:count:${name}`;
    const n = Number(storage.getItem(key) ?? 0) + 1;
    storage.setItem(key, String(n));
    return n;
  } catch {
    return 0;
  }
}

export function readCounter(name: string): number {
  try {
    return Number(storage.getItem(`kerrie:v2:count:${name}`) ?? 0) || 0;
  } catch {
    return 0;
  }
}
