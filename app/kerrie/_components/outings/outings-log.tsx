"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import o from "./outings.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { PhotoView } from "../photo";
import { PlusIcon } from "../icons";
import { BLANK_META, RecordEditor, YumMeter, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { useLexicon } from "../../_lib/lexicon";
import type { Outing } from "../../_lib/types";
import { cx, formatDay, hashString, newId, plural, todayIso } from "../../_lib/util";

type Draft = Omit<Outing, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;

const blank = (): Draft => ({ id: "", title: "", date: todayIso(), where: "", notes: "", yum: 0, photos: [] });
const PAPERS = ["#f6ecd8", "#d7e3e6", "#f1cfc2", "#efd98f", "#d9e1c4"];

export function OutingsLog() {
  const { items, save, remove } = useCollection("outings");
  const lex = useLexicon();
  const toast = useToast();
  const [editing, setEditing] = useState<Draft | null>(null);

  /** serial numbers in date order, so the first ever outing is No. 1 */
  const serial = useMemo(() => {
    const m = new Map<string, number>();
    [...items].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).forEach((x, i) => m.set(x.id, i + 1));
    return m;
  }, [items]);

  const years = useMemo(() => {
    const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
    const out: { year: string; items: Outing[] }[] = [];
    for (const x of sorted) {
      const y = x.date.slice(0, 4) || "someday";
      if (out[out.length - 1]?.year !== y) out.push({ year: y, items: [] });
      out[out.length - 1].items.push(x);
    }
    return out;
  }, [items]);

  const places = useMemo(() => Array.from(new Set(items.map((x) => x.where).filter(Boolean))).sort(), [items]);

  const fields: FieldSpec[] = [
    { key: "title", kind: "text", label: "what did we do?", required: true, placeholder: "Coast road, windows down" },
    { kind: "row", fields: [
      { key: "date", kind: "date", label: "when?", required: true },
      { key: "where", kind: "text", label: "where?", placeholder: "North coast", suggest: places },
    ] },
    { kind: "yum" },
    { key: "notes", kind: "textarea", label: "what happened", placeholder: "Four stops for ice cream, one for petrol." },
    { kind: "photos", max: 3 },
  ];

  const onSave = async (d: Draft) => {
    const existing = d.id ? items.find((x) => x.id === d.id) : undefined;
    const rec = { ...(existing ?? BLANK_META), ...d, id: d.id || newId("out-") } as Outing;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Saved." : "Ticket stamped.");
    }
  };
  const onDelete = async () => {
    const rec = items.find((x) => x.id === editing?.id);
    if (rec && (await remove(rec.id))) {
      setEditing(null);
      toast("Ticket torn up.", { label: "Undo", onAction: () => void save(rec) });
    }
  };

  return (
    <div className={cx(lb.page, o.page)}>
      <SectionHeader title={lex.outingsName} meta={plural(items.length, "trip")} />
      <div className={lb.toolbar}>
        <span className={o.sub}>{lex.outingsSub}</span>
        <span className={k.spacer} />
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank())}>
          <PlusIcon size={18} /> log a trip
        </button>
      </div>
      <main id="main" className={lb.wrap}>
        {items.length === 0 && <p className={lb.empty}>No tickets yet. Go somewhere.</p>}
        {years.map((y) => (
          <section key={y.year} className={o.year} aria-labelledby={`yr-${y.year}`}>
            <h2 id={`yr-${y.year}`} className={o.yearLabel}>
              {y.year}
            </h2>
            <ul className={o.pile}>
              {y.items.map((x) => {
                const h = hashString(x.id);
                const n = serial.get(x.id) ?? 0;
                return (
                  <li key={x.id} style={{ ["--tilt" as string]: `${((h % 9) - 4) * 0.6}deg`, ["--paper" as string]: PAPERS[h % PAPERS.length] }}>
                    <button type="button" className={o.ticket} onClick={() => setEditing(x)} aria-label={`${x.title}, ${formatDay(x.date)}. Edit.`}>
                      <span className={o.stub} aria-hidden="true">
                        <span className={o.admit}>admit two</span>
                        <span className={o.no}>No. {String(n).padStart(4, "0")}</span>
                      </span>
                      <span className={o.main}>
                        <span className={o.date}>{formatDay(x.date)}</span>
                        <span className={o.title}>{x.title}</span>
                        {x.where && <span className={o.where}>{x.where}</span>}
                        {x.notes && <span className={o.notes}>{x.notes}</span>}
                        <YumMeter value={x.yum} size="sm" />
                      </span>
                      {x.photos[0] && <PhotoView photo={x.photos[0]} className={o.photo} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>
      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? "Edit this trip" : "Log a trip"}
        initial={editing ?? blank()}
        fields={fields}
        submitLabel={editing?.id ? "Save" : "Stamp it"}
        deleteLabel="Tear it up"
        onSave={(d) => void onSave(d)}
        onDelete={editing?.id ? () => void onDelete() : undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
