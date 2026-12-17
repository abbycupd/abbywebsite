"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import k from "../../kerrie.module.css";
import s from "./realville.module.css";
import { CloseIcon } from "../icons";
import { Portrait, type Look } from "./people";
import type { BusRoute, Stop } from "../../_lib/town/engine";
import type { Lexicon } from "../../_lib/lexicon";
import { PEOPLE, type Person } from "../../_lib/types";
import type { TownUi } from "./stage";

/* Scraps of paper that slide up when there's something to say: a door you're
   standing at, a bus stop, a bus you're waiting for, the tour. */

export function DoorSlip({ title, blurb, count, href, place, action, onClose }: { title: string; blurb: string; count?: string; href?: string; place?: string; action?: { label: string; onAction: () => void }; onClose?: () => void }) {
  return (
    <div className={s.slip} role="status" data-place={place}>
      <div className={s.slipText}>
        <strong>{title}</strong>
        <span>{blurb}</span>
        {count && <small>{count}</small>}
      </div>
      {href && (
        <Link href={href} className={`${k.btn} ${k.btnPrimary}`} data-enter>
          Go in
        </Link>
      )}
      {action && (
        <button type="button" className={href ? k.btn : `${k.btn} ${k.btnPrimary}`} onClick={action.onAction} data-enter={href ? undefined : ""}>
          {action.label}
        </button>
      )}
      {onClose && (
        <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} onClick={onClose} aria-label="Never mind">
          <CloseIcon />
        </button>
      )}
    </div>
  );
}

export function StopSlip({ stop, routes, lex, onRide }: { stop: Stop; routes: BusRoute[]; lex: Lexicon; onRide: (bus: BusRoute["id"], to: string) => void }) {
  return (
    <div className={`${s.slip} ${s.slipStop}`} role="status">
      <div className={s.slipText}>
        <strong>{stop.name}</strong>
        <span>bus stop. Where to?</span>
      </div>
      <div className={s.fares}>
        {routes
          .filter((r) => r.stops.some((x) => x.id === stop.id))
          .map((r) => (
            <div key={r.id} className={s.fareRow}>
              <b className={s.route} data-bus={r.id} title={r.id === "town" ? lex.busName : lex.coachName}>
                {r.id === "town" ? lex.busNumber : lex.coachNumber}
              </b>
              {r.stops
                .filter((x) => x.id !== stop.id)
                .map((x) => (
                  <button key={x.id} type="button" className={s.fare} onClick={() => onRide(r.id, x.id)} aria-label={`Take the ${r.id === "town" ? lex.busNumber : lex.coachNumber} to ${x.name}`}>
                    {x.name}
                  </button>
                ))}
            </div>
          ))}
      </div>
    </div>
  );
}

const PHASE: Record<NonNullable<TownUi["trip"]>["phase"], (n: string, to: string) => string> = {
  "to-stop": (n) => `off to catch the ${n}`,
  waiting: (n) => `the ${n} is on its way`,
  boarding: () => "all aboard",
  riding: (_, to) => `next stop, ${to}`,
  off: (_, to) => `this is ${to}`,
};

export function TripSlip({ trip, lex, onCancel }: { trip: NonNullable<TownUi["trip"]>; lex: Lexicon; onCancel: () => void }) {
  const number = trip.bus === "town" ? lex.busNumber : lex.coachNumber;
  return (
    <div className={s.slip} role="status">
      <b className={s.route} data-bus={trip.bus}>
        {number}
      </b>
      <div className={s.slipText}>
        <strong>{PHASE[trip.phase](number, trip.to)}</strong>
        <span>to {trip.to}</span>
      </div>
      {(trip.phase === "to-stop" || trip.phase === "waiting") && (
        <button type="button" className={k.btn} onClick={onCancel}>
          Walk instead
        </button>
      )}
    </div>
  );
}

/* ───────────── who's out ───────────── */

export function UsMenu({ lead, together, looks, lex, canSwitch, onCast, onWardrobe }: { lead: Person; together: boolean; looks: Record<Person, Look>; lex: Lexicon; canSwitch: Person[]; onCast: (lead: Person, together: boolean) => void; onWardrobe: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", off);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", off);
    };
  }, [open]);
  const other: Person = lead === "abby" ? "kerrie" : "abby";
  const row = (key: string, on: boolean, faces: Person[], label: string, pick: () => void): ReactNode => (
    <button key={key} type="button" role="menuitemradio" aria-checked={on} className={s.usRow} onClick={pick}>
      <span className={s.usFaces}>
        {faces.map((p) => (
          <Portrait key={p} look={looks[p]} size={42} />
        ))}
      </span>
      <span>{label}</span>
    </button>
  );
  return (
    <div className={s.us} ref={box}>
      <button type="button" className={s.usBtn} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" aria-label={`Who's out: ${together ? lex.togetherName : PEOPLE[lead].name}. Change`}>
        <Portrait look={looks[lead]} size={44} />
        {together && <Portrait look={looks[other]} size={44} />}
      </button>
      {open && (
        <div className={s.usMenu} role="menu" aria-label="Who's out for a walk?">
          <p>who&apos;s out for a walk?</p>
          {canSwitch.map((p) => row(p, !together && lead === p, [p], PEOPLE[p].name, () => onCast(p, false)))}
          {row("both", together, [lead, other], lex.togetherName, () => onCast(lead, true))}
          {together && canSwitch.length > 1 && (
            <button type="button" role="menuitem" className={s.usSwap} onClick={() => onCast(other, true)}>
              let {PEOPLE[other].name} lead
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className={s.usSwap}
            onClick={() => {
              setOpen(false);
              onWardrobe();
            }}
          >
            change clothes
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────────── the tour ───────────── */

export interface TourStep {
  title: string;
  text: string;
  go?: () => void;
}

export function TourSlip({ steps, at, onStep, onDone }: { steps: TourStep[]; at: number; onStep: (n: number) => void; onDone: () => void }) {
  if (at < 0)
    return (
      <div className={`${s.slip} ${s.slipTour}`} role="status">
        <div className={s.slipText}>
          <strong>first time here?</strong>
          <span>There&apos;s a quick tour, or just wander off.</span>
        </div>
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => onStep(0)}>
          Show me round
        </button>
        <button type="button" className={k.btn} onClick={onDone}>
          I&apos;ll wander
        </button>
      </div>
    );
  const step = steps[at];
  const last = at === steps.length - 1;
  return (
    <div className={`${s.slip} ${s.slipTour}`} role="status">
      <div className={s.slipText}>
        <strong>{step.title}</strong>
        <span>{step.text}</span>
        <small>
          {at + 1} of {steps.length}
        </small>
      </div>
      <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => (last ? onDone() : onStep(at + 1))}>
        {last ? "Off I go" : "Next"}
      </button>
      {!last && (
        <button type="button" className={k.btn} onClick={onDone}>
          Skip
        </button>
      )}
    </div>
  );
}
