"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from "react";
import k from "../../kerrie.module.css";
import m from "./map.module.css";
import nb from "../notices/board.module.css";
import { SectionHeader } from "../section-header";
import { ConfirmDialog, Dialog } from "../dialog";
import { useToast } from "../providers";
import { PlaceIcon } from "./place-icon";
import { PhotoView } from "../photo";
import { CloseIcon, FitIcon, ListIcon, MinusIcon, PencilIcon, PinIcon, PlusIcon, TrashIcon } from "../icons";
import { useCollection, useData } from "../../_lib/store";
import { noPan, touchPans, usePanZoom, type View } from "../../_lib/use-pan-zoom";
import { PEOPLE, PLACE_KINDS, type Place, type PlaceKind, type Quote } from "../../_lib/types";
import { clamp, cx, formatDay, newId, plural, seeded, todayIso } from "../../_lib/util";
import { currentQuery } from "../../_lib/url";

const MIN_W = 2400;
const MIN_H = 1500;
const INK = "#3b2b22";
const HAND = { fontFamily: "var(--k-font-hand), cursive" } as const;

type Pt = { x: number; y: number };

function byVisit(a: Place, b: Place) {
  return a.firstVisited.localeCompare(b.firstVisited) || a.createdAt.localeCompare(b.createdAt);
}

