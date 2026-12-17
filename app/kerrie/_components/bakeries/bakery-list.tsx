"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import b from "./bakeries.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { PlusIcon, StarIcon } from "../icons";
import { BLANK_META, RecordEditor, ScorePair, YumMeter, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { useEstablishments } from "../../_lib/use-establishments";
import type { Bakery } from "../../_lib/types";
import { cx, hashString, newId, parseDay, plural, todayIso } from "../../_lib/util";

type Draft = Omit<Bakery, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;

/** `name` and `location` are form fields here; they're saved on the shared establishment. */
const blank = (status: Bakery["status"]): Draft => ({
  id: "",
  establishmentId: "",
  name: "",
  location: "",
  status,
  favourite: false,
  scoreAbby: null,
  scoreKerrie: null,
  yum: 0,
  visitDates: status === "visited" ? todayIso() : "",
  notes: "",
});

const dates = (s: string) =>
  s
    .split(/[,\s]+/)
    .map((x) => x.trim())
    .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))
    .sort();

function stamp(iso: string) {
  const d = parseDay(iso);
  if (!d) return { top: "", mid: iso, bot: "" };
  return {
    top: d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase(),
    mid: String(d.getDate()),
    bot: `'${String(d.getFullYear()).slice(2)}`,
  };
}

