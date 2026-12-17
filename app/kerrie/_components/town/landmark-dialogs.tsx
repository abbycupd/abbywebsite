"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import s from "./realville.module.css";
import { Dialog } from "../dialog";
import { useData } from "../../_lib/store";
import { insideOf } from "../../_lib/town/plan";
import { ARCHETYPES, DISTRICTS, PEOPLE, ROOMS, type Landmark } from "../../_lib/types";
import { formatDay, newId } from "../../_lib/util";

const DOORS = ["#2f5a4e", "#7a2e2a", "#2d3e57", "#b5542f", "#1f3b33", "#6b4a7a", "#7b5a2b", "#33465b"];

/** The blue-plaque view of a personal building, with anything linked to it. */
export function Plaque({ landmark, onClose, onEdit }: { landmark: Landmark | null; onClose: () => void; onEdit: (l: Landmark) => void }) {
  const { data } = useData();
  const linked = useMemo(() => {
    if (!landmark) return { memories: [], quotes: [] };
    const name = landmark.name.trim().toLowerCase();
    const placeIds = new Set(data.places.filter((p) => p.name.trim().toLowerCase() === name).map((p) => p.id));
    return {
      memories: data.memories.filter((m) => m.placeId && placeIds.has(m.placeId)),
      quotes: data.quotes.filter((q) => (q.placeId && placeIds.has(q.placeId)) || q.locationName.trim().toLowerCase() === name),
    };
  }, [landmark, data.places, data.memories, data.quotes]);

  return (
    <Dialog open={!!landmark} onClose={onClose} title={landmark?.name ?? ""}>
      {landmark && (
        <div className={s.plaque}>
          <div className={s.plaqueDisc} style={{ background: landmark.colour }} aria-hidden="true">
            <span>{landmark.name}</span>
            <small>{landmark.subtitle}</small>
          </div>
          {landmark.subtitle && <p className={s.plaqueSub}>{landmark.subtitle}</p>}
          {landmark.plaque && <p className={s.plaqueSub}>a small blue plaque by the door: “{landmark.plaque}”</p>}
          {landmark.owner && <p>Run by {landmark.owner}.</p>}
          {landmark.note && <p>{landmark.note}</p>}
          {(linked.memories.length > 0 || linked.quotes.length > 0) && (
            <div className={s.plaqueLinks}>
              {linked.memories.map((m) => (
                <Link key={m.id} href={`/kerrie/archives#memory-${m.id}`} className={s.plaqueLink}>
                  <strong>{m.title}</strong> <span>{formatDay(m.date)}</span>
                </Link>
              ))}
              {linked.quotes.slice(0, 4).map((q) => (
                <Link key={q.id} href={`/kerrie/notices?note=${encodeURIComponent(q.id)}`} className={s.plaqueLink}>
                  “{q.text}” <span>{PEOPLE[q.saidBy].name}</span>
                </Link>
              ))}
            </div>
          )}
          <div className={k.dialogActions}>
            <span className={k.spacer} />
            <button type="button" className={k.btn} onClick={() => onEdit(landmark)}>
              Edit this building
            </button>
            {insideOf(landmark) ? (
              <Link href={insideOf(landmark)!.href} className={`${k.btn} ${k.btnPrimary}`} data-place={landmark.id}>
                Go in
              </Link>
            ) : (
              <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={onClose}>
                Back to the street
              </button>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

type Draft = Omit<Landmark, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;

const blank = (order: number): Draft => ({ id: "", name: "", subtitle: "", archetype: "house", district: "town", order, colour: DOORS[0], note: "", owner: "", plaque: "", nextTo: "", room: "" });

/** Add or edit a building, so the town grows as life does. */
export function LandmarkEditor({ editing, onClose }: { editing: Landmark | "new" | null; onClose: () => void }) {
  const { data, save, remove } = useData();
  const [d, setD] = useState<Draft>(blank(1));

  useEffect(() => {
    if (editing === "new") setD(blank(Math.max(0, ...data.landmarks.map((l) => l.order)) + 1));
    else if (editing) setD({ ...blank(editing.order), ...editing, owner: editing.owner ?? "", plaque: editing.plaque ?? "", nextTo: editing.nextTo ?? "" });
  }, [editing, data.landmarks]);

  const set = <K extends keyof Draft>(key: K, v: Draft[K]) => setD((x) => ({ ...x, [key]: v }));
  const existing = editing && editing !== "new" ? editing : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rec: Landmark = existing
      ? { ...existing, ...d }
      : { ...d, id: newId("lm-"), createdAt: "", updatedAt: "", createdBy: null, updatedBy: null };
    if (await save("landmarks", rec)) onClose();
  };

  return (
    <Dialog open={!!editing} onClose={onClose} title={existing ? "Edit a building" : "Build something new"}>
      <form className={k.form} onSubmit={submit}>
        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="lm-name">
              what is it called?
            </label>
            <input id="lm-name" className={k.input} value={d.name} onChange={(e) => set("name", e.target.value)} required maxLength={40} autoFocus placeholder="The Tin Kettle" />
          </div>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="lm-sub">
              underneath, in small letters
            </label>
            <input id="lm-sub" className={k.input} value={d.subtitle} onChange={(e) => set("subtitle", e.target.value)} maxLength={48} placeholder="where it all started" />
          </div>
        </div>
        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="lm-kind">
              what sort of building?
            </label>
            <select id="lm-kind" className={k.select} value={d.archetype} onChange={(e) => set("archetype", e.target.value as Draft["archetype"])}>
              {ARCHETYPES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
              where in town?
            </legend>
            <div className={k.segmented}>
              {DISTRICTS.map((v) => (
                <label key={v.id}>
                  <input type="radio" name="district" checked={d.district === v.id} onChange={() => set("district", v.id)} />
                  <span>{v.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className={k.row}>
          <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
              door colour
            </legend>
            <div className={k.swatches}>
              {DOORS.map((c) => (
                <label key={c} className={k.swatch}>
                  <input type="radio" name="colour" checked={d.colour === c} onChange={() => set("colour", c)} aria-label={c} />
                  <span style={{ background: c }} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="lm-order">
              position along the street
            </label>
            <input id="lm-order" type="number" min={0} max={99} className={k.input} value={d.order} onChange={(e) => set("order", Number(e.target.value) || 0)} />
          </div>
        </div>
        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="lm-owner">
              who runs it? (optional)
            </label>
            <input id="lm-owner" className={k.input} value={d.owner} onChange={(e) => set("owner", e.target.value)} maxLength={60} />
          </div>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="lm-blue">
              small blue plaque (a few words)
            </label>
            <input id="lm-blue" className={k.input} value={d.plaque} onChange={(e) => set("plaque", e.target.value)} maxLength={18} placeholder="first coffee" />
          </div>
        </div>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="lm-room">
            behind the door
          </label>
          <select id="lm-room" className={k.select} value={d.room ?? ""} onChange={(e) => set("room", e.target.value as Draft["room"])}>
            {ROOMS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="lm-next">
            build it right beside
          </label>
          <select id="lm-next" className={k.select} value={d.nextTo} onChange={(e) => set("nextTo", e.target.value)}>
            <option value="">nowhere in particular (use the position)</option>
            {data.landmarks
              .filter((l) => l.id !== d.id && l.nextTo !== d.id)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
          </select>
        </div>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="lm-note">
            on the plaque
          </label>
          <textarea id="lm-note" className={k.textarea} value={d.note} onChange={(e) => set("note", e.target.value)} maxLength={400} />
        </div>
        <div className={k.dialogActions}>
          {existing && (
            <button
              type="button"
              className={`${k.btn} ${k.btnDanger}`}
              onClick={async () => {
                if (await remove("landmarks", existing.id)) onClose();
              }}
            >
              Knock it down
            </button>
          )}
          <span className={k.spacer} />
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={!d.name.trim()}>
            {existing ? "Save" : "Build it"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
