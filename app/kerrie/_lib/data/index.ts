import type { KerrieRepository } from "./repository";
import { LocalRepository } from "./local-repository";

/**
 * Picks the backend at build time.
 *
 *   (unset)          → LocalRepository: this browser only, fictional demo data
 *   "supabase"       → SupabaseRepository: the private database, two accounts only
 *
 * The real adapter is loaded lazily so the prototype never runs it.
 */
export async function createRepository(): Promise<KerrieRepository> {
  if (process.env.NEXT_PUBLIC_KERRIE_DATA_SOURCE === "supabase") {
    const { SupabaseRepository } = await import("./supabase-repository");
    return SupabaseRepository.fromEnv();
  }
  return new LocalRepository();
}

export type { KerrieRepository } from "./repository";
