"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import k from "../../kerrie.module.css";
import lb from "./logbook.module.css";
import { Dialog } from "../dialog";
import { PhotoView } from "../photo";
import { CameraIcon, TrashIcon } from "../icons";
import { downscaleImage } from "../../_lib/image";
import { useLexicon } from "../../_lib/lexicon";
import { useData } from "../../_lib/store";
import { hasAccounts } from "../../_lib/data/repository";
import { PEOPLE, PERSON_IDS, type Photo } from "../../_lib/types";
import { cx, newId } from "../../_lib/util";

/* ───────────────────────── ratings ───────────────────────── */

/**
 * The house rating: one letter of the (private) rating word per point, so a
 * perfect score spells the whole word. Read-only version.
 */
export function YumMeter({ value, size = "md" }: { value: number; size?: "sm" | "md" | "lg" }) {
  const { ratingWord } = useLexicon();
  const letters = Array.from(ratingWord);
  const v = Math.max(0, Math.min(letters.length, value || 0));
  return (
    <span className={cx(lb.yum, lb[`yum_${size}`])} aria-label={`${v} out of ${letters.length} on the ${ratingWord} scale`} role="img">
      {letters.map((ch, i) => (
        <span key={i} className={i < v ? lb.yumOn : lb.yumOff} aria-hidden="true">
          {ch}
        </span>
      ))}
    </span>
  );
}

