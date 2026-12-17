"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./house.module.css";
import { Nothing, Section } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { useData } from "../../_lib/store";
import { PEOPLE, WHOSE, type Whose } from "../../_lib/types";
import { cx, dateParts, formatDay, todayIso } from "../../_lib/util";

interface Mark { key: string; day: string; text: string; whose: Whose; time: string; kind: "plan" | "date" | "trip"; id: string }
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const nextDay = (day: string) => {
  const p = dateParts(day)!;
  const d = new Date(p.y!, p.m - 1, p.d + 1);
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
};

/** The calendar by the door: plans, plus our dates and trips from elsewhere in town. */
export function Calendar() {
  const { data, me } = useData();
  const today = todayIso();
  const [at, setAt] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [whose, setWhose] = useState<Whose>("both");
  const plans = useLedger<"plans">("plans", {
    prefix: "plan-",
    blank: () => ({ id: "", title: "", date: today, time: "", whose: "both", notes: "" }),
    fields: [
      { key: "title", kind: "text", label: "what's on?", required: true, max: 80 },
      { kind: "row", fields: [{ key: "date", kind: "date", label: "when", required: true }, { key: "time", kind: "text", label: "what time", max: 12, placeholder: "7.30" }] },
      { key: "whose", kind: "choice", label: "who's it for?", options: WHOSE },
      { key: "notes", kind: "textarea", label: "notes" },
    ],
    titles: ["Write it on the calendar", "Change the plan"],
    saved: ["Written on.", "Changed."],
    gone: "Crossed off.",
  });

  const marks = useMemo(() => {
    const out: Mark[] = plans.items.map((p) => ({ key: p.id, id: p.id, day: p.date, text: p.title, whose: p.whose, time: p.time, kind: "plan" }));
    for (const y of [at.y - 1, at.y, at.y + 1])
      for (const d of data.dates) {
        const p = dateParts(d.date);
        if (!p || (!d.yearly && p.y !== null && p.y !== y) || (p.y !== null && p.y > y)) continue;
        out.push({ key: `${d.id}:${y}`, id: d.id, day: iso(y, p.m - 1, p.d), text: d.title, whose: "both", time: "", kind: "date" });
      }
    for (const t of data.trips) {
      if (t.status === "want" || !t.from) continue;
      let day = t.from;
      for (let i = 0; i < 60 && day <= (t.to || t.from); i++, day = nextDay(day)) out.push({ key: `${t.id}:${i}`, id: t.id, day, text: t.place, whose: "both", time: "", kind: "trip" });
    }
    return out.filter((m) => whose === "both" || m.whose === whose || m.whose === "both").sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time));
  }, [plans.items, data.dates, data.trips, at.y, whose]);

  const first = (new Date(at.y, at.m, 1).getDay() + 6) % 7;
  const count = new Date(at.y, at.m + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first + count) / 7) * 7 }, (_, i) => (i >= first && i < first + count ? iso(at.y, at.m, i - first + 1) : ""));
  const turn = (by: number) => setAt(({ y, m }) => ({ y: y + Math.floor((m + by) / 12), m: (m + by + 12) % 12 }));
  const name = new Date(at.y, at.m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const soon = marks.filter((m) => m.day >= today && (m.kind !== "trip" || m.key.endsWith(":0"))).slice(0, 6);
  const open = (m: Mark) => {
    const p = plans.items.find((x) => x.id === m.id);
    if (p) plans.edit(p);
  };

  return (
    <>
      <Section
        title="The calendar"
        action={
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => plans.edit()}>
            write something on
          </button>
        }
      >
        <div className={s.calHead}>
          <div className={k.segmented} role="group" aria-label="Whose calendar">
            {([["both", "everything"], ["abby", `${PEOPLE.abby.name}'s`], ["kerrie", `${PEOPLE.kerrie.name}'s`]] as const).map(([id, t]) => (
              <label key={id}>
                <input type="radio" name="whose" checked={whose === id} onChange={() => setWhose(id)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </div>
        <div className={s.cal}>
          <div className={s.month}>
            <button type="button" className={k.btn} onClick={() => turn(-1)} aria-label="last month">
              ‹
            </button>
            <strong aria-live="polite">{name}</strong>
            <button type="button" className={k.btn} onClick={() => turn(1)} aria-label="next month">
              ›
            </button>
          </div>
          <div className={s.week} aria-hidden="true">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className={s.days}>
            {cells.map((day, i) =>
              day ? (
                <div key={day} className={cx(s.day, day === today && s.today)}>
                  <button type="button" className={s.dayNo} aria-label={`${formatDay(day)}: add a plan`} onClick={() => plans.edit({ date: day, whose: whose === "both" ? "both" : me })}>
                    {Number(day.slice(8))}
                  </button>
                  {marks
                    .filter((m) => m.day === day)
                    .map((m) =>
                      m.kind === "plan" ? (
                        <button key={m.key} type="button" className={s.mark} data-whose={m.whose} onClick={() => open(m)} title={m.text}>
                          {m.text}
                        </button>
                      ) : (
                        <span key={m.key} className={s.mark} data-kind={m.kind} title={m.text}>
                          {m.text}
                        </span>
                      ),
                    )}
                </div>
              ) : (
                <div key={`x${i}`} className={s.noDay} />
              ),
            )}
          </div>
        </div>
      </Section>
      <Section title="Coming up">
        {soon.length ? (
          <ul className={r.log}>
            {soon.map((m) => (
              <li key={m.key}>
                <span className={r.when}>{m.day === today ? "today" : formatDay(m.day, { short: true })}</span>
                <div>
                  <h3>{m.text}</h3>
                  <p>{[m.time, m.kind === "date" ? "one of our dates" : m.kind === "trip" ? "away" : m.whose === "both" ? "" : PEOPLE[m.whose].name].filter(Boolean).join(", ")}</p>
                </div>
                {m.kind === "plan" && (
                  <button type="button" className={r.quiet} aria-label={`Edit ${m.text}`} onClick={() => open(m)}>
                    edit
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>Nothing on. Lovely.</Nothing>
        )}
      </Section>
      {plans.ui}
    </>
  );
}
