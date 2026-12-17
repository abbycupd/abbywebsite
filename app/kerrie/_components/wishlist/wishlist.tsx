"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import k from "../../kerrie.module.css";
import w from "./wishlist.module.css";
import { SectionHeader } from "../section-header";
import { ConfirmDialog, Dialog } from "../dialog";
import { useToast } from "../providers";
import { CheckIcon, PencilIcon, PlusIcon } from "../icons";
import { useCollection, useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS, type Person, type Wish, type WishKind } from "../../_lib/types";
import { formatDay, hashString, newId, plural, todayIso } from "../../_lib/util";

type WishDraft = Omit<Wish, "createdAt" | "updatedAt" | "createdBy" | "updatedBy" | "id"> & { id?: string };
type Tab = "all" | "place" | "thing" | "done";

const INK = "#3b2b22";

function StampArt({ kind, seed }: { kind: WishKind; seed: number }) {
  const bg = ["#bed4de", "#f1bcaa", "#cadbb0", "#f3db8c"][seed % 4];
  return (
    <svg viewBox="0 0 52 64" aria-hidden="true">
      <rect x={1} y={1} width={50} height={62} fill={bg} stroke={INK} strokeWidth={1.5} />
      {kind === "place" ? (
        <g stroke={INK} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
          <path d="M4 50l12-18 8 10 8-14 16 22z" fill="#8fa071" />
          <path d="M26 30l6-10 6 10" fill="#fbf6ec" />
          <circle cx={38} cy={14} r={6} fill="#f0bd63" />
          <path d="M8 18l10-2 4-6 2 1-2 6 8 1 1 2-9 1-4 6-2-1 2-5-9-1z" fill="#fbf6ec" strokeWidth={1.2} />
        </g>
      ) : (
        <g stroke={INK} strokeWidth={1.6} strokeLinejoin="round">
          <path d="M26 50c-12-8-18-14-18-22 0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 8-6 14-18 22z" fill="#d48a78" />
          <path d="M18 26c1-3 3-4 5-4" stroke="#fbf6ec" fill="none" strokeLinecap="round" />
        </g>
      )}
      <text x={26} y={60} textAnchor="middle" fontSize={7} fontFamily="ui-monospace, monospace" fill={INK}>
        {kind === "place" ? "AIRMAIL" : "SOMEDAY"}
      </text>
    </svg>
  );
}

function Postmark({ date, fresh }: { date: string; fresh: boolean }) {
  return (
    <svg className={`${w.postmark} ${fresh ? w.stampIn : ""}`} width={150} height={90} viewBox="0 0 150 90" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth={2.4}>
        <circle cx={45} cy={45} r={36} />
        <circle cx={45} cy={45} r={28} strokeWidth={1.4} />
        <path d="M88 26c10-6 20 6 30 0s20 6 30 0M88 45c10-6 20 6 30 0s20 6 30 0M88 64c10-6 20 6 30 0s20 6 30 0" />
      </g>
      <text x={45} y={40} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor" fontFamily="ui-monospace, monospace" letterSpacing="2">
        DONE
      </text>
      <text x={45} y={56} textAnchor="middle" fontSize={9} fill="currentColor" fontFamily="ui-monospace, monospace">
        {formatDay(date, { short: false }).toUpperCase()}
      </text>
    </svg>
  );
}

