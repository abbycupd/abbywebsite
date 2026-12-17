"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { BaseRecord, CollectionMap, CollectionName, Person } from "./types";
import { COLLECTIONS } from "./types";
import { createRepository, type KerrieRepository } from "./data";
import { hasAccounts } from "./data/repository";
import { nowIso } from "./util";
import { storage } from "./storage";

type Collections = { [K in CollectionName]: CollectionMap[K][] };
const EMPTY = Object.fromEntries(COLLECTIONS.map((c) => [c, []])) as unknown as Collections;

export type Status = "loading" | "needs-sign-in" | "denied" | "ready" | "error";

interface DataContextValue {
  data: Collections;
  status: Status;
  error: string | null;
  repo: KerrieRepository | null;
  me: Person;
  setMe: (p: Person) => void;
  save: <K extends CollectionName>(c: K, records: CollectionMap[K] | CollectionMap[K][], opts?: { touch?: boolean }) => Promise<boolean>;
  remove: <K extends CollectionName>(c: K, id: string) => Promise<boolean>;
  reload: (c?: CollectionName) => Promise<void>;
  /** Resolves to what went wrong, or null. */
  signIn: (email?: string, password?: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

const ME_KEY = "kerrie:v1:me";

export function DataProvider({ children, onError }: { children: ReactNode; onError?: (msg: string) => void }) {
  const [data, setData] = useState<Collections>(EMPTY);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [repo, setRepo] = useState<KerrieRepository | null>(null);
  const [me, setMeState] = useState<Person>("abby");
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const fail = useCallback((err: unknown) => {
    const msg = err instanceof Error ? err.message : "Something went wrong.";
    setError(msg);
    onErrorRef.current?.(msg);
  }, []);

  const loadAll = useCallback(async (r: KerrieRepository) => {
    const entries = await Promise.all(COLLECTIONS.map(async (c) => [c, await r.list(c)] as const));
    setData(Object.fromEntries(entries) as unknown as Collections);
  }, []);

  const connect = useCallback(
    async (r: KerrieRepository) => {
      const result = await r.connect();
      if (result.status === "needs-sign-in") return setStatus("needs-sign-in");
      if (result.status === "denied") {
        setError(result.message);
        return setStatus("denied");
      }
      if (result.person) setMeState(result.person);
      await loadAll(r);
      setStatus("ready");
    },
    [loadAll],
  );

  useEffect(() => {
    const stored = storage.getItem(ME_KEY);
    if (stored === "abby" || stored === "kerrie") setMeState(stored);
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let unwatch: (() => void) | undefined;
    (async () => {
      try {
        const r = await createRepository();
        if (cancelled) return;
        setRepo(r);
        // Signed out (here, in another tab, or by the server): put everything away.
        if (hasAccounts(r))
          unwatch = r.onSignedOut(() => {
            setData(EMPTY);
            setStatus("needs-sign-in");
          });
        await connect(r);
        unsubscribe = r.subscribe(async (c) => {
          const items = await r.list(c);
          setData((d) => ({ ...d, [c]: items }));
        });
      } catch (err) {
        fail(err);
        setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      unsubscribe?.();
      unwatch?.();
    };
  }, [connect, fail]);

  const setMe = useCallback((p: Person) => {
    setMeState(p);
    storage.setItem(ME_KEY, p);
  }, []);

  const reload = useCallback(
    async (c?: CollectionName) => {
      if (!repo) return;
      if (!c) return loadAll(repo);
      const items = await repo.list(c);
      setData((d) => ({ ...d, [c]: items }));
    },
    [repo, loadAll],
  );

  const save = useCallback<DataContextValue["save"]>(
    async (c, input, opts = {}) => {
      if (!repo) return false;
      const touch = opts.touch ?? true;
      const now = nowIso();
      const records = (Array.isArray(input) ? input : [input]).map((r) => {
        const rec = r as BaseRecord;
        return {
          ...r,
          createdAt: rec.createdAt || now,
          createdBy: rec.createdBy ?? me,
          updatedAt: touch || !rec.updatedAt ? now : rec.updatedAt,
          updatedBy: touch || !rec.updatedBy ? me : rec.updatedBy,
        };
      }) as CollectionMap[typeof c][];

      // Optimistic: show it straight away, roll back by reloading on failure.
      setData((d) => {
        const byId = new Map((d[c] as BaseRecord[]).map((r) => [r.id, r]));
        for (const r of records as BaseRecord[]) byId.set(r.id, r);
        return { ...d, [c]: Array.from(byId.values()) };
      });
      try {
        await repo.saveMany(c, records);
        return true;
      } catch (err) {
        fail(err);
        await reload(c).catch(() => undefined);
        return false;
      }
    },
    [repo, me, fail, reload],
  );

  const remove = useCallback<DataContextValue["remove"]>(
    async (c, id) => {
      if (!repo) return false;
      setData((d) => ({ ...d, [c]: (d[c] as BaseRecord[]).filter((r) => r.id !== id) }));
      try {
        await repo.remove(c, id);
        return true;
      } catch (err) {
        fail(err);
        await reload(c).catch(() => undefined);
        return false;
      }
    },
    [repo, fail, reload],
  );

  const signIn = useCallback(
    async (email = "", password = "") => {
      const r = repo as (KerrieRepository & { signIn?: (email: string, password: string) => Promise<void> }) | null;
      if (!r?.signIn) return null;
      try {
        await r.signIn(email, password);
        await connect(r);
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : "Something went wrong.";
      }
    },
    [repo, connect],
  );

  const signOut = useCallback(async () => {
    if (!hasAccounts(repo)) return;
    // Close the rooms first, so anything they save on the way out gets saved.
    setStatus("needs-sign-in");
    await new Promise((r) => setTimeout(r, 50));
    await repo.signOut();
    setData(EMPTY);
  }, [repo]);

  const value = useMemo(
    () => ({ data, status, error, repo, me, setMe, save, remove, reload, signIn, signOut }),
    [data, status, error, repo, me, setMe, save, remove, reload, signIn, signOut],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}

export function useCollection<K extends CollectionName>(c: K) {
  const { data, status, save, remove } = useData();
  return {
    items: data[c],
    ready: status === "ready",
    save: useCallback((r: CollectionMap[K] | CollectionMap[K][], opts?: { touch?: boolean }) => save(c, r, opts), [save, c]),
    remove: useCallback((id: string) => remove(c, id), [remove, c]),
  };
}
