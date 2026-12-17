"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import c from "./coffee.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { PhotoView } from "../photo";
import { Dialog } from "../dialog";
import { PlusIcon, StarIcon } from "../icons";
import { BLANK_META, RecordEditor, ScorePair, YumMeter, type FieldSpec } from "../logbook/kit";
import { useLexicon } from "../../_lib/lexicon";
import { useCollection } from "../../_lib/store";
import { useEstablishments } from "../../_lib/use-establishments";
import { nameKey } from "../../_lib/establishments";
import { PEOPLE, type CafeVisit, type Establishment } from "../../_lib/types";
import { cx, formatDay, hashString, newId, plural, todayIso } from "../../_lib/util";

/** A visit, plus the café's name and location so one form can do both. */
type VisitDraft = Omit<CafeVisit, "createdAt" | "updatedAt" | "createdBy" | "updatedBy"> & { cafeName: string; cafeLocation: string };
type PlaceDraft = Omit<Establishment, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;

const blankVisit = (cafeName = "", cafeLocation = ""): VisitDraft => ({
  id: "",
  establishmentId: "",
  cafe: "",
  location: "",
  status: "visited",
  date: todayIso(),
  orderAbby: "",
  orderKerrie: "",
  order: "",
  scoreAbby: null,
  scoreKerrie: null,
  yum: 0,
  notes: "",
  photos: [],
  cafeName,
  cafeLocation,
});

const blankPlace = (): PlaceDraft => ({ id: "", name: "", location: "", favourite: false, wantCafe: true, marker: "", notes: "" });