/** Catmull-Rom through the points, as cubic Béziers. */
function smoothPath(pts: Pt[]): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += `C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
  }
  return d;
}

/** Adds a sideways wiggle between each pair of places so the path winds. */
function windingPoints(places: Place[]): Pt[] {
  const out: Pt[] = [];
  places.forEach((p, i) => {
    out.push({ x: p.mapX, y: p.mapY });
    const n = places[i + 1];
    if (!n) return;
    const dx = n.mapX - p.mapX;
    const dy = n.mapY - p.mapY;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(140, len * 0.22) * (i % 2 ? 1 : -1);
    out.push({ x: p.mapX + dx / 2 + (-dy / len) * bend, y: p.mapY + dy / 2 + (dx / len) * bend });
  });
  return out;
}

/* ───────────────────────── decoration (static, seeded) ───────────────────────── */

const Decor = memo(function Decor({ w, h, places }: { w: number; h: number; places: Place[] }) {
  const rand = seeded(42);
  const near = (x: number, y: number, r: number) => places.some((p) => Math.hypot(p.mapX - x, p.mapY - y) < r);

  const coast: Pt[] = [];
  for (let y = -20; y <= h + 40; y += 60) coast.push({ x: 170 + Math.sin(y / 170) * 50 + (rand() - 0.5) * 30, y });
  const coastD = `M-20 -20${coast.map((p) => `L${p.x} ${p.y}`).join("")}L-20 ${h + 40}Z`;

  const trees: { x: number; y: number; r: number; c: string }[] = [];
  for (let c = 0; c < 14; c++) {
    const cx0 = 300 + rand() * (w - 450);
    const cy0 = 120 + rand() * (h - 220);
    const count = 4 + Math.floor(rand() * 6);
    for (let i = 0; i < count; i++) {
      const x = cx0 + (rand() - 0.5) * 170;
      const y = cy0 + (rand() - 0.5) * 110;
      if (near(x, y, 150) || x < 280 || y < 220) continue;
      trees.push({ x, y, r: 10 + rand() * 7, c: rand() > 0.6 ? "#b6a052" : rand() > 0.3 ? "#8fa071" : "#c46c45" });
    }
  }
  const hills: Pt[] = [];
  for (let i = 0; i < 9; i++) {
    const x = 320 + rand() * (w - 450);
    const y = 200 + rand() * (h - 300);
    if (!near(x, y, 170)) hills.push({ x, y });
  }

  return (
    <g>
      {/* sea + coastline */}
      <path d={coastD} fill="#b7ccd0" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={coastD} fill="none" stroke="#b7ccd0" strokeWidth={30} strokeOpacity={0.5} transform="translate(26 0)" />
      {Array.from({ length: Math.ceil(h / 140) }, (_, i) => (
        <path key={i} d={`M${40 + (i % 2) * 30} ${80 + i * 140}q10-8 20 0t20 0`} stroke="#6f8ea6" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      ))}
      <text x={60} y={h * 0.62} style={HAND} fontSize={30} fill="#56708a" transform={`rotate(-80 60 ${h * 0.62})`}>
        the sea, roughly
      </text>
      {/* hills */}
      {hills.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <path d="M-46 14c14-30 28-40 46-40s32 10 46 40" fill="#e6d3aa" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M-14-10c6-4 10-4 16 2" stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* trees */}
      {trees.map((t, i) => (
        <g key={i}>
          <path d={`M${t.x} ${t.y + t.r}v${t.r * 0.8}`} stroke={INK} strokeWidth={2.2} />
          <circle cx={t.x} cy={t.y} r={t.r} fill={t.c} stroke={INK} strokeWidth={2} />
        </g>
      ))}
      {/* compass */}
      <g transform={`translate(${w - 170} ${h - 170})`} stroke={INK} strokeWidth={2.2} strokeLinejoin="round">
        <circle r={62} fill="#f6ecd8" />
        <circle r={52} fill="none" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M0-74L12-12 0 0-12-12z" fill="#c4553f" />
        <path d="M0 74L12 12 0 0-12 12z" fill="#f3db8c" />
        <path d="M-74 0L-12-12 0 0-12 12zM74 0L12-12 0 0 12 12z" fill="#fbf6ec" />
        <text y={-84} textAnchor="middle" style={HAND} fontSize={30} fontWeight={700} stroke="none" fill={INK}>
          N
        </text>
      </g>
      {/* cartouche */}
      <g transform="translate(300 60)">
        <path d="M-20 10h420l-14 34 14 34h-420l14-34z" fill="#fbf6ec" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        <text x={190} y={62} textAnchor="middle" fontSize={46} fontWeight={600} fontStyle="italic" fill={INK} style={{ fontFamily: "var(--k-font-display), serif" }}>
          our map.
        </text>
        <text x={190} y={118} textAnchor="middle" style={HAND} fontSize={26} fill="#6e5848">
          places we&apos;ve been · not to scale (not even close)
        </text>
      </g>
    </g>
  );
});

/* ───────────────────────── place editor ───────────────────────── */

type PlaceDraft = Omit<Place, "createdAt" | "updatedAt" | "createdBy" | "updatedBy" | "id"> & { id?: string };

function PlaceEditor({
  open,
  initial,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  initial: PlaceDraft;
  onSave: (d: PlaceDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [d, setD] = useState(initial);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  useEffect(() => {
    if (!open) return;
    setD(initial);
    setLat(initial.lat === null ? "" : String(initial.lat));
    setLng(initial.lng === null ? "" : String(initial.lng));
  }, [open, initial]);

  const latN = lat.trim() === "" ? null : Number(lat);
  const lngN = lng.trim() === "" ? null : Number(lng);
  const coordsBad = (latN !== null && !(Math.abs(latN) <= 90)) || (lngN !== null && !(Math.abs(lngN) <= 180)) || (latN === null) !== (lngN === null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!d.name.trim() || coordsBad) return;
    onSave({ ...d, name: d.name.trim(), region: d.region.trim(), note: d.note.trim(), lat: latN, lng: lngN });
  };

  return (
    <Dialog open={open} onClose={onClose} title={d.id ? "edit this place" : "a new place on the map"} wide>
      <form className={k.form} onSubmit={submit}>
        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="place-name">
              what&apos;s it called?
            </label>
            <input id="place-name" className={k.input} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} required autoFocus maxLength={80} placeholder="Boston Public Garden" />
          </div>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="place-region">
              where is that? <span className={k.fieldHint}>(optional)</span>
            </label>
            <input id="place-region" className={k.input} value={d.region} onChange={(e) => setD({ ...d, region: e.target.value })} maxLength={80} placeholder="Boston, MA" />
          </div>
        </div>
        <fieldset className={k.field} style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className={k.fieldLabel} style={{ marginBottom: 6 }}>
            what kind of place?
          </legend>
          <div className={m.kindPicker}>
            {PLACE_KINDS.map((pk) => (
              <label key={pk.id}>
                <input type="radio" name="kind" checked={d.kind === pk.id} onChange={() => setD({ ...d, kind: pk.id as PlaceKind })} />
                <span>
                  <PlaceIcon kind={pk.id} size={40} />
                  {pk.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={k.row}>
          <div className={k.field}>
            <label className={k.fieldLabel} htmlFor="place-date">
              first time we went
            </label>
            <input id="place-date" type="date" className={k.input} value={d.firstVisited} onChange={(e) => setD({ ...d, firstVisited: e.target.value })} required />
          </div>
          <div className={k.field}>
            <span className={k.fieldLabel}>
              real coordinates <span className={k.fieldHint}>(optional)</span>
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <input className={k.input} inputMode="decimal" aria-label="Latitude" placeholder="lat 42.35" value={lat} onChange={(e) => setLat(e.target.value)} />
              <input className={k.input} inputMode="decimal" aria-label="Longitude" placeholder="lng -71.07" value={lng} onChange={(e) => setLng(e.target.value)} />
            </div>
            {coordsBad && <span className={k.fieldHint} role="alert">Both or neither; latitude −90 to 90, longitude −180 to 180.</span>}
          </div>
        </div>
        <div className={k.field}>
          <label className={k.fieldLabel} htmlFor="place-note">
            a line about it <span className={k.fieldHint}>(optional)</span>
          </label>
          <textarea id="place-note" className={k.textarea} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} maxLength={300} />
        </div>
        <p className={k.fieldHint} style={{ margin: 0 }}>
          The drawing isn&apos;t a real map: drag places around wherever they look nicest. Coordinates are kept for a &ldquo;see the real place&rdquo; link.
        </p>
        <div className={k.dialogActions}>
          {onDelete && (
            <button type="button" className={`${k.btn} ${k.btnDanger}`} onClick={onDelete}>
              Remove place
            </button>
          )}
          <span className={k.spacer} />
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`} disabled={!d.name.trim() || coordsBad}>
            {d.id ? "Save" : "Put it on the map"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/* ───────────────────────── the map ───────────────────────── */

export function OurMap() {
  const { items: places, save, remove } = useCollection("places");
  const { items: memories, save: saveMemories } = useCollection("memories");
  const { items: quotes, save: saveQuotes } = useCollection("quotes");
  useData();
  const toast = useToast();

  const [selected, setSelected] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [arranging, setArranging] = useState(false);
  const [editing, setEditing] = useState<PlaceDraft | null>(null);
  const [confirmDel, setConfirmDel] = useState<Place | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);

  const ordered = useMemo(() => [...places].sort(byVisit), [places]);
  const live = useMemo(() => ordered.map((p) => (drag?.id === p.id ? { ...p, mapX: drag.x, mapY: drag.y } : p)), [ordered, drag]);

  const world = useMemo(() => {
    let w = MIN_W;
    let h = MIN_H;
    for (const p of places) {
      w = Math.max(w, p.mapX + 520);
      h = Math.max(h, p.mapY + 420);
    }
    return { w: Math.ceil(w / 100) * 100, h: Math.ceil(h / 100) * 100 };
  }, [places]);

  const bounds = useCallback((ps: Place[]) => {
    if (!ps.length) return { x: 300, y: 200, w: 1200, h: 800 };
    const xs = ps.map((p) => p.mapX);
    const ys = ps.map((p) => p.mapY);
    const x0 = Math.min(...xs) - 140;
    const y0 = Math.min(...ys) - 120;
    return { x: x0, y: y0, w: Math.max(...xs) + 140 - x0, h: Math.max(...ys) + 120 - y0 };
  }, []);

  const initial = useCallback(
    (vp: { w: number; h: number }): View => {
      const bb = bounds(places);
      const s = clamp(Math.min(vp.w / bb.w, vp.h / bb.h), vp.w < 600 ? 0.45 : 0.4, 1);
      return { scale: s, x: vp.w / 2 - (bb.x + bb.w / 2) * s, y: vp.h / 2 - (bb.y + bb.h / 2) * s };
    },
    // first layout only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const pz = usePanZoom({ world, minScale: 0.15, maxScale: 1.8, initial });
  const pzRef = useRef(pz);
  pzRef.current = pz;

  const focusPlace = useCallback((p: Place) => {
    const v = pzRef.current.getView();
    const narrow = pzRef.current.viewport.w < 760;
    // nudge so the pin isn't hidden behind the drawer / bottom sheet
    pzRef.current.focusOn(p.mapX + (narrow ? 0 : 0), p.mapY + (narrow ? 160 / Math.max(v.scale, 0.6) : 0), Math.max(v.scale, 0.75));
  }, []);

  // deep link: /kerrie/map?place=<id>
  useEffect(() => {
    const id = currentQuery().get("place");
    const p = id && places.find((x) => x.id === id);
    if (p) {
      setSelected(p.id);
      window.setTimeout(() => focusPlace(p), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* dragging (arrange mode) */
  const dragRef = useRef<{ id: string; pid: number; sx: number; sy: number; ox: number; oy: number; moved: boolean; x: number; y: number } | null>(null);
  const suppress = useRef(0); // timestamp: ignore the click right after a drag
  const onPlaceDown = (e: React.PointerEvent<HTMLButtonElement>, p: Place) => {
    suppress.current = 0;
    if (!arranging || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: p.id, pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: p.mapX, oy: p.mapY, moved: false, x: p.mapX, y: p.mapY };
  };
  const onPlaceMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.pid !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
    const s = pz.getView().scale;
    d.moved = true;
    d.x = Math.max(60, Math.round(d.ox + (e.clientX - d.sx) / s));
    d.y = Math.max(60, Math.round(d.oy + (e.clientY - d.sy) / s));
    setDrag({ id: d.id, x: d.x, y: d.y });
  };
  const onPlaceUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.pid !== e.pointerId) return;
    dragRef.current = null;
    if (!d.moved) return;
    suppress.current = performance.now() + 400;
    const p = places.find((x) => x.id === d.id);
    if (p) void save({ ...p, mapX: d.x, mapY: d.y });
    setDrag(null);
  };
  const onPlaceClick = (p: Place) => {
    const until = suppress.current;
    suppress.current = 0;
    if (performance.now() < until) return;
    setSelected(p.id);
    setListOpen(false);
    focusPlace(p);
  };

  const onMapClick = (e: MouseEvent) => {
    if (!adding || pz.didPan()) return;
    if ((e.target as HTMLElement).closest("[data-no-pan]")) return;
    const pt = pz.toWorld(e.clientX, e.clientY);
    setAdding(false);
    setEditing({ name: "", region: "", lat: null, lng: null, mapX: Math.round(pt.x), mapY: Math.round(pt.y), kind: "cafe", firstVisited: todayIso(), note: "" });
  };

  const savePlace = async (d: PlaceDraft) => {
    const existing = d.id ? places.find((p) => p.id === d.id) : undefined;
    const rec: Place = existing ? { ...existing, ...d, id: existing.id } : { ...d, id: newId("p-"), createdAt: "", updatedAt: "", createdBy: null, updatedBy: null };
    if (await save(rec)) {
      toast(existing ? "Place updated." : `${rec.name} is on the map.`);
      setSelected(rec.id);
    }
    setEditing(null);
  };

  const deletePlace = async (p: Place) => {
    setEditing(null);
    setSelected(null);
    // Keep memories and quotes, but unhook them from the place.
    const ms = memories.filter((x) => x.placeId === p.id).map((x) => ({ ...x, placeId: null }));
    const qs = quotes.filter((x) => x.placeId === p.id).map((x) => ({ ...x, placeId: null, locationName: p.name }));
    if (ms.length) await saveMemories(ms);
    if (qs.length) await saveQuotes(qs);
    if (await remove(p.id)) toast(`${p.name} was taken off the map.`);
  };

  const place = selected ? places.find((p) => p.id === selected) ?? null : null;
  const linkedMemories = useMemo(
    () => (place ? memories.filter((x) => x.placeId === place.id).sort((a, z) => a.date.localeCompare(z.date)) : []),
    [place, memories],
  );
  const linkedQuotes = useMemo<Quote[]>(
    () =>
      place
        ? quotes.filter((q) => q.placeId === place.id || (!q.placeId && q.locationName.trim().toLowerCase() === place.name.trim().toLowerCase()))
        : [],
    [place, quotes],
  );
  const photos = linkedMemories.flatMap((x) => x.photos.map((p) => ({ ...p, memoryId: x.id })));

  const pathD = useMemo(() => smoothPath(windingPoints(live)), [live]);
  const yearMarks = useMemo(
    () =>
      live
        .map((p, i) => ({ p, prev: live[i - 1] }))
        .filter(({ p, prev }) => prev && prev.firstVisited.slice(0, 4) !== p.firstVisited.slice(0, 4))
        .map(({ p, prev }) => ({ x: (p.mapX + prev!.mapX) / 2, y: (p.mapY + prev!.mapY) / 2 - 30, year: p.firstVisited.slice(0, 4) })),
    [live],
  );

  const lod = pz.view.scale < 0.4 ? "far" : "near";
  const drawerOpen = !!place || listOpen;

  return (
    <main id="main" className={m.page}>
      <SectionHeader title="our map." place="map" meta={plural(places.length, "place")} />

      <div className={m.toolbar}>
        <span className={m.toolbarNote}>{places.length > 1 ? "follow the path, oldest to newest" : "every path starts somewhere"}</span>
        <div className={m.toolEnd}>
          <button type="button" className={k.chip} aria-pressed={listOpen} onClick={() => { setListOpen((o) => !o); setSelected(null); }}>
            <ListIcon size={18} /> places
          </button>
          <button type="button" className={k.chip} aria-pressed={arranging} onClick={() => setArranging((a) => !a)}>
            move things
          </button>
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} aria-pressed={adding} onClick={() => { setAdding((a) => !a); setArranging(false); }}>
            <PinIcon size={18} /> place
          </button>
        </div>
      </div>

      <div className={m.body}>
        <div
          ref={pz.viewportRef}
          className={cx(m.viewport, arranging && m.arranging)}
          data-gesturing={pz.gesturing}
          data-adding={adding}
          tabIndex={0}
          role="region"
          aria-label="Illustrated map. Drag or use arrow keys to look around; plus and minus to zoom."
          onClick={onMapClick}
        >
          <div ref={pz.worldRef} className={m.world} data-lod={lod} style={{ width: world.w, height: world.h }}>
            <svg className={m.decor} width={world.w} height={world.h} aria-hidden="true">
              <Decor w={world.w} h={world.h} places={places} />
              {pathD && (
                <>
                  <path d={pathD} fill="none" stroke="#e2cd9f" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={pathD} fill="none" stroke="rgba(59,43,34,.25)" strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 0" opacity={0.25} />
                  <path className={m.trail} d={pathD} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" strokeDasharray="1 17" />
                </>
              )}
              {yearMarks.map((y) => (
                <text key={y.year + y.x} x={y.x} y={y.y} textAnchor="middle" style={HAND} fontSize={34} fontWeight={700} fill="#a9553f">
                  {y.year}
                </text>
              ))}
            </svg>
            {live.map((p) => (
              <button
                key={p.id}
                type="button"
                {...(arranging ? noPan : touchPans)}
                className={cx(m.place, selected === p.id && m.selected, drag?.id === p.id && m.draggingPlace)}
                style={{ transform: `translate(${p.mapX}px, ${p.mapY}px)` }}
                aria-label={`${p.name}${p.region ? `, ${p.region}` : ""}. First visited ${formatDay(p.firstVisited)}.`}
                aria-pressed={selected === p.id}
                onPointerDown={(e) => onPlaceDown(e, p)}
                onPointerMove={onPlaceMove}
                onPointerUp={onPlaceUp}
                onPointerCancel={onPlaceUp}
                onClick={() => onPlaceClick(p)}
              >
                <PlaceIcon kind={p.kind} />
                <span className={m.label}>{p.name}</span>
                <span className={m.dateLabel}>{formatDay(p.firstVisited, { short: false })}</span>
              </button>
            ))}
          </div>

          {adding && (
            <div className={m.addBanner} {...noPan} role="status">
              tap the map to drop a pin
              <button type="button" className={k.btn} onClick={() => setAdding(false)}>
                cancel
              </button>
            </div>
          )}

          <div className={m.zoom} {...noPan}>
            <button type="button" className={cx(k.iconBtn, m.zoomStep)} onClick={() => pz.zoomBy(1.3)} aria-label="Zoom in">
              <PlusIcon />
            </button>
            <button type="button" className={cx(k.iconBtn, m.zoomStep)} onClick={() => pz.zoomBy(1 / 1.3)} aria-label="Zoom out">
              <MinusIcon />
            </button>
            <button type="button" className={k.iconBtn} onClick={() => pz.fitBounds(bounds(places), 30)} aria-label="Show every place">
              <FitIcon />
            </button>
          </div>
        </div>

        {drawerOpen && (
          <aside className={m.drawer} aria-label={place ? place.name : "All places"}>
            <button
              type="button"
              className={`${k.iconBtn} ${k.btnGhost} ${m.drawerClose}`}
              aria-label="Close"
              onClick={() => {
                setSelected(null);
                setListOpen(false);
              }}
            >
              <CloseIcon />
            </button>

            {place ? (
              <>
                <div className={m.drawerHead}>
                  <PlaceIcon kind={place.kind} size={56} />
                  <div>
                    <h2 className={m.drawerTitle}>{place.name}</h2>
                    <p className={m.drawerSub}>{place.region || PLACE_KINDS.find((x) => x.id === place.kind)?.label}</p>
                  </div>
                </div>
                <dl className={m.factList}>
                  <dt>first went</dt>
                  <dd>{formatDay(place.firstVisited)}</dd>
                  {place.lat !== null && place.lng !== null && (
                    <>
                      <dt>really at</dt>
                      <dd>
                        {place.lat.toFixed(4)}, {place.lng.toFixed(4)} ·{" "}
                        <a href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=15/${place.lat}/${place.lng}`} target="_blank" rel="noopener noreferrer">
                          see it ↗
                        </a>
                      </dd>
                    </>
                  )}
                  {place.createdBy && (
                    <>
                      <dt>added by</dt>
                      <dd>{PEOPLE[place.createdBy]?.name}</dd>
                    </>
                  )}
                </dl>
                {place.note && <p style={{ margin: "12px 0 0" }}>{place.note}</p>}

                <h3>memories here</h3>
                {linkedMemories.length ? (
                  <ul className={m.memoryLinks}>
                    {linkedMemories.map((x) => (
                      <li key={x.id}>
                        <Link className={m.memoryLink} href={`/kerrie/archives#memory-${x.id}`}>
                          {x.photos[0] ? (
                            <span className={m.thumb}>
                              <PhotoView photo={x.photos[0]} />
                            </span>
                          ) : null}
                          <span>
                            <b>{x.title}</b>
                            <br />
                            <small>{formatDay(x.date)}</small>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={m.muted}>None yet.</p>
                )}

                <h3>things we said here</h3>
                {linkedQuotes.length ? (
                  <ul className={m.quoteLinks}>
                    {linkedQuotes.map((q) => (
                      <li key={q.id}>
                        <Link className={cx(m.quoteLink, nb[`c_${q.colour}`])} style={{ background: "var(--note)" }} href={`/kerrie/notices?note=${encodeURIComponent(q.id)}`}>
                          “{q.text}”<small>— {PEOPLE[q.saidBy]?.name}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={m.muted}>Nothing on the noticeboard from here yet.</p>
                )}

                {photos.length > 0 && (
                  <>
                    <h3>photos</h3>
                    <div className={m.photoRow}>
                      {photos.map((p) => (
                        <Link key={p.id} href={`/kerrie/archives#memory-${p.memoryId}`} className={m.thumb} title={p.caption || p.alt}>
                          <PhotoView photo={p} />
                        </Link>
                      ))}
                    </div>
                  </>
                )}

                <div className={m.drawerActions}>
                  <Link className={`${k.btn} ${k.btnPrimary}`} href={`/kerrie/archives?new=1&place=${encodeURIComponent(place.id)}`}>
                    <PlusIcon size={18} /> memory here
                  </Link>
                  <button type="button" className={k.btn} onClick={() => setEditing({ ...place })}>
                    <PencilIcon size={18} /> edit
                  </button>
                  <button type="button" className={k.btn} aria-label={`Remove ${place.name}`} onClick={() => setConfirmDel(place)}>
                    <TrashIcon size={18} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className={m.drawerTitle}>all our places</h2>
                <p className={m.drawerSub}>In the order we found them.</p>
                {ordered.length ? (
                  <ol className={m.placeList}>
                    {ordered.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(p.id);
                            setListOpen(false);
                            focusPlace(p);
                          }}
                        >
                          <PlaceIcon kind={p.kind} size={36} />
                          <span>
                            {p.name}
                            <small>{formatDay(p.firstVisited)}</small>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className={m.muted}>No places yet. Use “place” to drop the first pin.</p>
                )}
              </>
            )}
          </aside>
        )}
      </div>

      <PlaceEditor
        open={!!editing}
        initial={editing ?? { name: "", region: "", lat: null, lng: null, mapX: 0, mapY: 0, kind: "cafe", firstVisited: todayIso(), note: "" }}
        onSave={savePlace}
        onDelete={editing?.id ? () => setConfirmDel(places.find((p) => p.id === editing.id) ?? null) : undefined}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={!!confirmDel}
        title={`Take ${confirmDel?.name ?? "this place"} off the map?`}
        body="Memories and notes from here are kept. They just won't be pinned to this spot any more."
        confirmLabel="Remove it"
        onClose={() => setConfirmDel(null)}
        onConfirm={() => confirmDel && void deletePlace(confirmDel)}
      />
    </main>
  );
}
