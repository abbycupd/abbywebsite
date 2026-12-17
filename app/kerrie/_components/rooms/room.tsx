"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import lb from "../logbook/logbook.module.css";
import r from "./rooms.module.css";
import { SectionHeader } from "../section-header";
import type { DestId } from "../../_lib/town/plan";
import { currentQuery } from "../../_lib/url";
import { cx } from "../../_lib/util";

export const INK = "#3b2b22";
export const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A room: the plank, a drawing, optional tabs, and whatever's inside. */
export function Room({ title, place, meta, scene, tabs, children, className }: { title: string; place?: DestId; meta?: ReactNode; scene?: ReactNode; tabs?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx(lb.page, className)}>
      <SectionHeader title={title} place={place} meta={meta} />
      {scene && <div className={r.scene}>{scene}</div>}
      {tabs}
      <main id="main" className={lb.wrap}>
        {children}
      </main>
    </div>
  );
}

/** Which tab is showing. `?at=` opens one directly. */
export function useTab<T extends string>(all: readonly T[], first: T): [T, (t: T) => void] {
  const [tab, setTab] = useState<T>(first);
  useEffect(() => {
    const want = currentQuery().get("at") as T | null;
    if (want && all.includes(want)) setTab(want);
    // only on the way in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [tab, setTab];
}

export function Tabs<T extends string>({ label, tabs, value, onPick }: { label: string; tabs: readonly (readonly [T, string])[]; value: T; onPick: (t: T) => void }) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const i = (tabs.findIndex(([id]) => id === value) + by + tabs.length) % tabs.length;
    onPick(tabs[i][0]);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };
  return (
    <div className={r.tabs} role="tablist" aria-label={label} onKeyDown={onKey}>
      {tabs.map(([id, text]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} tabIndex={value === id ? 0 : -1} onClick={() => onPick(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Something in a drawing you can press. */
export function Spot({ label, onPress, children, className }: { label: string; onPress: () => void; children: ReactNode; className?: string }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      className={cx(r.spot, className)}
      onClick={onPress}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPress();
        }
      }}
    >
      <title>{label}</title>
      <g>{children}</g>
    </g>
  );
}

export function Section({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className={r.section} id={id}>
      <div className={r.head}>
        <h2 className={r.h2}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Nothing({ children }: { children: ReactNode }) {
  return <p className={r.none}>{children}</p>;
}