export function YumField({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { ratingWord } = useLexicon();
  const letters = Array.from(ratingWord);
  const name = useId();
  return (
    <fieldset className={lb.fieldset}>
      <legend className={k.fieldLabel}>how {ratingWord} was it?</legend>
      <div className={lb.yumPick}>
        {letters.map((ch, i) => (
          <label key={i} className={i < value ? lb.yumOn : lb.yumOff}>
            <input type="radio" name={name} checked={value === i + 1} onChange={() => onChange(i + 1)} onClick={() => value === i + 1 && onChange(i)} aria-label={`${i + 1} of ${letters.length}`} />
            <span aria-hidden="true">{ch}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ScorePair({ a, b, total = true }: { a: number | null; b: number | null; total?: boolean }) {
  const both = a !== null && b !== null;
  return (
    <span className={lb.scores}>
      <span title={PEOPLE.abby.name}>
        <b>{PEOPLE.abby.initial}</b> {a ?? "–"}
      </span>
      <span title={PEOPLE.kerrie.name}>
        <b>{PEOPLE.kerrie.initial}</b> {b ?? "–"}
      </span>
      {total && both && <span className={lb.total} title="our average">{((a ?? 0) + (b ?? 0)) / 2}/10</span>}
    </span>
  );
}

/** Your own score, and (signed in) theirs to look at but not touch: the database wouldn't take it. */
function ScoreFields({ d, set }: { d: Record<string, unknown>; set: (key: string, v: unknown) => void }) {
  const { repo, me } = useData();
  const mine = hasAccounts(repo) ? [me] : PERSON_IDS;
  return (
    <div className={k.row}>
      {PERSON_IDS.map((p) => {
        const key = p === "abby" ? "scoreAbby" : "scoreKerrie";
        const v = (d[key] as number | null) ?? null;
        return mine.includes(p) ? (
          <ScoreSlider key={p} label={`${PEOPLE[p].name}'s score, out of 10`} value={v} onChange={(x) => set(key, x)} />
        ) : (
          <div key={p} className={lb.slider}>
            <span className={k.fieldLabel}>{PEOPLE[p].name}&apos;s score</span>
            <span className={lb.sliderOut}>{v ?? "not yet"}</span>
          </div>
        );
      })}
    </div>
  );
}

function ScoreSlider({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const id = useId();
  return (
    <div className={lb.slider}>
      <label htmlFor={id} className={k.fieldLabel}>
        {label}
      </label>
      <div className={lb.sliderRow}>
        <input id={id} type="range" min={0} max={10} step={1} value={value ?? 5} onChange={(e) => onChange(Number(e.target.value))} className={cx(lb.range, value === null && lb.rangeUnset)} />
        <output htmlFor={id} className={lb.sliderOut}>
          {value ?? "–"}
        </output>
      </div>
      <label className={lb.notYet}>
        <input type="checkbox" checked={value === null} onChange={(e) => onChange(e.target.checked ? null : 5)} /> not rated yet
      </label>
    </div>
  );
}

/* ───────────────────────── photos ───────────────────────── */

export function PhotoPicker({ photos, onChange, max = 4, fallbackAlt }: { photos: Photo[]; onChange: (p: Photo[]) => void; max?: number; fallbackAlt: string }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setProblem("");
    try {
      const room = max - photos.length;
      const out: Photo[] = [];
      for (const f of Array.from(files).slice(0, room)) {
        if (!f.type.startsWith("image/")) continue;
        out.push({ id: newId("ph-"), src: await downscaleImage(f), caption: "", alt: fallbackAlt });
      }
      onChange([...photos, ...out]);
      if (files.length > room) setProblem(`Up to ${max} photos each.`);
    } catch {
      setProblem("Couldn't read that photo. Try a JPEG or PNG.");
    } finally {
      setBusy(false);
    }
  };
  const set = (id: string, patch: Partial<Photo>) => onChange(photos.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <div className={lb.photos}>
      {photos.map((p) => (
        <div key={p.id} className={lb.photoRow}>
          <PhotoView photo={p} className={lb.photoThumb} />
          <div className={lb.photoFields}>
            <input className={k.input} aria-label="Caption" placeholder="caption" value={p.caption} onChange={(e) => set(p.id, { caption: e.target.value })} maxLength={80} />
            <input className={k.input} aria-label="Describe the photo for screen readers" placeholder="describe it (for screen readers)" value={p.alt} onChange={(e) => set(p.id, { alt: e.target.value })} maxLength={160} />
          </div>
          <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} aria-label="Remove photo" onClick={() => onChange(photos.filter((x) => x.id !== p.id))}>
            <TrashIcon />
          </button>
        </div>
      ))}
      {photos.length < max && (
        <label className={`${k.btn} ${lb.fileLabel}`}>
          <CameraIcon size={18} /> {busy ? "shrinking…" : "add photos"}
          <input type="file" accept="image/*" multiple onChange={(e) => void add(e.target.files)} disabled={busy} />
        </label>
      )}
      <span className={k.fieldHint}>Shrunk and stripped of location data before they&apos;re kept.</span>
      {problem && (
        <span className={k.fieldHint} role="alert" style={{ color: "#a9553f" }}>
          {problem}
        </span>
      )}
    </div>
  );
}

/* ───────────────────────── a generic editor ───────────────────────── */

export type FieldSpec =
  | { key: string; kind: "text" | "textarea" | "date"; label: string; placeholder?: string; required?: boolean; max?: number; suggest?: string[]; hint?: string }
  | { key: string; kind: "number"; label: string; placeholder?: string; step?: number; min?: number; hint?: string }
  | { key: string; kind: "choice"; label: string; options: { id: string; label: string }[] }
  | { key: string; kind: "select"; label: string; options: { id: string; label: string }[]; hint?: string }
  | { key: string; kind: "swatch"; label: string; colours: string[] }
  | { key: string; kind: "toggle"; label: string }
  | { kind: "scores"; key?: undefined }
  | { kind: "yum"; key?: undefined }
  | { kind: "photos"; key?: undefined; max?: number }
  | { kind: "row"; key?: undefined; fields: FieldSpec[] };

type Draft = Record<string, unknown> & { id?: string };

/**
 * One paper form for every logbook. Describe the fields; it handles layout,
 * labels, validation and the save / delete buttons.
 */
export function RecordEditor<T extends Draft>({
  open,
  title,
  initial,
  fields,
  submitLabel,
  deleteLabel = "Delete",
  onSave,
  onDelete,
  onClose,
  extra,
}: {
  open: boolean;
  title: string;
  initial: T;
  fields: FieldSpec[];
  submitLabel: string;
  deleteLabel?: string;
  onSave: (d: T) => void;
  onDelete?: () => void;
  onClose: () => void;
  extra?: ReactNode;
}) {
  const [d, setD] = useState<T>(initial);
  const base = useId();
  useEffect(() => {
    if (open) setD(initial);
  }, [open, initial]);

  const set = (key: string, v: unknown) => setD((x) => ({ ...x, [key]: v }));
  const required = fields.flatMap((f) => (f.kind === "row" ? f.fields : [f])).filter((f) => "required" in f && f.required) as { key: string }[];
  const valid = required.every((f) => String(d[f.key] ?? "").trim());
  let first = true;

  const render = (f: FieldSpec): ReactNode => {
    const id = `${base}-${f.key ?? f.kind}`;
    const auto = first && (f.kind === "text" || f.kind === "textarea");
    if (auto) first = false;
    switch (f.kind) {
      case "row":
        return (
          <div className={k.row} key={f.fields.map((x) => x.key ?? x.kind).join()}>
            {f.fields.map(render)}
          </div>
        );
      case "text":
      case "date":
        return (
          <div className={k.field} key={f.key}>
            <label className={k.fieldLabel} htmlFor={id}>
              {f.label} {!f.required && f.kind === "text" && <span className={k.fieldHint}>(optional)</span>}
            </label>
            <input
              id={id}
              type={f.kind}
              className={k.input}
              value={String(d[f.key] ?? "")}
              onChange={(e) => set(f.key, e.target.value)}
              required={f.required}
              maxLength={f.max ?? 120}
              placeholder={f.placeholder}
              autoFocus={auto}
              list={f.suggest ? `${id}-list` : undefined}
            />
            {f.suggest && (
              <datalist id={`${id}-list`}>
                {f.suggest.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            )}
            {f.hint && <span className={k.fieldHint}>{f.hint}</span>}
          </div>
        );
      case "textarea":
        return (
          <div className={k.field} key={f.key}>
            <label className={k.fieldLabel} htmlFor={id}>
              {f.label}
            </label>
            <textarea id={id} className={k.textarea} value={String(d[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} maxLength={f.max ?? 1200} placeholder={f.placeholder} autoFocus={auto} />
          </div>
        );
      case "number":
        return (
          <div className={k.field} key={f.key}>
            <label className={k.fieldLabel} htmlFor={id}>
              {f.label} <span className={k.fieldHint}>(optional)</span>
            </label>
            <input
              id={id}
              type="number"
              inputMode="decimal"
              className={k.input}
              value={d[f.key] === null || d[f.key] === undefined ? "" : String(d[f.key])}
              onChange={(e) => set(f.key, e.target.value === "" ? null : Number(e.target.value))}
              step={f.step ?? 1}
              min={f.min ?? 0}
              placeholder={f.placeholder}
            />
            {f.hint && <span className={k.fieldHint}>{f.hint}</span>}
          </div>
        );
      case "choice":
        return (
          <fieldset className={cx(k.field, lb.fieldset)} key={f.key}>
            <legend className={k.fieldLabel}>{f.label}</legend>
            <div className={k.segmented}>
              {f.options.map((o) => (
                <label key={o.id}>
                  <input type="radio" name={id} checked={d[f.key] === o.id} onChange={() => set(f.key, o.id)} />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      case "select":
        return (
          <div className={k.field} key={f.key}>
            <label className={k.fieldLabel} htmlFor={id}>
              {f.label}
            </label>
            <select id={id} className={k.select} value={String(d[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)}>
              {f.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            {f.hint && <span className={k.fieldHint}>{f.hint}</span>}
          </div>
        );
      case "swatch":
        return (
          <fieldset className={cx(k.field, lb.fieldset)} key={f.key}>
            <legend className={k.fieldLabel}>{f.label}</legend>
            <div className={k.swatches}>
              {f.colours.map((c, i) => (
                <label key={c} className={k.swatch}>
                  <input type="radio" name={id} checked={d[f.key] === c} onChange={() => set(f.key, c)} aria-label={`${f.label} ${i + 1}`} />
                  <span style={{ background: c }} />
                </label>
              ))}
            </div>
          </fieldset>
        );
      case "toggle":
        return (
          <label className={k.chip} key={f.key} style={{ cursor: "pointer", alignSelf: "flex-start" }}>
            <input type="checkbox" checked={Boolean(d[f.key])} onChange={(e) => set(f.key, e.target.checked)} /> {f.label}
          </label>
        );
      case "scores":
        return <ScoreFields key="scores" d={d} set={set} />;
      case "yum":
        return <YumField key="yum" value={Number(d.yum ?? 0)} onChange={(v) => set("yum", v)} />;
      case "photos":
        return (
          <div className={k.field} key="photos">
            <span className={k.fieldLabel}>photos</span>
            <PhotoPicker photos={(d.photos as Photo[]) ?? []} onChange={(p) => set("photos", p)} max={f.max} fallbackAlt={String(d.title ?? d.cafe ?? d.cookieType ?? "a photo")} />
          </div>
        );
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) onSave(d);
  };

  return (
    <Dialog open={open} onClose={onClose} title={title} wide>
      <form className={k.form} onSubmit={submit}>
        {fields.map(render)}
        {extra}
        <div className={k.dialogActions}>
          {onDelete && (
            <button type="button" className={`${k.btn} ${k.btnDanger}`} onClick={onDelete}>
              {deleteLabel}
            </button>
          )}
          <span className={k.spacer} />
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={!valid}>
            {submitLabel}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Strips the bookkeeping fields so a record can be edited as a draft. */
export const BLANK_META = { createdAt: "", updatedAt: "", createdBy: null, updatedBy: null } as const;
