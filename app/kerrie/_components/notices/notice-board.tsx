"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import k from "../../kerrie.module.css";
import b from "./board.module.css";
import { SectionHeader } from "../section-header";
import { ConfirmDialog, Dialog } from "../dialog";
import { useToast } from "../providers";
import { NoteFace } from "./note-face";
import { NoteEditor, blankDraft, type Draft } from "./note-editor";
import { Minimap } from "./minimap";
import { BoardIcon, DiceIcon, DownIcon, FitIcon, ListIcon, MinusIcon, PencilIcon, PlusIcon, SearchIcon, StarIcon, TrashIcon, UpIcon } from "../icons";
import { useLexicon } from "../../_lib/lexicon";
import { useCollection, useData } from "../../_lib/store";
import { noPan, touchPans, usePanZoom, type View } from "../../_lib/use-pan-zoom";
import { PEOPLE, PERSON_IDS, type Person, type Quote } from "../../_lib/types";
import { clamp, cx, formatDay, newId, plural } from "../../_lib/util";
import { currentQuery } from "../../_lib/url";

/** Approximate footprint of a note, for culling, placement and tidying. */
const NOTE_W = 262;
const NOTE_H = 240;
const MIN_W = 3200;
const MIN_H = 2200;
const FAR_SCALE = 0.42;

type Who = "all" | Person;

function matches(q: Quote, needle: string, placeName: Map<string, string>) {
  const hay = [q.text, q.context, q.locationName, q.placeId ? placeName.get(q.placeId) : "", PEOPLE[q.saidBy]?.name, q.date, formatDay(q.date)]
    .join(" ")
    .toLowerCase();
  return needle.split(/\s+/).every((w) => hay.includes(w));
}