export function BakeryList() {
  const { items: rows, save, remove } = useCollection("bakeries");
  const { items: places, byId, ensure } = useEstablishments();
  const toast = useToast();
  // each entry, with its name and location read from the shared establishment
  const items = useMemo(
    () =>
      rows.map((x) => {
        const e = byId.get(x.establishmentId);
        return e ? { ...x, name: e.name, location: e.location } : x;
      }),
    [rows, byId],
  );
  const [editing, setEditing] = useState<Draft | null>(null);
  const [onlyFavs, setOnlyFavs] = useState(false);

  const been = useMemo(
    () =>
      items
        .filter((x) => x.status === "visited" && (!onlyFavs || x.favourite))
        .sort((p, q) => Number(q.favourite) - Number(p.favourite) || (q.scoreAbby ?? 0) + (q.scoreKerrie ?? 0) - ((p.scoreAbby ?? 0) + (p.scoreKerrie ?? 0))),
    [items, onlyFavs],
  );
  const want = useMemo(() => items.filter((x) => x.status === "want").sort((p, q) => p.name.localeCompare(q.name)), [items]);

  const fields: FieldSpec[] = [
    { kind: "row", fields: [
      { key: "name", kind: "text", label: "which bakery?", required: true, placeholder: "Flour & Fiddle", suggest: places.map((p) => p.name).sort() },
      { key: "location", kind: "text", label: "where is it?", placeholder: "Main road" },
    ] },
    { kind: "row", fields: [
      { key: "status", kind: "choice", label: "have we been?", options: [
        { id: "visited", label: "been" },
        { id: "want", label: "want to go" },
      ] },
      { key: "favourite", kind: "toggle", label: "a favourite" },
    ] },
    ...(editing?.status === "visited"
      ? ([
          { key: "visitDates", kind: "text", label: "visits", placeholder: "2026-02-07, 2026-03-14", hint: "Dates as YYYY-MM-DD, separated by commas.", max: 400 },
          { kind: "scores" },
          { kind: "yum" },
        ] as FieldSpec[])
      : []),
    { key: "notes", kind: "textarea", label: "notes", placeholder: "Ask for whatever just came out of the oven." },
  ];

  /** Rows keep only the link; the name and location live on the establishment. */
  const stored = (x: Bakery): Bakery => (byId.has(x.establishmentId) ? { ...x, name: "", location: "" } : x);

  const commit = async (rec: Bakery, msg: string) => {
    if (await save(stored(rec))) toast(msg);
  };

  const onSave = async (d: Draft) => {
    const place = await ensure(d.name, d.location);
    if (!place) return;
    const twin = rows.find((x) => x.establishmentId === place.id && x.id !== d.id);
    if (twin) return toast(`${place.name} is already on the list.`);
    const existing = d.id ? rows.find((x) => x.id === d.id) : undefined;
    const rec = { ...(existing ?? BLANK_META), ...d, id: d.id || newId("bk-"), establishmentId: place.id, name: "", location: "", visitDates: dates(d.visitDates).join(", ") } as Bakery;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Saved." : rec.status === "want" ? "On the list." : "Added to the bag.");
    }
  };

  const onDelete = async () => {
    const rec = rows.find((x) => x.id === editing?.id);
    if (rec && (await remove(rec.id))) {
      setEditing(null);
      toast("Crossed off.", { label: "Undo", onAction: () => void save(rec) });
    }
  };

  return (
    <div className={cx(lb.page, b.page)}>
      <SectionHeader title="the bakery list" place="bakeries" meta={`${been.length} been · ${want.length} to go`} />
      <div className={lb.toolbar}>
        <label className={k.chip} style={{ cursor: "pointer" }}>
          <input type="checkbox" checked={onlyFavs} onChange={(e) => setOnlyFavs(e.target.checked)} /> favourites only
        </label>
        <span className={k.spacer} />
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank("visited"))}>
          <PlusIcon size={18} /> add a bakery
        </button>
      </div>

      <main id="main" className={lb.wrap}>
        <div className={b.bag}>
          <div className={b.fold} aria-hidden="true" />
          <div className={b.cols}>
            <section aria-labelledby="bk-been">
              <h2 id="bk-been" className={b.colTitle}>
                been
              </h2>
              {been.length === 0 && <p className={b.none}>{onlyFavs ? "No favourites yet." : "Nowhere yet."}</p>}
              <ul className={b.list}>
                {been.map((x) => {
                  const ds = dates(x.visitDates);
                  return (
                    <li key={x.id} className={b.item}>
                      <button
                        type="button"
                        className={cx(b.star, x.favourite && b.starOn)}
                        aria-pressed={x.favourite}
                        aria-label={x.favourite ? `Unmark ${x.name} as a favourite` : `Mark ${x.name} as a favourite`}
                        onClick={() => void commit({ ...x, favourite: !x.favourite }, x.favourite ? "Not a favourite any more." : "A favourite.")}
                      >
                        <StarIcon size={22} filled={x.favourite} />
                      </button>
                      <button type="button" className={b.body} onClick={() => setEditing(x)}>
                        <span className={b.name}>{x.name}</span>
                        {x.location && <span className={b.where}>{x.location}</span>}
                        <span className={b.rating}>
                          <ScorePair a={x.scoreAbby} b={x.scoreKerrie} />
                          <YumMeter value={x.yum} size="sm" />
                        </span>
                        {x.notes && <span className={b.note}>{x.notes}</span>}
                      </button>
                      <div className={b.stamps} aria-label={`${plural(ds.length, "visit")}`}>
                        {ds.map((iso) => {
                          const st = stamp(iso);
                          return (
                            <span key={iso} className={b.stamp} style={{ ["--r" as string]: `${(hashString(iso) % 15) - 7}deg` }} title={iso}>
                              <small>{st.top}</small>
                              <b>{st.mid}</b>
                              <small>{st.bot}</small>
                            </span>
                          );
                        })}
                        <button
                          type="button"
                          className={b.again}
                          onClick={() => {
                            const t = todayIso();
                            if (ds.includes(t)) return toast("Already stamped for today.");
                            void commit({ ...x, visitDates: [...ds, t].join(", ") }, `Another visit to ${x.name}.`);
                          }}
                        >
                          + again today
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section aria-labelledby="bk-want">
              <h2 id="bk-want" className={b.colTitle}>
                want to go
              </h2>
              {want.length === 0 && <p className={b.none}>Nothing on the list.</p>}
              <ul className={b.list}>
                {want.map((x) => (
                  <li key={x.id} className={b.item}>
                    <span className={b.box} aria-hidden="true" />
                    <button type="button" className={b.body} onClick={() => setEditing(x)}>
                      <span className={b.name}>{x.name}</span>
                      {x.location && <span className={b.where}>{x.location}</span>}
                      {x.notes && <span className={b.note}>{x.notes}</span>}
                    </button>
                    <button type="button" className={`${k.btn} ${b.went}`} onClick={() => setEditing({ ...x, status: "visited", visitDates: todayIso() })}>
                      we went
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className={b.addWant} onClick={() => setEditing(blank("want"))}>
                + somewhere to try
              </button>
            </section>
          </div>
        </div>
      </main>

      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? `Edit ${editing.name}` : editing?.status === "want" ? "Somewhere to try" : "Add a bakery"}
        initial={editing ?? blank("visited")}
        fields={fields}
        submitLabel={editing?.id ? "Save" : "Add it"}
        deleteLabel="Cross it off"
        onSave={(d) => void onSave(d)}
        onDelete={editing?.id ? () => void onDelete() : undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
