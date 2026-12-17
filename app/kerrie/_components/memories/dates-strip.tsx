"use client";

import { useMemo, useState, type CSSProperties } from "react";
import k from "../../kerrie.module.css";
import d from "./dates.module.css";
import { useToast } from "../providers";
import { PlusIcon } from "../icons";
import { BLANK_META, RecordEditor, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { TOWN_SPOTS, type MeaningfulDate, type TownSpot } from "../../_lib/types";
import { dateParts, hashString, newId, nextAnniversary, parseDay, todayIso } from "../../_lib/util";

/**
 * The form edits the date as two parts so a date can be saved without a year
 * (stored as --MM-DD): we never have to make one up.
 */
type Draft = { id?: string; title: string; day: string; year: string; yearly: boolean; note: string; townSpot: TownSpot; townLabel: string };

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString("en-GB", { month: "long" }));

function toDraft(x: MeaningfulDate): Draft {
  const p = dateParts(x.date);
  return {
    id: x.id,
    title: x.title,
    day: p ? `${p.d} ${MONTHS[p.m - 1]}` : "",
    year: p?.y ? String(p.y) : "",
    yearly: x.yearly,
    note: x.note,
    townSpot: x.townSpot ?? "",
    townLabel: x.townLabel ?? "",
  };
}

/** "3 March", "3 mar", "3/3" → [month, day]. */
function readDay(s: string): [number, number] | null {
  const t = s.trim().toLowerCase();
  const num = /^(\d{1,2})\s*[/.\-]\s*(\d{1,2})$/.exec(t);
  if (num) return [Number(num[2]), Number(num[1])];
  const words = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})$/.exec(t) ?? /^([a-z]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?$/.exec(t);
  if (!words) return null;
  const [dayStr, monStr] = /^\d/.test(words[1]) ? [words[1], words[2]] : [words[2], words[1]];
  const m = MONTHS.findIndex((name) => name.toLowerCase().startsWith(monStr.slice(0, 3)));
  return m < 0 ? null : [m + 1, Number(dayStr)];
}

function fromDraft(d: Draft): string | null {
  const md = readDay(d.day);
  if (!md) return null;
  const [m, day] = md;
  const probe = new Date(2000, m - 1, day); // 2000 is a leap year, so 29 Feb is allowed
  if (probe.getMonth() !== m - 1 || probe.getDate() !== day) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const y = d.year.trim();
  if (!y) return `--${pad(m)}-${pad(day)}`;
  return /^\d{4}$/.test(y) ? `${y}-${pad(m)}-${pad(day)}` : null;
}

const blank = (): Draft => {
  const t = dateParts(todayIso())!;
  return { title: "", day: `${t.d} ${MONTHS[t.m - 1]}`, year: String(t.y), yearly: true, note: "", townSpot: "", townLabel: "" };
};

const FIELDS: FieldSpec[] = [
  { key: "title", kind: "text", label: "what happened?", required: true, placeholder: "The first coffee" },
  { kind: "row", fields: [
    { key: "day", kind: "text", label: "day and month", required: true, placeholder: "14 September", max: 20 },
    { key: "year", kind: "text", label: "year", placeholder: "leave blank if you'd rather not", max: 4 },
  ] },
  { key: "yearly", kind: "toggle", label: "mark it every year" },
  { key: "note", kind: "textarea", label: "a line about it", placeholder: "Window seat. Uneven scone." },
  { kind: "row", fields: [
    { key: "townSpot", kind: "choice", label: "somewhere in town?", options: TOWN_SPOTS.map((t) => ({ id: t.id, label: t.label })) },
  ] },
  { key: "townLabel", kind: "text", label: "the words in town", placeholder: "initials, or leave blank for just the date", max: 14 },
];

function countdown(days: number) {
  if (days === 0) return "today!";
  if (days === 1) return "tomorrow";
  if (days < 60) return `in ${days} days`;
  const months = Math.round(days / 30.4);
  return `in ${months} months`;
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Tear-off calendar pages along the top of the Archives. */
export function DatesStrip() {
  const { items, save, remove } = useCollection("dates");
  const toast = useToast();
  const [editing, setEditing] = useState<Draft | null>(null);

  const pages = useMemo(() => {
    const today = parseDay(todayIso())!;
    return items
      .map((x) => {
        const a = x.yearly ? nextAnniversary(x.date, today) : null;
        return { x, a, sort: a ? a.days : 10000 + Math.abs(today.getTime() - (parseDay(x.date)?.getTime() ?? today.getTime())) / 86400000 };
      })
      .sort((p, q) => p.sort - q.sort);
  }, [items]);

  const onSave = async (dr: Draft) => {
    const date = fromDraft(dr);
    if (!date) return toast("That date doesn't look right. Try “14 September” and a four-digit year, or no year.");
    const existing = dr.id ? items.find((x) => x.id === dr.id) : undefined;
    const rec: MeaningfulDate = {
      ...(existing ?? BLANK_META),
      id: dr.id || newId("date-"),
      title: dr.title.trim(),
      date,
      yearly: dr.yearly,
      note: dr.note,
      townSpot: dr.townSpot,
      townLabel: dr.townLabel.trim(),
    } as MeaningfulDate;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Saved." : "Circled on the calendar.");
    }
  };
  const onDelete = async () => {
    const rec = items.find((x) => x.id === editing?.id);
    if (rec && (await remove(rec.id))) {
      setEditing(null);
      toast("Rubbed off the calendar.", { label: "Undo", onAction: () => void save(rec) });
    }
  };

  return (
    <section className={d.strip} aria-labelledby="dates-h">
      <div className={d.head}>
        <h2 id="dates-h" className={d.h}>dates to remember</h2>
        <button type="button" className={`${k.btn} ${k.btnGhost}`} onClick={() => setEditing(blank())}>
          <PlusIcon size={16} /> date
        </button>
      </div>
      {!pages.length && <p className={k.empty}>Nothing circled yet.</p>}
      <ul className={d.pages}>
        {pages.map(({ x, a }) => {
          const p = dateParts(x.date);
          const day = p ? new Date(p.y ?? 2000, p.m - 1, p.d) : null;
          const h = hashString(x.id);
          const soon = a && a.days <= 30;
          return (
            <li key={x.id} style={{ "--r": `${(h % 5) - 2}deg` } as CSSProperties}>
              <button type="button" className={d.page} data-soon={soon ? "1" : undefined} onClick={() => setEditing(toDraft(x))} aria-label={`Edit “${x.title}”`}>
                <span className={d.month}>{day?.toLocaleDateString("en-GB", { month: "short" })}</span>
                <span className={d.day}>{day?.getDate()}</span>
                <span className={d.title}>{x.title}</span>
                <span className={d.when}>
                  {a ? (
                    <>
                      {a.years === null ? "next one " : a.years > 0 ? `${ordinal(a.years)} one ` : "the first one "}
                      {countdown(a.days)}
                    </>
                  ) : (
                    p?.y ?? ""
                  )}
                </span>
                {x.note && <span className={d.note}>{x.note}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? "Edit this date" : "Circle a date"}
        initial={editing ?? blank()}
        fields={FIELDS}
        submitLabel={editing?.id ? "Save" : "Circle it"}
        deleteLabel="Rub it off"
        onSave={(dr) => void onSave(dr)}
        onDelete={editing?.id ? () => void onDelete() : undefined}
        onClose={() => setEditing(null)}
      />
    </section>
  );
}
