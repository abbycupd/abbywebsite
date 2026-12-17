"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import k from "../../kerrie.module.css";
import sb from "./scrapbook.module.css";
import { SectionHeader } from "../section-header";
import { DatesStrip } from "./dates-strip";
import { ConfirmDialog, Dialog } from "../dialog";
import { useToast } from "../providers";
import { PhotoView } from "../photo";
import { CameraIcon, PencilIcon, PinIcon, PlusIcon, TrashIcon } from "../icons";
import { useCollection, useData } from "../../_lib/store";
import { downscaleImage } from "../../_lib/image";
import { MOODS, PEOPLE, type Memory, type Photo, type Place } from "../../_lib/types";
import { formatDay, hashString, monthLabel, newId, plural, todayIso } from "../../_lib/util";
import { clearQuery, currentAnchor, currentQuery } from "../../_lib/url";

type MemoryDraft = Omit<Memory, "createdAt" | "updatedAt" | "createdBy" | "updatedBy" | "id"> & { id?: string };

const MAX_PHOTOS = 4;

function blank(): MemoryDraft {
  return { title: "", date: todayIso(), placeId: null, body: "", mood: "cosy", photos: [] };
}

/* ───────────────────────── editor ───────────────────────── */

function MemoryEditor({
  open,
  initial,
  places,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  initial: MemoryDraft;
  places: Place[];
  onSave: (d: MemoryDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [d, setD] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    if (open) {
      setD(initial);
      setProblem("");
    }
  }, [open, initial]);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setProblem("");
    try {
      const room = MAX_PHOTOS - d.photos.length;
      const picked = Array.from(files).slice(0, room);
      const added: Photo[] = [];
      for (const f of picked) {
        if (!f.type.startsWith("image/")) continue;
        added.push({ id: newId("ph-"), src: await downscaleImage(f), caption: "", alt: "" });
      }
      setD((x) => ({ ...x, photos: [...x.photos, ...added] }));
      if (files.length > room) setProblem(`Only ${MAX_PHOTOS} photos per memory in the prototype.`);
    } catch {
      setProblem("Couldn't read that photo. Try a JPEG or PNG.");
    } finally {
      setBusy(false);
    }
  };

  const setPhoto = (id: string, patch: Partial<Photo>) => setD((x) => ({ ...x, photos: x.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!d.title.trim()) return;
    onSave({ ...d, title: d.title.trim(), body: d.body.trim(), photos: d.photos.map((p) => ({ ...p, alt: p.alt.trim() || p.caption.trim() || d.title.trim() })) });
  };

  return (
    <Dialog open={open} onClose={onClose} title={d.id ? "edit this memory" : "stick in a memory"} wide>
      <form className={k.form} onSubmit={submit}>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="mem-title">
            what happened?
          </label>
          <input id="mem-title" className={k.input} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} required autoFocus maxLength={90} placeholder="Caught in the rain" />
        </div>
        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="mem-date">
              when?
            </label>
            <input id="mem-date" type="date" className={k.input} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} required />
          </div>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="mem-place">
              where? <span className={k.fieldHint}>(a place on our map)</span>
            </label>
            <select id="mem-place" className={k.select} value={d.placeId ?? ""} onChange={(e) => setD({ ...d, placeId: e.target.value || null })}>
              <option value="">Somewhere else</option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
            what was it like?
          </legend>
          <div className={k.segmented}>
            {MOODS.map((mo) => (
              <label key={mo.id}>
                <input type="radio" name="mood" checked={d.mood === mo.id} onChange={() => setD({ ...d, mood: mo.id })} />
                <span>{mo.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="mem-body">
            the story
          </label>
          <textarea id="mem-body" className={k.textarea} style={{ minHeight: 130 }} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} maxLength={2000} />
        </div>

        <div className={k.field}>
          <span className={k.fieldLabel}>photos</span>
          <div className={sb.photoEdit}>
            {d.photos.map((p) => (
              <div key={p.id} className={sb.photoEditRow}>
                <PhotoView photo={p} className={sb.thumb} />
                <div className={sb.photoEditFields}>
                  <input className={k.input} aria-label="Caption" placeholder="caption" value={p.caption} onChange={(e) => setPhoto(p.id, { caption: e.target.value })} maxLength={80} />
                  <input className={k.input} aria-label="Describe the photo for screen readers" placeholder="describe it (for screen readers)" value={p.alt} onChange={(e) => setPhoto(p.id, { alt: e.target.value })} maxLength={160} />
                </div>
                <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} aria-label="Remove photo" onClick={() => setD((x) => ({ ...x, photos: x.photos.filter((y) => y.id !== p.id) }))}>
                  <TrashIcon />
                </button>
              </div>
            ))}
            {d.photos.length < MAX_PHOTOS && (
              <label className={`${k.btn} ${sb.fileLabel}`}>
                <CameraIcon size={18} /> {busy ? "shrinking…" : "add photos"}
                <input type="file" accept="image/*" multiple onChange={(e) => void addFiles(e.target.files)} disabled={busy} />
              </label>
            )}
            <span className={k.fieldHint}>
              Shrunk and stripped of location data before they&apos;re kept.
            </span>
            {problem && (
              <span className={k.fieldHint} role="alert" style={{ color: "#a9553f" }}>
                {problem}
              </span>
            )}
          </div>
        </div>

        <div className={k.dialogActions}>
          {onDelete && (
            <button type="button" className={`${k.btn} ${k.btnDanger}`} onClick={onDelete}>
              Tear it out
            </button>
          )}
          <span className={k.spacer} />
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={!d.title.trim() || busy}>
            {d.id ? "Save" : "Stick it in"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/* ───────────────────────── scrapbook ───────────────────────── */

export function Scrapbook() {
  const { items: memories, save, remove } = useCollection("memories");
  const { items: places } = useCollection("places");
  useData();
  const toast = useToast();
  const [editing, setEditing] = useState<MemoryDraft | null>(null);
  const [confirmDel, setConfirmDel] = useState<Memory | null>(null);

  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const groups = useMemo(() => {
    const sorted = [...memories].sort((a, z) => z.date.localeCompare(a.date));
    const out: { label: string; items: Memory[] }[] = [];
    for (const mem of sorted) {
      const label = monthLabel(mem.date);
      const last = out[out.length - 1];
      if (last?.label === label) last.items.push(mem);
      else out.push({ label, items: [mem] });
    }
    return out;
  }, [memories]);

  // Deep links: ?new=1&place=<id>&title=… and #memory-<id>
  useEffect(() => {
    const qs = currentQuery();
    if (qs.get("new")) {
      setEditing({ ...blank(), placeId: qs.get("place") || null, title: qs.get("title") ?? "" });
      clearQuery();
    }
    const hash = currentAnchor();
    if (hash) window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
  }, []);

  const saveMemory = async (d: MemoryDraft) => {
    const existing = d.id ? memories.find((x) => x.id === d.id) : undefined;
    const rec: Memory = existing ? { ...existing, ...d, id: existing.id } : { ...d, id: newId("m-"), createdAt: "", updatedAt: "", createdBy: null, updatedBy: null };
    if (await save(rec)) {
      toast(existing ? "Memory updated." : "Stuck in the scrapbook.");
      setEditing(null);
      window.setTimeout(() => document.getElementById(`memory-${rec.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 120);
    }
  };

  const doDelete = async (mem: Memory) => {
    setEditing(null);
    if (await remove(mem.id)) toast("Memory torn out.", { label: "Undo", onAction: () => void save(mem, { touch: false }) });
  };

  return (
    <main id="main" className={sb.page}>
      <SectionHeader title="the archives" place="archives" meta={plural(memories.length, "memory", "memories")} />
      <div className={sb.desk}>
        <article className={sb.book}>
          <div className={sb.intro}>
            <p className={sb.lede}>A scrapbook of the good bits, newest first.</p>
            <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank())}>
              <PlusIcon size={18} /> memory
            </button>
          </div>

          <DatesStrip />

          {!memories.length && <p className={k.empty}>Blank pages. The best kind of start.</p>}

          {groups.map((g) => (
            <section key={g.label} aria-labelledby={`m-${g.label}`}>
              <h2 id={`m-${g.label}`} className={sb.month}>
                {g.label}
              </h2>
              <div className={sb.entries}>
                {g.items.map((mem) => {
                  const h = hashString(mem.id);
                  const place = mem.placeId ? placeById.get(mem.placeId) : undefined;
                  return (
                    <article key={mem.id} id={`memory-${mem.id}`} className={`${sb.entry} ${mem.photos.length ? "" : sb.noPhotos}`}>
                      {mem.photos.length > 0 && (
                        <div className={sb.photos}>
                          {mem.photos.slice(0, 2).map((p, i) => (
                            <figure key={p.id} className={sb.polaroid} style={{ "--r": `${((h >> (i * 3)) % 7) - 3 + (i ? 4 : 0)}deg`, margin: 6 } as CSSProperties}>
                              <PhotoView photo={p} className={sb.photoImg} />
                              <figcaption className={sb.caption}>{p.caption}</figcaption>
                            </figure>
                          ))}
                        </div>
                      )}
                      <div className={sb.words} data-mood={mem.mood} style={{ "--wr": `${((h >> 5) % 3) - 1}deg` } as CSSProperties}>
                        <span className={sb.stamp}>{formatDay(mem.date)}</span>
                        <h3 className={sb.title}>{mem.title}</h3>
                        {place && (
                          <Link className={sb.placeTag} href={`/kerrie/map?place=${encodeURIComponent(place.id)}`}>
                            <PinIcon size={15} /> {place.name}
                          </Link>
                        )}
                        {mem.body && <p className={sb.body}>{mem.body}</p>}
                        <div className={sb.footer}>
                          <span>{mem.createdBy ? `— stuck in by ${PEOPLE[mem.createdBy]?.name}` : ""}</span>
                          <span className={sb.spacer} />
                          <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} aria-label={`Edit “${mem.title}”`} onClick={() => setEditing({ ...mem })}>
                            <PencilIcon />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </article>
      </div>

      <MemoryEditor
        open={!!editing}
        initial={editing ?? blank()}
        places={places}
        onSave={saveMemory}
        onDelete={editing?.id ? () => setConfirmDel(memories.find((x) => x.id === editing.id) ?? null) : undefined}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={!!confirmDel}
        title="Tear this memory out?"
        body={confirmDel ? <p style={{ margin: 0 }}>“{confirmDel.title}” and its photos will be removed.</p> : null}
        confirmLabel="Tear it out"
        onClose={() => setConfirmDel(null)}
        onConfirm={() => confirmDel && void doDelete(confirmDel)}
      />
    </main>
  );
}
