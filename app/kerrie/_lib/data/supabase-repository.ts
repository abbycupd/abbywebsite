import type { BaseRecord, CollectionMap, CollectionName, Person } from "../types";
import { COLLECTIONS, PERSON_IDS } from "../types";
import { storage } from "../storage";
import type { ConnectResult, KerrieRepository } from "./repository";
import { RepositoryError } from "./repository";

/**
 * The private backend: two accounts, one table, rules enforced in the database
 * (supabase/realville.sql). The key used here is the project's public one. It
 * identifies the project and grants nothing; every request carries the
 * signed-in person's own token and Postgres decides.
 *
 * Plain fetch rather than supabase-js: a few endpoints don't need a library,
 * and the notes CMS on the same site keeps its own separate session.
 * Nothing private is kept in this browser except that session.
 */
interface Session {
  access: string;
  refresh: string;
  expiresAt: number; // ms
  user: string;
}
interface Row {
  collection: CollectionName;
  id: string;
  data: Record<string, unknown>;
  version: number;
  created_at: string;
  created_by: Person | null;
  changed_at: string;
  changed_by: Person | null;
  deleted_at: string | null;
}
type Rec = BaseRecord & Record<string, unknown>;

const SESSION_KEY = "realville:session";
const LOCK = "realville:refresh";
const PAGE = 500;
const POLL_MS = 15_000;
/** Look back a little each time, for saves that were mid-flight last time. */
const OVERLAP_MS = 10_000;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export class SupabaseRepository implements KerrieRepository {
  readonly source = {
    kind: "supabase" as const,
    label: "Private · just the two of us",
    detail: "Everything here is kept in our own private database. It only opens for our two accounts.",
  };

  private session: Session | null;
  private rows = new Map<CollectionName, Map<string, Row>>();
  private since = "";
  private loaded = false;
  private saving = new Set<Promise<unknown>>();
  private listeners = new Set<(c: CollectionName) => void>();
  private ended = new Set<() => void>();
  private pictures = new Map<string, Promise<string>>(); // path → blob: URL
  private kept = new Map<string, string>(); // data: URL → bucket:path

  constructor(private readonly url: string, private readonly key: string) {
    this.session = this.stored();
  }

  static fromEnv() {
    // The same project as the notes, unless this build names another one.
    const url = process.env.NEXT_PUBLIC_KERRIE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_KERRIE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new RepositoryError("The private database hasn't been set up for this build.");
    return new SupabaseRepository(url.replace(/\/+$/, ""), key);
  }

  /* ───────────── signing in and out ───────────── */

  async connect(): Promise<ConnectResult> {
    if (!this.session) return { status: "needs-sign-in" };
    let person: string | undefined;
    try {
      const found = await this.api<{ person: string }[]>(`/rest/v1/rv_members?select=person&user_id=eq.${this.session.user}`);
      person = found[0]?.person;
    } catch (err) {
      if (err instanceof RepositoryError && err.code === "not-signed-in") return { status: "needs-sign-in" };
      throw err;
    }
    if (!person || !(PERSON_IDS as string[]).includes(person)) {
      await this.signOut();
      return { status: "denied", message: "That account isn't one of the two with a key." };
    }
    await this.loadEverything();
    return { status: "ready", person: person as Person };
  }

  async signIn(email: string, password: string): Promise<void> {
    const res = await this.fetch("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: email.trim(), password }) });
    if (!res.ok) {
      throw res.status === 429
        ? new RepositoryError("Too many goes. Wait a few minutes and try again.", "forbidden")
        : res.status >= 500
          ? new RepositoryError("Couldn't reach the gate just now. Try again in a minute.", "network")
          : new RepositoryError("That email and password don't match.", "forbidden");
    }
    this.keep(await res.json());
  }

  async signOut(): Promise<void> {
    await Promise.allSettled(Array.from(this.saving)); // let the last save land first
    const token = this.session?.access;
    this.forget();
    if (token) await this.fetch("/auth/v1/logout?scope=local", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined);
  }

  async changePassword(password: string): Promise<void> {
    await this.api("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password }) });
  }

  /** Called when the session ends, here or in another tab. */
  onSignedOut(fn: () => void): () => void {
    this.ended.add(fn);
    return () => this.ended.delete(fn);
  }

  private stored(): Session | null {
    try {
      const s = JSON.parse(storage.getItem(SESSION_KEY) ?? "null") as Session | null;
      return s && s.access && s.refresh && s.user ? s : null;
    } catch {
      return null;
    }
  }
  private keep(t: { access_token: string; refresh_token: string; expires_in: number; user: { id: string } }) {
    this.session = { access: t.access_token, refresh: t.refresh_token, expiresAt: Date.now() + t.expires_in * 1000, user: t.user.id };
    storage.setItem(SESSION_KEY, JSON.stringify(this.session));
  }
  private forget() {
    this.session = null;
    this.rows.clear();
    this.since = "";
    this.loaded = false;
    this.emptyPockets();
    storage.removeItem(SESSION_KEY);
  }

  /** Nothing of ours stays behind in this tab or this browser. */
  private emptyPockets() {
    this.pictures.forEach((p) => p.then((u) => URL.revokeObjectURL(u)).catch(() => undefined));
    this.pictures.clear();
    this.kept.clear();
    window.dispatchEvent(new Event("realville:signed-out"));
    storage.removeItem("kerrie:v1:me");
    try {
      sessionStorage.removeItem("realville:where");
    } catch {
      /* storage refused: there was nothing to keep */
    }
  }

  /** A token that's good for at least another minute. Tabs take turns to refresh. */
  private async token(): Promise<string> {
    const fresh = () => !!this.session && this.session.expiresAt - Date.now() > 60_000;
    if (fresh()) return this.session!.access;
    const renew = async () => {
      this.session = this.stored(); // another tab may have just done it
      if (fresh()) return;
      if (!this.session) throw new RepositoryError("You've been signed out.", "not-signed-in");
      const res = await this.fetch("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: this.session.refresh }) });
      if (res.ok) return this.keep(await res.json());
      if (res.status >= 500 || res.status === 429) throw new RepositoryError("Couldn't reach the town just now.", "network");
      this.forget();
      this.ended.forEach((fn) => fn());
      throw new RepositoryError("You've been signed out.", "not-signed-in");
    };
    if (navigator.locks) await navigator.locks.request(LOCK, renew);
    else await renew();
    return this.session!.access;
  }

  /* ───────────── reading ───────────── */

  async list<K extends CollectionName>(collection: K): Promise<CollectionMap[K][]> {
    return Array.from(this.rows.get(collection)?.values() ?? [])
      .filter((r) => !r.deleted_at)
      .map((r) => this.toRecord(r)) as unknown as CollectionMap[K][];
  }

  private toRecord(r: Row): Rec {
    const d = r.data as Partial<Rec>;
    return { ...d, id: r.id, createdAt: d.createdAt || r.created_at, updatedAt: d.updatedAt || r.changed_at, createdBy: r.created_by, updatedBy: r.changed_by };
  }

  private async loadEverything() {
    const next = new Map<CollectionName, Map<string, Row>>();
    let newest = "";
    for (let from = 0; ; ) {
      const page = await this.api<Row[]>(`/rest/v1/rv_records?select=*&deleted_at=is.null&order=collection,id&limit=${PAGE}&offset=${from}`);
      for (const r of page) {
        if (!next.has(r.collection)) next.set(r.collection, new Map());
        next.get(r.collection)!.set(r.id, r);
        if (r.changed_at > newest) newest = r.changed_at;
      }
      from += page.length;
      if (!page.length) break;
    }
    this.rows = next;
    this.since = newest;
    this.loaded = true;
  }

  /** Takes in newer rows; says which collections actually changed. */
  private absorb(rows: Row[]): Set<CollectionName> {
    const touched = new Set<CollectionName>();
    for (const r of rows) {
      if (!COLLECTIONS.includes(r.collection)) continue;
      if (!this.rows.has(r.collection)) this.rows.set(r.collection, new Map());
      const shelf = this.rows.get(r.collection)!;
      if ((shelf.get(r.id)?.version ?? 0) >= r.version) continue;
      shelf.set(r.id, r);
      touched.add(r.collection);
    }
    return touched;
  }

  private async poll() {
    const q = this.since ? `&changed_at=gte.${encodeURIComponent(new Date(Date.parse(this.since) - OVERLAP_MS).toISOString())}` : "";
    const rows: Row[] = [];
    for (;;) {
      const page = await this.api<Row[]>(`/rest/v1/rv_records?select=*&order=changed_at,collection,id&limit=${PAGE}&offset=${rows.length}${q}`);
      rows.push(...page);
      if (page.length < PAGE / 5) break; // the server may cap pages lower than we ask for
    }
    if (!this.loaded) return;
    const touched = this.absorb(rows);
    for (const r of rows) if (r.changed_at > this.since) this.since = r.changed_at;
    touched.forEach((c) => this.listeners.forEach((fn) => fn(c)));
  }

  /* ───────────── writing ───────────── */

  async saveMany<K extends CollectionName>(collection: K, records: CollectionMap[K][]): Promise<void> {
    const items = (await Promise.all((records as unknown as Rec[]).map((r) => this.putPhotosAway(r)))).map((rec) => {
      // Signatures come from the database, so they're never sent.
      const { id, createdBy: _c, updatedBy: _u, ...data } = rec;
      const had = this.rows.get(collection)?.get(id);
      if (!had || had.deleted_at) return { id, set: data, drop: [], full: true };
      const base = { createdAt: had.created_at, updatedAt: had.changed_at, ...had.data } as Record<string, unknown>;
      const changed = Object.entries(data).filter(([key, v]) => v !== undefined && !same(v, base[key]));
      const drop = Object.keys(had.data).filter((key) => !(key in data) || (data as Record<string, unknown>)[key] === undefined);
      return { id, set: Object.fromEntries(changed), drop, full: false };
    });
    const send = items.filter((i) => i.full || i.drop.length || Object.keys(i.set).length);
    if (!send.length) return;
    const body = JSON.stringify({ p_collection: collection, p_items: send });
    // Small saves are allowed to finish after the page has closed.
    const job = this.api<Row[]>("/rest/v1/rpc/rv_save", { method: "POST", body, keepalive: body.length < 50_000 });
    this.saving.add(job);
    try {
      this.absorb(await job);
    } catch (err) {
      await this.poll().catch(() => undefined); // it may have been refused because there's something newer
      throw err;
    } finally {
      this.saving.delete(job);
    }
  }

  async remove<K extends CollectionName>(collection: K, id: string): Promise<void> {
    const rows = await this.api<Row[]>(`/rest/v1/rv_records?collection=eq.${collection}&id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    });
    this.absorb(rows);
  }

  subscribe(listener: (collection: CollectionName) => void): () => void {
    this.listeners.add(listener);
    let busy = false;
    const look = () => {
      if (busy || document.hidden || !this.loaded) return;
      busy = true;
      this.poll()
        .catch(() => undefined) // offline for a moment; the next one will catch up
        .finally(() => (busy = false));
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SESSION_KEY) return;
      const next = this.stored();
      if (this.session && next?.user !== this.session.user) {
        this.session = next;
        this.rows.clear();
        this.loaded = false;
        this.emptyPockets();
        this.ended.forEach((fn) => fn());
      } else this.session = next;
    };
    const timer = window.setInterval(look, POLL_MS);
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    window.addEventListener("storage", onStorage);
    return () => {
      this.listeners.delete(listener);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("focus", look);
      window.removeEventListener("storage", onStorage);
    };
  }

  /* ───────────── pictures ───────────── */

  async picture(src: string): Promise<string> {
    if (!src.startsWith("bucket:")) return src;
    const path = src.slice(7);
    let job = this.pictures.get(path);
    if (!job) {
      job = (async () => {
        const token = await this.token();
        const res = await this.fetch(`/storage/v1/object/authenticated/realville/${path}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new RepositoryError("Couldn't fetch that picture.", "network");
        return URL.createObjectURL(await res.blob());
      })();
      job.catch(() => this.pictures.delete(path)); // worth another go next time
      this.pictures.set(path, job);
    }
    return job;
  }

  async keepPicture(dataUrl: string): Promise<string> {
    const done = this.kept.get(dataUrl);
    if (done) return done;
    const blob = await (await fetch(dataUrl)).blob();
    const kind = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    const path = `photos/${crypto.randomUUID()}.${kind}`;
    const token = await this.token();
    const res = await this.fetch(`/storage/v1/object/realville/${path}`, { method: "POST", body: blob, headers: { Authorization: `Bearer ${token}`, "Content-Type": blob.type } });
    if (!res.ok) throw new RepositoryError(res.status === 413 ? "That picture is too big." : "Couldn't put that picture away. Try again in a moment.", "network");
    this.kept.set(dataUrl, `bucket:${path}`);
    return `bucket:${path}`;
  }

  /** Photos go to the private bucket; the record only keeps where they are. */
  private async putPhotosAway(rec: Rec): Promise<Rec> {
    const photos = rec.photos as { src: string }[] | undefined;
    if (!Array.isArray(photos) || !photos.some((p) => p.src.startsWith("data:"))) return rec;
    return { ...rec, photos: await Promise.all(photos.map(async (p) => (p.src.startsWith("data:") ? { ...p, src: await this.keepPicture(p.src) } : p))) };
  }

  /* ───────────── plumbing ───────────── */

  private async fetch(path: string, init: RequestInit = {}): Promise<Response> {
    try {
      return await fetch(this.url + path, { ...init, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", headers: { apikey: this.key, "Content-Type": "application/json", ...(init.headers as Record<string, string>) } });
    } catch {
      throw new RepositoryError("Couldn't reach the town. Are you online?", "network");
    }
  }

  private async api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = await this.token();
    const res = await this.fetch(path, { ...init, headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
    if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;
    const { code = "", message = "", msg = "" } = (await res.json().catch(() => ({}))) as { code?: string | number; message?: string; msg?: string };
    if (res.status === 401) {
      this.forget();
      this.ended.forEach((fn) => fn());
      throw new RepositoryError("You've been signed out.", "not-signed-in");
    }
    if (path.startsWith("/auth/")) throw new RepositoryError(msg || "That didn't work.");
    if (code === "42501") throw new RepositoryError(/^(that|you) /.test(message) ? `Not allowed: ${message}.` : "Not allowed.", "forbidden");
    if (code === "23505") throw new RepositoryError("There's already one of those.");
    if (code === "P0002") throw new RepositoryError("That's just been removed.");
    if (code === "23514") throw new RepositoryError("That's too big to keep. Try fewer or smaller photos.", "storage-full");
    if (code === "22023") throw new RepositoryError(message);
    throw new RepositoryError("That didn't save. Try again in a moment.", "network");
  }
}