/** Dated visits newest first; undated ones after, newest added first. */
const byWhen = (a: CafeVisit, b: CafeVisit) => (!a.date !== !b.date ? (a.date ? -1 : 1) : b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

/** Average of the two scores, over visits where we both rated. */
const avgOf = (vs: CafeVisit[]) => {
  const both = vs.filter((v) => v.scoreAbby !== null && v.scoreKerrie !== null);
  return both.length ? both.reduce((s, v) => s + (v.scoreAbby! + v.scoreKerrie!) / 2, 0) / both.length : null;
};

type Tab = "trail" | "cafes" | "want";

export function CoffeeTrail() {
  const lex = useLexicon();
  const { items, save, remove } = useCollection("cafeVisits");
  const { items: places, byId, ensure, nameOf, save: savePlace, remove: removePlace } = useEstablishments();
  const { items: bakeryEntries } = useCollection("bakeries");
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("trail");
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [editing, setEditing] = useState<VisitDraft | null>(null);
  const [placeEditing, setPlaceEditing] = useState<PlaceDraft | null>(null);
  const [history, setHistory] = useState<string | null>(null);

  const visits = useMemo(() => items.filter((v) => v.status !== "want").sort(byWhen), [items]);
  const visitsAt = useMemo(() => {
    const m = new Map<string, CafeVisit[]>();
    for (const v of visits) m.set(v.establishmentId, [...(m.get(v.establishmentId) ?? []), v]);
    return m;
  }, [visits]);
  const wants = useMemo(() => places.filter((p) => p.wantCafe).sort((a, b) => a.name.localeCompare(b.name)), [places]);
  const cafes = useMemo(
    () =>
      places
        .filter((p) => visitsAt.has(p.id) && (!onlyFavs || p.favourite))
        .sort((a, b) => Number(b.favourite) - Number(a.favourite) || visitsAt.get(b.id)!.length - visitsAt.get(a.id)!.length || a.name.localeCompare(b.name)),
    [places, visitsAt, onlyFavs],
  );
  const names = useMemo(() => places.map((p) => p.name).sort(), [places]);
  const name = (v: CafeVisit) => nameOf(v.establishmentId, v.cafe);

  /** "first visit", "visit no. 3", or, when some visits there have no date, just how many. */
  const visitLabel = (v: CafeVisit) => {
    const all = visitsAt.get(v.establishmentId) ?? [v];
    if (all.length === 1) return "first visit";
    if (all.some((x) => !x.date)) return `${all.length} visits here`;
    const n = all.length - all.indexOf(v);
    return n === 1 ? "first visit" : `visit no. ${n}`;
  };

  const regulars = useMemo(
    () =>
      Array.from(visitsAt.entries())
        .map(([id, vs]) => ({ id, n: vs.length, avg: avgOf(vs), fav: !!byId.get(id)?.favourite }))
        .sort((a, b) => b.n - a.n || (b.avg ?? 0) - (a.avg ?? 0)),
    [visitsAt, byId],
  );

  const fields: FieldSpec[] = [
    { kind: "row", fields: [
      { key: "cafeName", kind: "text", label: "which café?", required: true, placeholder: "The Tin Kettle", suggest: names },
      { key: "cafeLocation", kind: "text", label: "where is it?", placeholder: "Main road" },
    ] },
    { key: "date", kind: "date", label: "when? (leave it blank if we can't remember)" },
    { kind: "row", fields: [
      { key: "orderAbby", kind: "text", label: `${PEOPLE.abby.name} had`, placeholder: "Flat white" },
      { key: "orderKerrie", kind: "text", label: `${PEOPLE.kerrie.name} had`, placeholder: "Oat latte" },
    ] },
    { key: "order", kind: "text", label: "or just what we ordered", placeholder: "Two flat whites", hint: "For when we didn't note who had what." },
    { kind: "scores" },
    { kind: "yum" },
    { key: "notes", kind: "textarea", label: "notes", placeholder: "The window seat. The scone situation." },
    { kind: "photos", max: 3 },
  ];

  /** The café form: a short one for the "still to try" list, a fuller one for places we've been. */
  const placeFields = (short: boolean): FieldSpec[] => [
    { kind: "row", fields: [
      { key: "name", kind: "text", label: "which café?", required: true, placeholder: "Saltbox Coffee", suggest: names },
      { key: "location", kind: "text", label: "where is it?", placeholder: "Down by the docks" },
    ] },
    ...(short
      ? []
      : ([
          { kind: "row", fields: [
            { key: "favourite", kind: "toggle", label: "a favourite" },
            { key: "wantCafe", kind: "toggle", label: "on the list to go back to" },
          ] },
          { key: "marker", kind: "text", label: "a little stamp on its receipts", placeholder: "first coffee", max: 18 },
        ] as FieldSpec[])),
    { key: "notes", kind: "textarea", label: short ? "why we want to go" : "notes about the place", placeholder: short ? "Apparently the cinnamon knots are enormous." : undefined },
  ];

  const onSave = async (d: VisitDraft) => {
    const place = await ensure(d.cafeName, d.cafeLocation, { wantCafe: false });
    if (!place) return;
    const existing = d.id ? items.find((x) => x.id === d.id) : undefined;
    const { cafeName: _name, cafeLocation: _where, ...visit } = d;
    const rec = { ...(existing ?? BLANK_META), ...visit, id: d.id || newId("cv-"), establishmentId: place.id, cafe: "", location: "", status: "visited", order: d.order.trim() } as CafeVisit;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Saved." : "Receipt kept.");
      if (!existing) setTab("trail");
    }
  };

  const onDelete = async (d: VisitDraft) => {
    const rec = items.find((x) => x.id === d.id);
    if (!rec) return;
    if (await remove(rec.id)) {
      setEditing(null);
      toast("Thrown away.", { label: "Undo", onAction: () => void save(rec) });
    }
  };

  const onSavePlace = async (d: PlaceDraft) => {
    const clash = places.find((p) => p.id !== d.id && nameKey(p.name) === nameKey(d.name));
    if (clash && !d.id) {
      // a place we already know: put it on the list rather than making a second one
      if (await savePlace({ ...clash, wantCafe: true, notes: clash.notes || d.notes })) setPlaceEditing(null);
      return toast(visitsAt.has(clash.id) ? "We've been before, but it's on the list again." : "On the list.");
    }
    if (clash) return toast(`There's already a place called ${clash.name}.`);
    const existing = d.id ? byId.get(d.id) : undefined;
    const rec = { ...(existing ?? BLANK_META), ...d, id: d.id || newId("est-"), name: d.name.trim(), location: d.location.trim(), marker: d.marker.trim() } as Establishment;
    if (await savePlace(rec)) {
      setPlaceEditing(null);
      toast(existing ? "Saved." : "On the list.");
    }
  };

  /** Off the "still to try" list. The place itself goes only if nothing else points at it. */
  const onDropPlace = async (d: PlaceDraft) => {
    const rec = byId.get(d.id);
    if (!rec) return;
    const used = visitsAt.has(rec.id) || bakeryEntries.some((b) => b.establishmentId === rec.id);
    const ok = used ? await savePlace({ ...rec, wantCafe: false }) : await removePlace(rec.id);
    if (ok) {
      setPlaceEditing(null);
      toast("Crossed off.", { label: "Undo", onAction: () => void savePlace(rec) });
    }
  };

  const toggleFav = async (p: Establishment) => {
    if (await savePlace({ ...p, favourite: !p.favourite })) toast(p.favourite ? "Not a favourite any more." : "A favourite.");
  };

  const shown = history ? byId.get(history) : undefined;
  const editingPlaceShort = !placeEditing?.id || !visitsAt.has(placeEditing.id);

  return (
    <div className={cx(lb.page, c.page)}>
      <SectionHeader title={lex.coffeeName} meta={`${plural(visits.length, "visit")} · ${plural(visitsAt.size, "café")}`} />
      <div className={lb.toolbar}>
        <div className={k.segmented}>
          <label>
            <input type="radio" name="ct-tab" checked={tab === "trail"} onChange={() => setTab("trail")} />
            <span>the trail</span>
          </label>
          <label>
            <input type="radio" name="ct-tab" checked={tab === "cafes"} onChange={() => setTab("cafes")} />
            <span>the cafés</span>
          </label>
          <label>
            <input type="radio" name="ct-tab" checked={tab === "want"} onChange={() => setTab("want")} />
            <span>still to try ({wants.length})</span>
          </label>
        </div>
        {tab === "cafes" && (
          <label className={k.chip} style={{ cursor: "pointer" }}>
            <input type="checkbox" checked={onlyFavs} onChange={(e) => setOnlyFavs(e.target.checked)} /> favourites only
          </label>
        )}
        <span className={k.spacer} />
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => (tab === "want" ? setPlaceEditing(blankPlace()) : setEditing(blankVisit()))}>
          <PlusIcon size={18} /> {tab === "want" ? "somewhere to try" : "log a visit"}
        </button>
      </div>

      <main id="main" className={cx(lb.wrap, c.layout)}>
        {tab === "trail" && (
          <>
            <ol className={c.trail} aria-label="Every café visit, newest first">
              {visits.length === 0 && <li className={lb.empty}>No receipts yet. Go and get a coffee.</li>}
              {visits.map((v, i) => {
                const h = hashString(v.id);
                const place = byId.get(v.establishmentId);
                const where = place?.location ?? v.location;
                return (
                  <li key={v.id} className={cx(c.stop, i % 2 ? c.right : c.left)} style={{ ["--tilt" as string]: `${((h % 7) - 3) * 0.5}deg` }}>
                    <button
                      type="button"
                      className={c.receipt}
                      onClick={() => setEditing({ ...v, cafeName: name(v), cafeLocation: where })}
                      aria-label={`${name(v)}${v.date ? `, ${formatDay(v.date)}` : ""}. Edit this visit.`}
                    >
                      <span className={c.rcTop}>
                        {place?.marker && <span className={c.rcStamp}>{place.marker}</span>}
                        <span className={c.rcName}>{name(v)}</span>
                        {(where || v.date) && <span className={c.rcMeta}>{[where, v.date && formatDay(v.date)].filter(Boolean).join(" · ")}</span>}
                        <span className={c.rcNo}>{visitLabel(v)}</span>
                      </span>
                      {(v.orderAbby || v.orderKerrie || v.order) && (
                        <span className={c.rcLines}>
                          {v.orderAbby && (
                            <span className={c.rcLine}>
                              <span>{v.orderAbby}</span>
                              <span className={c.dots} />
                              <span>{PEOPLE.abby.initial}</span>
                            </span>
                          )}
                          {v.orderKerrie && (
                            <span className={c.rcLine}>
                              <span>{v.orderKerrie}</span>
                              <span className={c.dots} />
                              <span>{PEOPLE.kerrie.initial}</span>
                            </span>
                          )}
                          {v.order && (
                            <span className={c.rcLine}>
                              <span>{v.order}</span>
                            </span>
                          )}
                        </span>
                      )}
                      {(v.scoreAbby !== null || v.scoreKerrie !== null) && (
                        <span className={c.rcTotal}>
                          <ScorePair a={v.scoreAbby} b={v.scoreKerrie} />
                        </span>
                      )}
                      {v.yum > 0 && <YumMeter value={v.yum} size="sm" />}
                      {v.notes && <span className={c.rcNote}>{v.notes}</span>}
                      <span className={c.rcThanks}>thank you, come again</span>
                    </button>
                    {v.photos[0] && (
                      <span className={c.polaroid} aria-hidden="true">
                        <PhotoView photo={v.photos[0]} className={c.polaroidImg} />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <aside className={cx(lb.chalk, c.board)} aria-label="The regulars">
              <h2 className={lb.chalkTitle}>the regulars</h2>
              <ol className={c.regulars}>
                {regulars.slice(0, 8).map((r) => (
                  <li key={r.id}>
                    <button type="button" className={c.regName} onClick={() => setHistory(r.id)}>
                      {r.fav && <span aria-label="a favourite">★ </span>}
                      {nameOf(r.id, "?")}
                    </button>
                    <span className={c.tally} aria-label={plural(r.n, "visit")}>
                      {"|".repeat(Math.min(r.n, 12))}
                    </span>
                    {r.avg !== null && <span className={c.avg}>{r.avg.toFixed(1)}</span>}
                  </li>
                ))}
              </ol>
              {wants.length > 0 && (
                <p className={c.next}>
                  next up?{" "}
                  <button type="button" onClick={() => setTab("want")}>
                    {wants[hashString(todayIso()) % wants.length].name}
                  </button>
                </p>
              )}
            </aside>
          </>
        )}

        {tab === "cafes" && (
          <section className={c.wantList} aria-label="Every café we've been to">
            <h2 className={c.wantTitle}>the cafés</h2>
            {cafes.length === 0 && <p className={lb.empty}>{onlyFavs ? "No favourites yet." : "Nowhere yet."}</p>}
            <ul>
              {cafes.map((p) => {
                const vs = visitsAt.get(p.id) ?? [];
                const avg = avgOf(vs);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      className={cx(c.star, p.favourite && c.starOn)}
                      aria-pressed={p.favourite}
                      aria-label={p.favourite ? `Unmark ${p.name} as a favourite` : `Mark ${p.name} as a favourite`}
                      onClick={() => void toggleFav(p)}
                    >
                      <StarIcon size={22} filled={p.favourite} />
                    </button>
                    <button type="button" className={c.wantItem} onClick={() => setHistory(p.id)}>
                      <span className={c.wantName}>
                        {p.name}
                        {p.marker && <span className={c.inlineStamp}>{p.marker}</span>}
                      </span>
                      <span className={c.wantWhere}>{[p.location, plural(vs.length, "visit"), avg !== null ? `${avg.toFixed(1)} average` : ""].filter(Boolean).join(" · ")}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {tab === "want" && (
          <section className={c.wantList} aria-label="Cafés still to try">
            <h2 className={c.wantTitle}>still to try</h2>
            {wants.length === 0 && <p className={lb.empty}>Nowhere on the list. Suspicious.</p>}
            <ul>
              {wants.map((w) => (
                <li key={w.id}>
                  <button type="button" className={c.wantItem} onClick={() => setPlaceEditing(w)}>
                    <span className={c.wantName}>{w.name}</span>
                    {w.location && <span className={c.wantWhere}>{w.location}</span>}
                    {w.notes && <span className={c.wantNote}>{w.notes}</span>}
                  </button>
                  <button type="button" className={`${k.btn} ${c.wentBtn}`} onClick={() => setEditing(blankVisit(w.name, w.location))}>
                    we went
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {/* one café: every visit there, newest first */}
      <Dialog open={!!shown} onClose={() => setHistory(null)} title={shown?.name ?? ""} wide>
        {shown && (
          <div className={c.history}>
            <p className={c.historyMeta}>
              {[shown.location, plural(visitsAt.get(shown.id)?.length ?? 0, "visit"), shown.favourite ? "a favourite" : ""].filter(Boolean).join(" · ")}
              {shown.marker && <span className={c.inlineStamp}>{shown.marker}</span>}
            </p>
            {shown.notes && <p className={c.wantNote}>{shown.notes}</p>}
            <ol className={c.historyList}>
              {(visitsAt.get(shown.id) ?? []).map((v) => (
                <li key={v.id}>
                  <button
                    type="button"
                    className={c.historyItem}
                    onClick={() => {
                      setHistory(null);
                      setEditing({ ...v, cafeName: shown.name, cafeLocation: shown.location });
                    }}
                  >
                    <span className={c.historyWhen}>{v.date ? formatDay(v.date) : "date not noted"}</span>
                    <span>
                      {[v.orderAbby && `${PEOPLE.abby.initial}: ${v.orderAbby}`, v.orderKerrie && `${PEOPLE.kerrie.initial}: ${v.orderKerrie}`, v.order].filter(Boolean).join(" · ") || "no order noted"}
                    </span>
                    {(v.scoreAbby !== null || v.scoreKerrie !== null) && <ScorePair a={v.scoreAbby} b={v.scoreKerrie} />}
                  </button>
                </li>
              ))}
            </ol>
            <div className={k.dialogActions}>
              <button
                type="button"
                className={k.btn}
                onClick={() => {
                  setHistory(null);
                  setPlaceEditing(shown);
                }}
              >
                Edit the café
              </button>
              <span className={k.spacer} />
              <button
                type="button"
                className={`${k.btn} ${k.btnPrimary}`}
                onClick={() => {
                  setHistory(null);
                  setEditing(blankVisit(shown.name, shown.location));
                }}
              >
                Log another visit
              </button>
            </div>
          </div>
        )}
      </Dialog>

      <RecordEditor<VisitDraft>
        open={!!editing}
        title={editing?.id ? "Edit this visit" : "Log a visit"}
        initial={editing ?? blankVisit()}
        fields={fields}
        submitLabel={editing?.id ? "Save" : "Keep the receipt"}
        deleteLabel="Throw it away"
        onSave={(d) => void onSave(d)}
        onDelete={editing?.id ? () => editing && void onDelete(editing) : undefined}
        onClose={() => setEditing(null)}
      />

      <RecordEditor<PlaceDraft>
        open={!!placeEditing}
        title={placeEditing?.id ? `Edit ${placeEditing.name}` : "Somewhere to try"}
        initial={placeEditing ?? blankPlace()}
        fields={placeFields(editingPlaceShort)}
        submitLabel={placeEditing?.id ? "Save" : "Add it"}
        deleteLabel="Cross it off the list"
        onSave={(d) => void onSavePlace(d)}
        onDelete={placeEditing?.id && placeEditing.wantCafe ? () => placeEditing && void onDropPlace(placeEditing) : undefined}
        onClose={() => setPlaceEditing(null)}
      />
    </div>
  );
}
