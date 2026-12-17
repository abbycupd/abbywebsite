"use client";

import { createContext, useCallback, useContext, useRef, useState, type FormEvent, type ReactNode } from "react";
import k from "../kerrie.module.css";
import { DataProvider, useData } from "../_lib/store";
import { hasAccounts } from "../_lib/data/repository";

/* ───────────── toasts ───────────── */

interface Toast {
  id: number;
  message: string;
  action?: { label: string; onAction: () => void };
}

const ToastContext = createContext<(message: string, action?: Toast["action"]) => void>(() => undefined);

export function useToast() {
  return useContext(ToastContext);
}

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const show = useCallback((message: string, action?: Toast["action"]) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, message, action }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 6500 : 3500);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={k.toasts} role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={k.toast}>
            <span>{t.message}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.onAction();
                  setToasts((all) => all.filter((x) => x.id !== t.id));
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ───────────── gate: loading / sign-in / denied ───────────── */

function SignInForm() {
  const { signIn } = useData();
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setWrong("");
    const problem = await signIn(String(f.get("email")), String(f.get("password")));
    setBusy(false);
    if (problem) setWrong(problem);
  };
  return (
    <form onSubmit={submit} className={k.gateForm}>
      <label>
        <span>email</span>
        <input className={k.input} name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        <span>password</span>
        <input className={k.input} name="password" type="password" autoComplete="current-password" required />
      </label>
      <p role="alert" className={k.gateWrong}>
        {wrong}
      </p>
      <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={busy}>
        {busy ? "Trying the key…" : "Open the gate"}
      </button>
    </form>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { status, error, signOut, repo } = useData();
  if (status === "ready") return <>{children}</>;

  return (
    <main id="main" className={k.gate}>
      <div className={k.gateCard}>
        {status === "loading" && <p className={k.loadingDots}>unlocking the gate</p>}
        {status === "needs-sign-in" && (
          <>
            <h1>hello you.</h1>
            <p>This one&apos;s private. Two keys, two people.</p>
            <SignInForm />
          </>
        )}
        {status === "denied" && (
          <>
            <h1>sorry, it&apos;s private.</h1>
            <p>{error}</p>
            {hasAccounts(repo) && (
              <button type="button" className={k.btn} onClick={() => void signOut()}>
                Try another account
              </button>
            )}
          </>
        )}
        {status === "error" && (
          <>
            <h1>something went wrong.</h1>
            <p>{error}</p>
          </>
        )}
      </div>
    </main>
  );
}

function DataWithToasts({ children }: { children: ReactNode }) {
  const toast = useToast();
  return (
    <DataProvider onError={(msg) => toast(msg)}>
      <Gate>{children}</Gate>
    </DataProvider>
  );
}

export function KerrieProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <DataWithToasts>{children}</DataWithToasts>
    </ToastProvider>
  );
}