function WishEditor({ open, initial, onSave, onDelete, onClose }: { open: boolean; initial: WishDraft; onSave: (d: WishDraft) => void; onDelete?: () => void; onClose: () => void }) {
  const [d, setD] = useState(initial);
  useEffect(() => {
    if (open) setD(initial);
  }, [open, initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!d.title.trim()) return;
    onSave({ ...d, title: d.title.trim(), notes: d.notes.trim(), placeName: d.placeName.trim() });
  };

  return (
    <Dialog open={open} onClose={onClose} title={d.id ? "edit this wish" : "post a wish"}>
      <form className={k.form} onSubmit={submit}>
        <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
            somewhere to go, or something to do?
          </legend>
          <div className={k.segmented}>
            {(["place", "thing"] as const).map((kd) => (
              <label key={kd}>
                <input type="radio" name="kind" checked={d.kind === kd} onChange={() => setD({ ...d, kind: kd })} />
                <span>{kd === "place" ? "a place" : "a thing"}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="wish-title">
            the wish
          </label>
          <input id="wish-title" className={k.input} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} required autoFocus maxLength={90} placeholder={d.kind === "place" ? "See the northern lights" : "Learn to make proper bagels"} />
        </div>
        {d.kind === "place" && (
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="wish-place">
              where?
            </label>
            <input id="wish-place" className={k.input} value={d.placeName} onChange={(e) => setD({ ...d, placeName: e.target.value })} maxLength={80} placeholder="Reykjavík" />
          </div>
        )}
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="wish-notes">
            notes <span className={k.fieldHint}>(optional)</span>
          </label>
          <textarea id="wish-notes" className={k.textarea} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} maxLength={300} />
        </div>
        <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
            whose wish?
          </legend>
          <div className={k.segmented}>
            {PERSON_IDS.map((p) => (
              <label key={p}>
                <input type="radio" name="addedBy" checked={d.addedBy === p} onChange={() => setD({ ...d, addedBy: p })} />
                <span>{PEOPLE[p].name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={k.dialogActions}>
          {onDelete && (
            <button type="button" className={`${k.btn} ${k.btnDanger}`} onClick={onDelete}>
              Bin it
            </button>
          )}
          <span className={k.spacer} />
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={!d.title.trim()}>
            {d.id ? "Save" : "Post it"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function Wishlist() {
  const { items: wishes, save, remove } = useCollection("wishes");
  const { me } = useData();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("all");
  const [editing, setEditing] = useState<WishDraft | null>(null);
  const [confirmDel, setConfirmDel] = useState<Wish | null>(null);
  const fresh = useRef<string | null>(null);

  const blank = (who: Person): WishDraft => ({ title: "", kind: "place", notes: "", placeName: "", addedBy: who, done: false, doneDate: "" });

  const shown = useMemo(() => {
    const list = wishes.filter((x) => (tab === "done" ? x.done : !x.done && (tab === "all" || x.kind === tab)));
    return list.sort((a, z) => (tab === "done" ? z.doneDate.localeCompare(a.doneDate) : z.createdAt.localeCompare(a.createdAt)));
  }, [wishes, tab]);

  const open = wishes.filter((x) => !x.done).length;
  const doneCount = wishes.length - open;

  const saveWish = async (d: WishDraft) => {
    const existing = d.id ? wishes.find((x) => x.id === d.id) : undefined;
    const rec: Wish = existing ? { ...existing, ...d, id: existing.id } : { ...d, id: newId("w-"), createdAt: "", updatedAt: "", createdBy: null, updatedBy: null };
    if (await save(rec)) toast(existing ? "Wish updated." : "Posted. Someday!");
    setEditing(null);
  };

  const toggleDone = async (x: Wish) => {
    const done = !x.done;
    if (done) fresh.current = x.id;
    if (await save({ ...x, done, doneDate: done ? todayIso() : "" })) {
      if (done) {
        setTab("done");
        toast(`“${x.title}”: done!`);
      }
    }
  };

  const doDelete = async (x: Wish) => {
    setEditing(null);
    if (await remove(x.id)) toast("Wish binned.", { label: "Undo", onAction: () => void save(x, { touch: false }) });
  };

  return (
    <main id="main" className={w.page}>
      <SectionHeader title="wishlist." place="wishlist" meta={`${open} to go · ${doneCount} done`} />
      <div className={w.inner}>
        <div className={w.intro}>
          <p className={w.lede}>letters to someday: places to go, things to do.</p>
          <div className={w.tabs} role="tablist" aria-label="Show">
            {(
              [
                ["all", "everything"],
                ["place", "places"],
                ["thing", "things"],
                ["done", `done ✓`],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" className={k.chip} aria-selected={tab === id} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank(me))}>
            <PlusIcon size={18} /> wish
          </button>
        </div>

        {shown.length ? (
          <ul className={w.cards}>
            {shown.map((x) => {
              const h = hashString(x.id);
              return (
                <li key={x.id} className={`${w.card} ${x.done ? w.done : ""}`} style={{ "--r": `${(h % 5) - 2}deg`, "--y": `${(h >> 3) % 14}px` } as CSSProperties}>
                  <div className={w.left}>
                    <span className={w.kind}>{x.kind === "place" ? "a place to go" : "a thing to do"}</span>
                    <h2 className={w.title}>{x.title}</h2>
                    {x.notes && <p className={w.notes}>{x.notes}</p>}
                    <div className={w.actions}>
                      <button type="button" className={`${k.btn} ${w.btnSmall} ${x.done ? "" : k.btnPrimary}`} onClick={() => void toggleDone(x)} aria-pressed={x.done}>
                        <CheckIcon size={16} /> {x.done ? "not yet, actually" : "we did it!"}
                      </button>
                      {x.done && (
                        <Link className={`${k.btn} ${w.btnSmall}`} href={`/kerrie/archives?new=1&title=${encodeURIComponent(x.title)}`}>
                          make it a memory
                        </Link>
                      )}
                      <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} aria-label={`Edit “${x.title}”`} onClick={() => setEditing({ ...x })}>
                        <PencilIcon size={18} />
                      </button>
                    </div>
                  </div>
                  <div className={w.right}>
                    <span className={w.stamp}>
                      <StampArt kind={x.kind} seed={h} />
                    </span>
                    <span className={w.line}>
                      <small>to</small>us, someday
                    </span>
                    <span className={w.line}>
                      <small>at</small>
                      {x.placeName || (x.kind === "thing" ? "wherever" : "")}
                    </span>
                    <span className={w.line}>
                      <small>from</small>
                      {PEOPLE[x.addedBy]?.name}
                    </span>
                  </div>
                  {x.done && x.doneDate && <Postmark date={x.doneDate} fresh={fresh.current === x.id} />}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={w.empty}>{tab === "done" ? "Nothing ticked off yet. Soon!" : "The postbox is empty. Post the first wish."}</p>
        )}
      </div>

      <WishEditor
        open={!!editing}
        initial={editing ?? blank(me)}
        onSave={saveWish}
        onDelete={editing?.id ? () => setConfirmDel(wishes.find((x) => x.id === editing.id) ?? null) : undefined}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={!!confirmDel}
        title="Bin this wish?"
        body={confirmDel ? <p style={{ margin: 0 }}>“{confirmDel.title}”</p> : null}
        confirmLabel="Bin it"
        onClose={() => setConfirmDel(null)}
        onConfirm={() => confirmDel && void doDelete(confirmDel)}
      />
    </main>
  );
}
