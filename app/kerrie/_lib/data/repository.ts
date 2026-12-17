import type { CollectionMap, CollectionName, Person } from "../types";

/**
 * The single seam between the UI and wherever the data lives.
 *
 * `SupabaseRepository` is the real thing: our private database and picture
 * store, opened with each person's own login. `LocalRepository` is this
 * browser only, for the made-up demo and the private preview on one computer.
 * UI code only ever talks to this interface via `store.tsx`.
 *
 * Privacy is enforced *behind* this interface, in the database
 * (supabase/realville.sql). Nothing in the site is the lock.
 */
export interface KerrieRepository {
  readonly source: DataSourceInfo;

  /** Called once before any reads. Resolves to who is using the site. */
  connect(): Promise<ConnectResult>;

  list<K extends CollectionName>(collection: K): Promise<CollectionMap[K][]>;

  /** Insert or update by `id`. Records arrive already stamped by the store. */
  saveMany<K extends CollectionName>(collection: K, records: CollectionMap[K][]): Promise<void>;

  remove<K extends CollectionName>(collection: K, id: string): Promise<void>;

  /** Turns a stored picture (`bucket:…`, `art/…`, `data:…`) into something an <img> can show. */
  picture(src: string): Promise<string>;

  /** Puts a picture (a data: URL) away privately and returns what to store in its place. */
  keepPicture(dataUrl: string): Promise<string>;

  /** Notifies when another tab / the other person changed something. */
  subscribe(listener: (collection: CollectionName) => void): () => void;
}

export interface DataSourceInfo {
  kind: "local-demo" | "supabase";
  label: string;
  detail: string;
  /** A small label shown in the corner of the town, if any. */
  badge?: string;
}

/** What a backend with real accounts can also do. */
export interface AccountControls {
  signOut(): Promise<void>;
  changePassword(password: string): Promise<void>;
  onSignedOut(fn: () => void): () => void;
}

export function hasAccounts(repo: KerrieRepository | null): repo is KerrieRepository & AccountControls {
  return !!repo && repo.source.kind === "supabase";
}

export type ConnectResult =
  | { status: "ready"; person: Person | null }
  | { status: "needs-sign-in" }
  | { status: "denied"; message: string };

/** Extra powers only the local prototype has (demo reset, stress test…). */
export interface LocalDemoControls {
  resetDemo(): void;
  clearEverything(): void;
}

export function isLocalDemo(repo: KerrieRepository | null): repo is KerrieRepository & LocalDemoControls {
  return !!repo && repo.source.kind === "local-demo";
}

export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly code: "storage-full" | "not-signed-in" | "forbidden" | "network" | "unknown" = "unknown",
  ) {
    super(message);
    this.name = "RepositoryError";
  }
}
