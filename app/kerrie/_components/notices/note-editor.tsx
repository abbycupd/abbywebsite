"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import k from "../../kerrie.module.css";
import b from "./board.module.css";
import { Dialog } from "../dialog";
import { NoteFace } from "./note-face";
import { NOTE_COLOURS, NOTE_STYLES, PEOPLE, PERSON_IDS, type Place, type Quote } from "../../_lib/types";
import { todayIso } from "../../_lib/util";

export type Draft = Omit<Quote, "id" | "createdAt" | "updatedAt" | "createdBy" | "updatedBy" | "x" | "y" | "rotation"> & {
  id?: string;
};

export function blankDraft(saidBy: Quote["saidBy"]): Draft {
  return {
    text: "",
    saidBy,
    date: todayIso(),
    context: "",
    placeId: null,
    locationName: "",
    colour: "butter",
    style: "sticky",
    favourite: false,
  };
}

/** Add / edit a quote. Shows a live preview of the note as you type. */
export function NoteEditor({
  open,
  initial,
  places,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  initial: Draft;
  places: Place[];
  onSave: (d: Draft) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [d, setD] = useState<Draft>(initial);
  const [where, setWhere] = useState("");
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    setD(initial);
    setWhere(initial.placeId ? places.find((p) => p.id === initial.placeId)?.name ?? initial.locationName : initial.locationName);
  }, [open, initial, places]);

  const set = <K extends keyof Draft>(key: K, v: Draft[K]) => setD((x) => ({ ...x, [key]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!d.text.trim()) return;
    const match = places.find((p) => p.name.trim().toLowerCase() === where.trim().toLowerCase());
    onSave({
      ...d,
      text: d.text.trim(),
      context: d.context.trim(),
      placeId: match ? match.id : null,
      locationName: match ? "" : where.trim(),
    });
  };

  const preview: Quote = {
    ...d,
    id: d.id ?? "preview",
    text: d.text || "Something one of us said…",
    createdAt: "",
    updatedAt: "",
    createdBy: null,
    updatedBy: null,
    x: 0,
    y: 0,
    rotation: 0,
    locationName: where,
  };

  return (
    <Dialog open={open} onClose={onClose} title={d.id ? "edit this note" : "pin up a new note"} wide>
      <form className={k.form} onSubmit={submit}>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="note-text">
            what was said?
          </label>
          <textarea
            id="note-text"
            className={k.textareaBig}
            value={d.text}
            onChange={(e) => set("text", e.target.value)}
            required
            maxLength={400}
            autoFocus
            placeholder="I'm not lost, I'm sightseeing with commitment."
          />
        </div>

        <div className={k.row}>
          <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
              who said it?
            </legend>
            <div className={k.segmented}>
              {PERSON_IDS.map((p) => (
                <label key={p}>
                  <input type="radio" name="saidBy" value={p} checked={d.saidBy === p} onChange={() => set("saidBy", p)} />
                  <span>{PEOPLE[p].name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="note-date">
              when?
            </label>
            <input id="note-date" type="date" className={k.input} value={d.date} onChange={(e) => set("date", e.target.value)} required />
          </div>
        </div>

        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="note-where">
              where? <span className={k.fieldHint}>(optional)</span>
            </label>
            <input
              id="note-where"
              className={k.input}
              list={listId}
              value={where}
              onChange={(e) => setWhere(e.target.value)}
              placeholder="A place on our map, or anywhere"
            />
            <datalist id={listId}>
              {places.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="note-context">
              context <span className={k.fieldHint}>(optional)</span>
            </label>
            <input
              id="note-context"
              className={k.input}
              value={d.context}
              onChange={(e) => set("context", e.target.value)}
              placeholder="Halfway up a hill"
              maxLength={160}
            />
          </div>
        </div>

        <div className={k.row}>
          <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
              paper colour
            </legend>
            <div className={k.swatches}>
              {NOTE_COLOURS.map((c) => (
                <label key={c.id} className={k.swatch} title={c.label}>
                  <input type="radio" name="colour" value={c.id} checked={d.colour === c.id} onChange={() => set("colour", c.id)} aria-label={c.label} />
                  <span style={{ background: c.hex }} />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
              kind of paper
            </legend>
            <div className={k.segmented}>
              {NOTE_STYLES.map((st) => (
                <label key={st.id}>
                  <input type="radio" name="style" value={st.id} checked={d.style === st.id} onChange={() => set("style", st.id)} />
                  <span>{st.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className={b.previewWrap} aria-hidden="true">
          <NoteFace quote={preview} />
        </div>

        <div className={k.dialogActions}>
          {onDelete && (
            <button type="button" className={`${k.btn} ${k.btnDanger}`} onClick={onDelete}>
              Take it down
            </button>
          )}
          <span className={k.spacer} />
          <label className={k.chip} style={{ cursor: "pointer" }}>
            <input type="checkbox" checked={d.favourite} onChange={(e) => set("favourite", e.target.checked)} /> favourite
          </label>
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={!d.text.trim()}>
            {d.id ? "Save" : "Pin it up"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