function boundsOf(qs: Quote[]) {
  if (!qs.length) return null;
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const q of qs) {
    x0 = Math.min(x0, q.x);
    y0 = Math.min(y0, q.y);
    x1 = Math.max(x1, q.x + NOTE_W);
    y1 = Math.max(y1, q.y + NOTE_H);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/* ───────────────────────── a note on the board ───────────────────────── */

interface NoteEvents {
  down: (e: RPointerEvent<HTMLButtonElement>) => void;
  move: (e: RPointerEvent<HTMLButtonElement>) => void;
  up: (e: RPointerEvent<HTMLButtonElement>) => void;
  click: (id: string) => void;
  key: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

const BoardNote = memo(function BoardNote({
  quote,
  placeName,
  x,
  y,
  dim,
  hit,
  current,
  dragging,
  events,
}: {
  quote: Quote;
  placeName?: string;
  x: number;
  y: number;
  dim: boolean;
  hit: boolean;
  current: boolean;
  dragging: boolean;
  events: NoteEvents;
}) {
  const who = PEOPLE[quote.saidBy]?.name ?? quote.saidBy;
  return (
    <button
      type="button"
      {...touchPans}
      data-note-id={quote.id}
      className={cx(b.note, dim && b.dim, hit && b.hit, current && b.current, dragging && b.dragging)}
      style={{ transform: `translate(${x}px, ${y}px) rotate(${quote.rotation}deg)` }}
      aria-label={`${who}: “${quote.text}”, ${formatDay(quote.date)}${quote.favourite ? ", favourite" : ""}`}
      aria-describedby="notices-drag-help"
      onPointerDown={events.down}
      onPointerMove={events.move}
      onPointerUp={events.up}
      onPointerCancel={events.up}
      onClick={() => events.click(quote.id)}
      onKeyDown={events.key}
      onContextMenu={(e) => e.preventDefault()}
    >
      <NoteFace quote={quote} placeName={placeName} />
    </button>
  );
});

/* ───────────────────────── the board ───────────────────────── */

export function NoticeBoard() {
  const lex = useLexicon();
  const { items: quotes, save, remove } = useCollection("quotes");
  const { items: places } = useCollection("places");
  const { me } = useData();
  const toast = useToast();

  const [mode, setMode] = useState<"board" | "pile">("board");
  const [who, setWho] = useState<Who>("all");
  const [favOnly, setFavOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [spot, setSpot] = useState<{ id: string; random?: boolean } | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [confirmDel, setConfirmDel] = useState<Quote | null>(null);
  const [confirmTidy, setConfirmTidy] = useState(false);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);

  const placeName = useMemo(() => new Map(places.map((p) => [p.id, p.name])), [places]);

  const world = useMemo(() => {
    let w = MIN_W;
    let h = MIN_H;
    for (const q of quotes) {
      w = Math.max(w, q.x + NOTE_W + 500);
      h = Math.max(h, q.y + NOTE_H + 500);
    }
    return { w: Math.ceil(w / 100) * 100, h: Math.ceil(h / 100) * 100 };
  }, [quotes]);

  const filtered = useMemo(
    () => quotes.filter((q) => (who === "all" || q.saidBy === who) && (!favOnly || q.favourite)),
    [quotes, who, favOnly],
  );

  const needle = query.trim().toLowerCase();
  const hits = useMemo(
    () => (needle ? filtered.filter((q) => matches(q, needle, placeName)).sort((a, z) => z.date.localeCompare(a.date)) : []),
    [filtered, needle, placeName],
  );
  const hitIds = useMemo(() => new Set(hits.map((h) => h.id)), [hits]);
  const currentHit = hits.length ? hits[((cursor % hits.length) + hits.length) % hits.length] : null;

  const initialView = useCallback(
    (vp: { w: number; h: number }): View => {
      const bb = boundsOf(quotes) ?? { x: MIN_W / 2 - 400, y: MIN_H / 2 - 300, w: 800, h: 600 };
      const s = clamp(Math.min((vp.w - 60) / bb.w, (vp.h - 60) / bb.h), vp.w < 600 ? 0.5 : 0.45, 1);
      return { scale: s, x: vp.w / 2 - (bb.x + bb.w / 2) * s, y: vp.h / 2 - (bb.y + bb.h / 2) * s };
    },
    // Only used once, on first layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const pz = usePanZoom({ world, minScale: 0.12, maxScale: 2, initial: initialView });
  const pzRef = useRef(pz);
  pzRef.current = pz;
  const { view, viewport } = pz;

  const goTo = useCallback((q: Quote, scale?: number) => {
    const p = pzRef.current;
    p.focusOn(q.x + NOTE_W / 2, q.y + NOTE_H / 2, scale ?? Math.max(p.getView().scale, 0.85));
  }, []);

  // Only render notes near the viewport. Hundreds of notes stay cheap.
  const rendered = useMemo(() => {
    const ordered = [...filtered].sort((a, z) => (a.updatedAt < z.updatedAt ? -1 : 1));
    if (!viewport.w) return ordered;
    const m = Math.min(600, 300 / view.scale); // ~300px of screen, capped
    const x0 = -view.x / view.scale - m;
    const y0 = -view.y / view.scale - m;
    const x1 = x0 + viewport.w / view.scale + 2 * m;
    const y1 = y0 + viewport.h / view.scale + 2 * m;
    return ordered.filter((q) => q.id === drag?.id || (q.x + NOTE_W > x0 && q.x < x1 && q.y + NOTE_H > y0 && q.y < y1));
  }, [filtered, view, viewport, drag?.id]);

  /* ── dragging notes ── */

  const quotesRef = useRef(quotes);
  quotesRef.current = quotes;
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    moved: boolean;
    armed: boolean; // touch: only after a long-press
    x: number;
    y: number;
    timer?: number;
  } | null>(null);
  // Swallow only the click that immediately follows a drag (mouse fires one;
  // touch usually doesn't, so a plain flag would eat the next real tap).
  const suppressClick = useRef<{ id: string; until: number } | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const events = useMemo<NoteEvents>(
    () => ({
      down(e) {
        suppressClick.current = null; // a new gesture: never swallow its click
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const id = e.currentTarget.dataset.noteId!;
        const q = quotesRef.current.find((x) => x.id === id);
        if (!q) return;
        const touch = e.pointerType === "touch";
        const d = { id, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, ox: q.x, oy: q.y, moved: false, armed: !touch, x: q.x, y: q.y } as NonNullable<typeof dragRef.current>;
        dragRef.current = d;
        if (!touch) {
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
        // Touch: a swipe pans the board; holding still for a moment picks the note up.
        d.timer = window.setTimeout(() => {
          if (dragRef.current !== d || pzRef.current.didPan()) return;
          d.armed = true;
          pzRef.current.releasePointer(d.pointerId);
          suppressClick.current = { id: d.id, until: performance.now() + 60_000 };
          navigator.vibrate?.(8);
          setDrag({ id: d.id, x: d.x, y: d.y });
        }, 320);
      },
      move(e) {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId || !d.armed) return;
        if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
        const s = pzRef.current.getView().scale;
        d.moved = true;
        d.x = Math.max(0, Math.round(d.ox + (e.clientX - d.sx) / s));
        d.y = Math.max(0, Math.round(d.oy + (e.clientY - d.sy) / s));
        setDrag({ id: d.id, x: d.x, y: d.y });
      },
      up(e) {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId) return;
        dragRef.current = null;
        window.clearTimeout(d.timer);
        if (!d.moved) {
          if (d.armed && e.pointerType === "touch") setDrag(null);
          return;
        }
        suppressClick.current = { id: d.id, until: performance.now() + 400 };
        const q = quotesRef.current.find((x) => x.id === d.id);
        if (q) void saveRef.current({ ...q, x: d.x, y: d.y });
        setDrag(null);
      },
      click(id) {
        const sc = suppressClick.current;
        suppressClick.current = null;
        if (sc && sc.id === id && performance.now() < sc.until) return;
        setSpot({ id });
      },
      key(e) {
        if (!e.altKey || !e.key.startsWith("Arrow")) return;
        e.preventDefault();
        const id = e.currentTarget.dataset.noteId!;
        const q = quotesRef.current.find((x) => x.id === id);
        if (!q) return;
        const step = e.shiftKey ? 60 : 15;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        void saveRef.current({ ...q, x: Math.max(0, q.x + dx), y: Math.max(0, q.y + dy) });
      },
    }),
    [],
  );

  /* ── search: fly to results ── */

  useEffect(() => setCursor(0), [needle, who, favOnly]);

  useEffect(() => {
    if (mode !== "board" || !currentHit) return;
    const t = window.setTimeout(() => goTo(currentHit), 350);
    return () => window.clearTimeout(t);
  }, [currentHit, mode, goTo]);

  /* ── deep link: /kerrie/notices?note=<id> ── */

  useEffect(() => {
    const id = currentQuery().get("note");
    const q = id && quotesRef.current.find((x) => x.id === id);
    if (q) {
      goTo(q, 1);
      setSpot({ id: q.id });
    }
  }, [goTo]);

  /* ── actions ── */

  const freeSpot = useCallback(() => {
    const p = pzRef.current;
    const v = p.getView();
    const cxw = (p.viewport.w / 2 - v.x) / v.scale - NOTE_W / 2;
    const cyw = (p.viewport.h / 2 - v.y) / v.scale - NOTE_H / 2;
    const clear = (x: number, y: number) =>
      quotesRef.current.every((q) => x + NOTE_W + 16 < q.x || x > q.x + NOTE_W + 16 || y + NOTE_H + 16 < q.y || y > q.y + NOTE_H + 16);
    for (let ring = 0; ring < 40; ring++) {
      const steps = Math.max(1, ring * 8);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Math.round(cxw + Math.cos(a) * ring * 110);
        const y = Math.round(cyw + Math.sin(a) * ring * 110);
        if (x >= 40 && y >= 40 && clear(x, y)) return { x, y };
      }
    }
    return { x: Math.max(40, Math.round(cxw)), y: Math.max(40, Math.round(cyw)) };
  }, []);

  const saveDraft = async (d: Draft) => {
    const existing = d.id ? quotes.find((q) => q.id === d.id) : undefined;
    if (existing) {
      if (await save({ ...existing, ...d, id: existing.id })) toast("Note updated.");
    } else {
      const pos = mode === "board" ? freeSpot() : { x: 120 + Math.random() * 400, y: 120 + Math.random() * 300 };
      const rec: Quote = {
        ...d,
        id: newId("q-"),
        createdAt: "",
        updatedAt: "",
        createdBy: null,
        updatedBy: null,
        x: pos.x,
        y: pos.y,
        rotation: Math.round((Math.random() - 0.5) * 70) / 10,
      };
      if (await save(rec)) {
        toast("Pinned up.");
        if (mode === "board") window.setTimeout(() => goTo(rec), 120);
      }
    }
    setEditing(null);
  };

  const doDelete = async (q: Quote) => {
    setSpot(null);
    setEditing(null);
    if (await remove(q.id)) {
      toast("Note taken down.", { label: "Undo", onAction: () => void save(q, { touch: false }) });
    }
  };

  const toggleFav = (q: Quote) => void save({ ...q, favourite: !q.favourite });

  const random = () => {
    const pool = needle ? hits : filtered;
    if (!pool.length) return toast("Nothing on the board to pick from.");
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick.id === spot?.id) pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    if (mode === "board") {
      setSpot(null);
      goTo(pick, Math.max(pz.getView().scale, 0.9));
      window.setTimeout(() => setSpot({ id: pick.id, random: true }), 520);
    } else setSpot({ id: pick.id, random: true });
  };

  const fitAll = () => {
    const bb = boundsOf(filtered.length ? filtered : quotes);
    if (bb) pz.fitBounds(bb, 40);
  };

  const tidy = async () => {
    const before = quotes.map((q) => ({ ...q }));
    const sorted = [...quotes].sort((a, z) => a.date.localeCompare(z.date));
    const cols = Math.max(5, Math.round(Math.sqrt(sorted.length * 1.6)));
    const jitter = () => Math.round((Math.random() - 0.5) * 36);
    const next = sorted.map((q, i) => ({
      ...q,
      x: 140 + (i % cols) * 300 + jitter(),
      y: 160 + Math.floor(i / cols) * 300 + jitter(),
      rotation: Math.round((Math.random() - 0.5) * 70) / 10,
    }));
    if (await save(next)) {
      window.setTimeout(() => {
        const bb = boundsOf(next);
        if (bb) pzRef.current.fitBounds(bb, 40);
      }, 60);
      toast("Tidied, oldest first.", { label: "Undo", onAction: () => void save(before, { touch: false }) });
    }
  };

  const spotQuote = spot ? quotes.find((q) => q.id === spot.id) ?? null : null;
  const pile = useMemo(() => [...(needle ? hits : filtered)].sort((a, z) => z.date.localeCompare(a.date)), [needle, hits, filtered]);
  const lod = view.scale < FAR_SCALE ? "far" : "near";
  const counts = useMemo(() => {
    const c: Record<Person, number> = { abby: 0, kerrie: 0 };
    for (const q of quotes) c[q.saidBy] = (c[q.saidBy] ?? 0) + 1;
    return c;
  }, [quotes]);

  return (
    <main id="main" className={b.page}>
      <SectionHeader title="notices." place="notices" meta={plural(quotes.length, "note")} />

      <div className={b.toolbar} role="toolbar" aria-label="Notice board tools">
        <div className={b.search}>
          <SearchIcon size={18} />
          <label htmlFor="notice-search" className={k.srOnly}>
            Search notes
          </label>
          <input
            id="notice-search"
            className={b.searchInput}
            type="search"
            placeholder="search what we said…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hits.length) {
                e.preventDefault();
                setCursor((c) => c + (e.shiftKey ? -1 : 1));
              }
            }}
          />
        </div>
        {needle && (
          <div className={b.results} aria-live="polite">
            {hits.length ? `${(((cursor % hits.length) + hits.length) % hits.length) + 1} of ${hits.length}` : "no luck"}
            {hits.length > 1 && (
              <>
                <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} onClick={() => setCursor((c) => c - 1)} aria-label="Previous match">
                  <UpIcon size={18} />
                </button>
                <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} onClick={() => setCursor((c) => c + 1)} aria-label="Next match">
                  <DownIcon size={18} />
                </button>
              </>
            )}
          </div>
        )}

        <div className={cx(k.chips, b.chipScroller)} role="group" aria-label="Filter notes">
          <button type="button" className={k.chip} aria-pressed={who === "all"} onClick={() => setWho("all")}>
            everyone
          </button>
          {PERSON_IDS.map((p) => (
            <button key={p} type="button" className={k.chip} aria-pressed={who === p} onClick={() => setWho(who === p ? "all" : p)}>
              {PEOPLE[p].name} <small>{counts[p]}</small>
            </button>
          ))}
          <button type="button" className={k.chip} aria-pressed={favOnly} onClick={() => setFavOnly((f) => !f)}>
            <StarIcon size={16} filled={favOnly} /> favourites
          </button>
        </div>

        <div className={cx(b.toolGroup, b.toolEnd)}>
          <div className={k.chips} role="group" aria-label="View">
            <button type="button" className={k.chip} aria-pressed={mode === "board"} onClick={() => setMode("board")} title="Board">
              <BoardIcon size={18} />
              <span className={b.hideSmall}>board</span>
            </button>
            <button type="button" className={k.chip} aria-pressed={mode === "pile"} onClick={() => setMode("pile")} title="List">
              <ListIcon size={18} />
              <span className={b.hideSmall}>list</span>
            </button>
          </div>
          <button type="button" className={k.btn} onClick={random} title="Show a random note">
            <DiceIcon size={18} />
            <span className={b.hideSmall}>random</span>
          </button>
          {mode === "board" && (
            <button type="button" className={cx(k.btn, b.hideSmall)} onClick={() => setConfirmTidy(true)}>
              tidy up
            </button>
          )}
        </div>
        <button type="button" className={cx(k.btn, k.btnPrimary, b.newBtn)} onClick={() => setEditing(blankDraft(me))}>
          <PlusIcon size={18} /> note
        </button>
      </div>

      <p id="notices-drag-help" className={k.srOnly}>
        Press Enter to open. Hold Alt (Option) and use the arrow keys to move the note around the board. On a touchscreen, press and hold a note to pick it up.
      </p>

      {/* The board stays mounted (just hidden) in list view so its pan/zoom
          listeners and resize observer keep pointing at the same element. */}
      <div className={b.frame} hidden={mode !== "board"}>
          <div
            ref={pz.viewportRef}
            className={b.viewport}
            data-gesturing={pz.gesturing}
            tabIndex={0}
            role="region"
            aria-label="Notice board. Drag or use the arrow keys to look around; plus and minus to zoom."
          >
            <div ref={pz.worldRef} className={b.world} data-lod={lod} style={{ width: world.w, height: world.h }}>
              <span className={b.boardLabel} style={{ left: 40, top: 20 }} aria-hidden="true">
                {lex.places.notices?.name ?? "notices."}
              </span>
              {rendered.map((q) => {
                const dragging = drag?.id === q.id;
                return (
                  <BoardNote
                    key={q.id}
                    quote={q}
                    placeName={q.placeId ? placeName.get(q.placeId) : undefined}
                    x={dragging ? drag.x : q.x}
                    y={dragging ? drag.y : q.y}
                    dim={!!needle && !hitIds.has(q.id)}
                    hit={!!needle && hitIds.has(q.id)}
                    current={currentHit?.id === q.id}
                    dragging={dragging}
                    events={events}
                  />
                );
              })}
            </div>
            {!filtered.length && (
              <div className={b.emptyBoard}>
                {quotes.length ? "No notes match that filter." : "An empty board! Pin up the first thing one of us said."}
              </div>
            )}
            <div className={b.zoom} {...noPan}>
              <button type="button" className={cx(k.iconBtn, b.zoomStep)} onClick={() => pz.zoomBy(1.3)} aria-label="Zoom in">
                <PlusIcon />
              </button>
              <span className={b.zoomLevel} aria-live="polite">
                {Math.round(view.scale * 100)}%
              </span>
              <button type="button" className={cx(k.iconBtn, b.zoomStep)} onClick={() => pz.zoomBy(1 / 1.3)} aria-label="Zoom out">
                <MinusIcon />
              </button>
              <button type="button" className={k.iconBtn} onClick={fitAll} aria-label="See every note">
                <FitIcon />
              </button>
            </div>
            <Minimap world={world} quotes={filtered} view={view} viewport={viewport} onJump={(x, y) => pz.focusOn(x, y, undefined, 0)} />
          </div>
      </div>

      {mode === "pile" && (
        <div className={b.pileWrap}>
          {pile.length ? (
            <ol className={b.pile}>
              {pile.map((q) => (
                <li key={q.id} className={cx(b.strip, b[`c_${q.colour}`])}>
                  <button type="button" className={b.stripBody} onClick={() => setSpot({ id: q.id })}>
                    <span className={b.stripText}>“{q.text}”</span>
                    <span className={b.stripMeta}>
                      <b>— {PEOPLE[q.saidBy]?.name}</b> · {formatDay(q.date)}
                      {q.placeId ? ` · ${placeName.get(q.placeId) ?? ""}` : q.locationName ? ` · ${q.locationName}` : ""}
                      {q.context ? ` · ${q.context}` : ""}
                    </span>
                  </button>
                  <div className={b.stripActions}>
                    <button
                      type="button"
                      className={`${k.iconBtn} ${k.btnGhost}`}
                      aria-pressed={q.favourite}
                      aria-label={q.favourite ? "Unfavourite" : "Favourite"}
                      onClick={() => toggleFav(q)}
                      style={{ color: q.favourite ? "#b8791a" : undefined }}
                    >
                      <StarIcon filled={q.favourite} />
                    </button>
                    <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} aria-label="Edit" onClick={() => setEditing({ ...q })}>
                      <PencilIcon />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className={k.empty} style={{ color: "#f6eddc" }}>
              {quotes.length ? "No notes match that." : "Nothing here yet."}
            </p>
          )}
        </div>
      )}

      {/* spotlight */}
      <Dialog open={!!spotQuote} onClose={() => setSpot(null)} title={spot?.random ? "from the board…" : "a note"}>
        {spotQuote && (
          <div className={b.spotlight}>
            <NoteFace quote={spotQuote} placeName={spotQuote.placeId ? placeName.get(spotQuote.placeId) : undefined} big />
            <dl className={b.details}>
              <dt>said by</dt>
              <dd>{PEOPLE[spotQuote.saidBy]?.name}</dd>
              <dt>when</dt>
              <dd>{formatDay(spotQuote.date)}</dd>
              {(spotQuote.placeId || spotQuote.locationName) && (
                <>
                  <dt>where</dt>
                  <dd>
                    {spotQuote.placeId ? (
                      <a href={`/kerrie/map?place=${encodeURIComponent(spotQuote.placeId)}`}>{placeName.get(spotQuote.placeId) ?? "a place on our map"}</a>
                    ) : (
                      spotQuote.locationName
                    )}
                  </dd>
                </>
              )}
              {spotQuote.context && (
                <>
                  <dt>context</dt>
                  <dd>{spotQuote.context}</dd>
                </>
              )}
              {spotQuote.createdBy && (
                <>
                  <dt>pinned by</dt>
                  <dd>{PEOPLE[spotQuote.createdBy]?.name}</dd>
                </>
              )}
            </dl>
            <div className={k.dialogActions} style={{ width: "100%" }}>
              <button
                type="button"
                className={k.btn}
                aria-pressed={spotQuote.favourite}
                onClick={() => toggleFav(spotQuote)}
                style={{ color: spotQuote.favourite ? "#9a6412" : undefined }}
              >
                <StarIcon filled={spotQuote.favourite} size={18} /> {spotQuote.favourite ? "favourite" : "favourite?"}
              </button>
              <button type="button" className={k.btn} onClick={() => setEditing({ ...spotQuote })}>
                <PencilIcon size={18} /> edit
              </button>
              <button type="button" className={k.btn} onClick={() => setConfirmDel(spotQuote)} aria-label="Take this note down">
                <TrashIcon size={18} />
              </button>
              <span className={k.spacer} />
              {spot?.random ? (
                <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={random}>
                  <DiceIcon size={18} /> another
                </button>
              ) : (
                mode === "board" && (
                  <button
                    type="button"
                    className={k.btn}
                    onClick={() => {
                      setSpot(null);
                      goTo(spotQuote, 1);
                    }}
                  >
                    find on board
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </Dialog>

      <NoteEditor
        open={!!editing}
        initial={editing ?? blankDraft(me)}
        places={places}
        onSave={saveDraft}
        onDelete={editing?.id ? () => setConfirmDel(quotes.find((q) => q.id === editing.id) ?? null) : undefined}
        onClose={() => setEditing(null)}
      />

      <ConfirmDialog
        open={!!confirmDel}
        title="Take this note down?"
        body={confirmDel ? <p style={{ margin: 0 }}>“{confirmDel.text}”</p> : null}
        confirmLabel="Take it down"
        onClose={() => setConfirmDel(null)}
        onConfirm={() => confirmDel && void doDelete(confirmDel)}
      />

      <ConfirmDialog
        open={confirmTidy}
        title="Tidy the whole board?"
        body="Every note gets re-pinned in loose rows, oldest first. You can undo straight afterwards."
        confirmLabel="Tidy up"
        onClose={() => setConfirmTidy(false)}
        onConfirm={() => void tidy()}
      />
    </main>
  );
}

