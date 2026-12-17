"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import c from "./cinema.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { Dialog } from "../dialog";
import { DiceIcon, PlusIcon, StarIcon } from "../icons";
import { useFeature } from "../rooms/use-feature";
import { BLANK_META, RecordEditor, ScorePair, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { useLexicon } from "../../_lib/lexicon";
import { linkHost, safeLink } from "../../_lib/links";
import type { ScreenKind, Screening } from "../../_lib/types";
import { cx, formatDay, hashString, newId, plural, todayIso } from "../../_lib/util";

const INK = "#3b2b22";
const KIND: Record<ScreenKind, string> = { film: "film", tv: "series", documentary: "documentary" };
const PALETTES = [
  ["#33465b", "#d8a748", "#c4553f", "#f3e6c8"],
  ["#8a3b2b", "#f0c987", "#2f5a4e", "#f6ecd8"],
  ["#2f5a4e", "#e8b4a0", "#d8a748", "#f3e6c8"],
  ["#6b4a7a", "#e9c46a", "#d9799e", "#fbf6ec"],
  ["#d8a748", "#33465b", "#a9553f", "#fbf6ec"],
  ["#7fa3a0", "#3b2b22", "#c4553f", "#f6ecd8"],
];

/** Breaks a title over a few poster lines. */
function lines(title: string): string[] {
  const out: string[] = [];
  for (const w of title.split(/\s+/)) {
    const last = out[out.length - 1];
    if (last !== undefined && (last + " " + w).length <= 13) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out.length > 4 ? [...out.slice(0, 3), `${out[3]}…`] : out;
}

/** An invented poster for anything: the title picks the colours and the picture. */
export function Poster({ s, size = 150 }: { s: Pick<Screening, "title" | "kind">; size?: number }) {
  const seed = hashString(s.title.toLowerCase());
  const [bg, a, b, paper] = PALETTES[hashString(`${s.title} ink`) % PALETTES.length];
  const scene = hashString(`scene ${s.title}`) % 6;
  const t = lines(s.title);
  const fs = Math.min(25, 126 / (Math.max(5, ...t.map((l) => l.length)) * 0.6));
  const n = (i: number) => Array.from({ length: i }, (_, x) => x);
  return (
    <svg viewBox="0 0 150 216" width={size} height={size * 1.44} aria-hidden="true" className={c.poster}>
      <rect x={2} y={2} width={146} height={212} fill={bg} stroke={INK} strokeWidth={4} />
      {scene === 0 && (
        <g>
          <circle cx={96} cy={52} r={26} fill={a} stroke={INK} strokeWidth={2.6} />
          <path d="M4 112q36-28 74-10t68-14v42H4z" fill={b} stroke={INK} strokeWidth={2.6} />
          <path d="M4 128q44-18 80-6t62-8v22H4z" fill={INK} opacity={0.55} />
        </g>
      )}
      {scene === 1 && (
        <g>
          <path d="M75 20L22 132h106z" fill={a} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={75} cy={98} r={17} fill={paper} stroke={INK} strokeWidth={2.6} />
          <circle cx={75} cy={98} r={7} fill={INK} />
          <path d="M75 8v8M38 20l5 7M112 20l-5 7" stroke={paper} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      {scene === 2 && (
        <g>
          {n(5).map((i) => (
            <rect key={i} x={14 + i * 25} y={56 + ((seed >> i) % 4) * 14} width={21} height={78 - ((seed >> i) % 4) * 14} fill={i % 2 ? a : b} stroke={INK} strokeWidth={2.4} />
          ))}
          {n(8).map((i) => (
            <rect key={i} x={19 + (i % 4) * 33} y={100 + Math.floor(i / 4) * 15} width={5} height={7} fill={paper} />
          ))}
          <circle cx={118} cy={32} r={13} fill={paper} stroke={INK} strokeWidth={2.4} />
        </g>
      )}
      {scene === 3 && (
        <g>
          {n(6).map((i) => (
            <path key={i} d={`M4 ${36 + i * 18}q18-12 36 0t36 0 36 0 34 0`} stroke={i % 2 ? a : paper} strokeWidth={5} fill="none" strokeLinecap="round" />
          ))}
          <path d="M44 88h64l-12 22H58z" fill={b} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M76 88V38l30 42z" fill={paper} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        </g>
      )}
      {scene === 4 && (
        <g>
          <path d="M40 134c-12-50 0-108 35-108s47 58 35 108z" fill={a} stroke={INK} strokeWidth={2.8} />
          <path d="M55 66q20-12 40 0" stroke={INK} strokeWidth={3} fill="none" />
          <circle cx={62} cy={78} r={6} fill={paper} stroke={INK} strokeWidth={2.4} />
          <circle cx={88} cy={78} r={6} fill={paper} stroke={INK} strokeWidth={2.4} />
          <path d="M34 36h82l-12-18H46z" fill={b} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        </g>
      )}
      {scene === 5 && (
        <g>
          <path d="M44 42h62v92H44z" fill={a} stroke={INK} strokeWidth={2.8} />
          <path d="M54 52h42v82H54z" fill={INK} />
          <path d="M54 134V52l28 12v70z" fill={b} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M96 134l34 0-34-40z" fill={paper} opacity={0.5} />
          <circle cx={76} cy={98} r={3} fill={paper} />
        </g>
      )}
      <rect x={4} y={136} width={142} height={76} fill={paper} stroke={INK} strokeWidth={2} />
      {t.map((l, i) => (
        <text key={i} x={75} y={168 - (t.length - 1) * fs * 0.48 + i * fs * 0.98 + fs * 0.26} textAnchor="middle" style={{ fontFamily: "var(--k-font-display), Georgia, serif" }} fontSize={fs} fontWeight={700} fill={INK}>
          {l}
        </text>
      ))}
      <text x={75} y={208} textAnchor="middle" style={{ fontFamily: "var(--k-font-hand), cursive" }} fontSize={14} fill={INK}>
        {KIND[s.kind]}
      </text>
    </svg>
  );
}

type Draft = Omit<Screening, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;
const blank = (status: Screening["status"]): Draft => ({ id: "", title: "", kind: "film", status, season: null, episode: null, where: "", url: "", favourite: false, finished: status === "watched" ? todayIso() : "", scoreAbby: null, scoreKerrie: null, notes: "" });

const progress = (s: Screening) => (s.kind === "film" ? "" : [s.season ? `series ${s.season}` : "", s.episode ? `episode ${s.episode}` : ""].filter(Boolean).join(", "));

const FIELDS: FieldSpec[] = [
  { key: "title", kind: "text", label: "what's it called?", required: true, max: 80, placeholder: "The Great Sourdough Heist" },
  { kind: "row", fields: [
    { key: "kind", kind: "choice", label: "it's a", options: [{ id: "film", label: "film" }, { id: "tv", label: "series" }, { id: "documentary", label: "documentary" }] },
    { key: "status", kind: "choice", label: "and we", options: [{ id: "want", label: "want to watch it" }, { id: "watching", label: "are watching it" }, { id: "watched", label: "have watched it" }] },
  ] },
  { kind: "row", fields: [
    { key: "season", kind: "number", label: "series", min: 1 },
    { key: "episode", kind: "number", label: "episode we're on", min: 1 },
  ] },
  { kind: "row", fields: [
    { key: "where", kind: "text", label: "where it's on", max: 60, placeholder: "the sofa" },
    { key: "url", kind: "text", label: "link", max: 400, placeholder: "https://…" },
  ] },
  { key: "finished", kind: "date", label: "finished on (blank if we haven't, or can't remember)" },
  { kind: "scores" },
  { key: "favourite", kind: "toggle", label: "a favourite" },
  { key: "notes", kind: "textarea", label: "notes", placeholder: "It was the ferryman." },
];

export function Cinema() {
  const lex = useLexicon();
  const feature = useFeature("film");
  const { items, save, remove } = useCollection("screenings");
  const toast = useToast();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [kind, setKind] = useState<ScreenKind | "all" | "fav">("all");
  const [picking, setPicking] = useState(false);

  const shown = useMemo(() => items.filter((s) => kind === "all" || (kind === "fav" ? s.favourite : s.kind === kind)), [items, kind]);
  const now = shown.filter((s) => s.status === "watching").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const next = shown.filter((s) => s.status === "want").sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.title.localeCompare(b.title));
  const seen = shown.filter((s) => s.status === "watched").sort((a, b) => b.finished.localeCompare(a.finished) || a.title.localeCompare(b.title));
  const marquee = items.filter((s) => s.status === "watching").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];

  const onSave = async (d: Draft) => {
    if (d.url.trim() && !safeLink(d.url)) return toast("That link doesn't look right.");
    const existing = d.id ? items.find((x) => x.id === d.id) : undefined;
    const film = d.kind === "film";
    const rec = { ...(existing ?? BLANK_META), ...d, id: d.id || newId("sc-"), title: d.title.trim(), url: safeLink(d.url), season: film ? null : d.season, episode: film ? null : d.episode } as Screening;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Saved." : d.status === "want" ? "Coming soon." : d.status === "watching" ? "Up on the marquee." : "Ticket stub kept.");
    }
  };
  const onDelete = async () => {
    const rec = items.find((x) => x.id === editing?.id);
    if (rec && (await remove(rec.id))) {
      setEditing(null);
      toast("Taken off the programme.", { label: "Undo", onAction: () => void save(rec) });
    }
  };
  const finish = (s: Screening) => setEditing({ ...s, status: "watched", finished: todayIso() });

  return (
    <div className={cx(lb.page, c.page)}>
      <SectionHeader title={`${lex.townName} cinema`} place="cinema" meta={plural(items.length, "title")} />

      {/* the marquee */}
      <div className={c.marquee}>
        <div className={c.bulbs} aria-hidden="true" />
        <div className={c.board}>
          <small>{feature.it ? "our feature presentation" : marquee ? "now showing" : "tonight"}</small>
          <strong>{feature.it?.title ?? marquee?.title ?? "whatever we fancy"}</strong>
          {feature.it?.note && <span>{feature.it.note}</span>}
          {!feature.it && marquee && progress(marquee) && <span>{progress(marquee)}</span>}
          <span className={c.boardRow}>
            {feature.it && safeLink(feature.it.url) && (
              <a href={safeLink(feature.it.url)} target="_blank" rel="noreferrer noopener">
                {linkHost(safeLink(feature.it.url))}
              </a>
            )}
            <button type="button" onClick={feature.change}>
              change the letters
            </button>
          </span>
        </div>
        <div className={c.bulbs} aria-hidden="true" />
      </div>

      <div className={cx(lb.toolbar, c.toolbar)}>
        <div className={k.chips} role="group" aria-label="Show">
          {([["all", "everything"], ["film", "films"], ["tv", "series"], ["documentary", "documentaries"], ["fav", "favourites"]] as const).map(([id, label]) => (
            <button key={id} type="button" className={k.chip} aria-pressed={kind === id} onClick={() => setKind(id)}>
              {label}
            </button>
          ))}
        </div>
        <span className={k.spacer} />
        <button type="button" className={k.btn} onClick={() => setPicking(true)} disabled={!next.length}>
          <DiceIcon size={18} /> you choose
        </button>
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank("want"))}>
          <PlusIcon size={18} /> add something
        </button>
      </div>

      <main id="main" className={lb.wrap}>
        <section aria-labelledby="cn-now">
          <h2 id="cn-now" className={c.h2}>
            in the middle of
          </h2>
          {now.length === 0 && <p className={c.none}>Nothing on the go. Suspicious.</p>}
          <ul className={c.tickets}>
            {now.map((s) => (
              <li key={s.id} className={c.ticket}>
                <Poster s={s} size={104} />
                <div className={c.ticketMain}>
                  <button type="button" className={c.titleBtn} onClick={() => setEditing(s)}>
                    {s.title}
                  </button>
                  <p>{[KIND[s.kind], s.where].filter(Boolean).join(" · ")}</p>
                  {s.kind !== "film" && (
                    <div className={c.stepper}>
                      <span>
                        {s.season ? `series ${s.season}, ` : ""}episode <b>{s.episode ?? "?"}</b>
                      </span>
                      <button type="button" className={k.btn} onClick={() => void save({ ...s, episode: (s.episode ?? 0) + 1 })}>
                        watched one
                      </button>
                      <button type="button" className={c.quiet} onClick={() => void save({ ...s, season: (s.season ?? 1) + 1, episode: 1 })}>
                        next series
                      </button>
                    </div>
                  )}
                  <div className={c.links}>
                    {safeLink(s.url) && (
                      <a href={safeLink(s.url)} target="_blank" rel="noreferrer noopener">
                        watch on {linkHost(safeLink(s.url))}
                      </a>
                    )}
                    <button type="button" className={c.quiet} onClick={() => finish(s)}>
                      finished it
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="cn-next">
          <h2 id="cn-next" className={c.h2}>
            coming soon
          </h2>
          {next.length === 0 && <p className={c.none}>The watchlist is empty. Ask a friend, then ignore them.</p>}
          <ul className={c.wall}>
            {next.map((s) => (
              <li key={s.id} style={{ ["--tilt" as string]: `${((hashString(s.id) % 5) - 2) * 0.7}deg` }}>
                <button type="button" className={c.posterBtn} onClick={() => setEditing(s)} aria-label={`${s.title}, ${KIND[s.kind]}. Edit`}>
                  <Poster s={s} />
                  {s.favourite && <StarIcon filled size={26} className={c.posterStar} />}
                </button>
                <button type="button" className={c.quiet} onClick={() => void save({ ...s, status: "watching", season: s.kind === "film" ? null : s.season ?? 1, episode: s.kind === "film" ? null : s.episode ?? 1 })}>
                  start it
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="cn-seen">
          <h2 id="cn-seen" className={c.h2}>
            ticket stubs
          </h2>
          {seen.length === 0 && <p className={c.none}>No stubs yet.</p>}
          <ul className={c.stubs}>
            {seen.map((s) => (
              <li key={s.id}>
                <button type="button" className={c.stub} onClick={() => setEditing(s)}>
                  <span className={c.stubSide}>{s.finished ? formatDay(s.finished, { short: true }) : "some time"}</span>
                  <span className={c.stubMain}>
                    <b>
                      {s.title}
                      {s.favourite && <StarIcon filled size={17} />}
                    </b>
                    <small>{KIND[s.kind]}</small>
                    {s.notes && <em>{s.notes}</em>}
                    <ScorePair a={s.scoreAbby} b={s.scoreKerrie} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {feature.ui}
      <Picker open={picking} from={next} onClose={() => setPicking(false)} onStart={(s) => void save({ ...s, status: "watching", season: s.kind === "film" ? null : s.season ?? 1, episode: s.kind === "film" ? null : s.episode ?? 1 }).then((ok) => ok && (setPicking(false), toast("Lights down.")))} />

      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? "Change the programme" : "Add to the programme"}
        initial={editing ?? blank("want")}
        fields={FIELDS}
        submitLabel={editing?.id ? "Save" : "Add it"}
        deleteLabel="Take it off"
        onSave={(d) => void onSave(d)}
        onDelete={editing?.id ? () => void onDelete() : undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}

/** Flicks through the watchlist like a projector finding its place, then stops. */
function Picker({ open, from, onClose, onStart }: { open: boolean; from: Screening[]; onClose: () => void; onStart: (s: Screening) => void }) {
  const [at, setAt] = useState(0);
  const [rolling, setRolling] = useState(false);
  const timer = useRef(0);
  const count = from.length;
  const last = useRef(-1);

  const roll = () => {
    window.clearTimeout(timer.current);
    if (count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAt(count < 2 ? 0 : (Math.max(0, last.current) + 1 + Math.floor(Math.random() * (count - 1))) % count);
      setRolling(false);
      return;
    }
    // never the same one twice running
    let end = Math.floor(Math.random() * count);
    if (end === last.current) end = (end + 1) % count;
    last.current = end;
    setRolling(true);
    let i = 0;
    const steps = 14;
    const step = () => {
      i++;
      setAt(i >= steps ? end : (end + steps - i) % count);
      if (i >= steps) return setRolling(false);
      timer.current = window.setTimeout(step, 50 + (i / steps) ** 3 * 320);
    };
    step();
  };
  useEffect(() => {
    if (open) roll();
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const s = from[Math.min(at, count - 1)];
  return (
    <Dialog open={open} onClose={onClose} title="Tonight's feature">
      {s && (
        <div className={c.picker}>
          <div className={cx(c.reel, rolling && c.rolling)}>
            <Poster s={s} size={190} />
          </div>
          <p aria-live="polite" className={c.picked}>
            {rolling ? "…" : s.title}
          </p>
          <div className={k.dialogActions}>
            <button type="button" className={k.btn} onClick={roll} disabled={rolling || count < 2}>
              Absolutely not, again
            </button>
            <span className={k.spacer} />
            <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => onStart(s)} disabled={rolling}>
              Lights down
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
