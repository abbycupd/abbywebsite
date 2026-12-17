import type { ReactNode } from "react";
import type { Outfit } from "../../_lib/types";
import s from "./realville.module.css";
import { INK } from "./parts";
import { CELL, DOG_CELL, POSE, boxOf } from "../../_lib/art";

/*
 * Paper-puppet people: what the town shows when it has no private artwork
 * (the public demo). With artwork, `look.sheet` is set and SpritePerson takes over.
 * Feet at (0, 0), about 108 tall. Three views (side, front, back); a parent's
 * `data-face`, `data-moving` and `data-action` choose the view and the
 * movement, so the animation loop never has to re-render them.
 */

export type Look = Pick<Outfit, "skin" | "hair" | "hairColour" | "top" | "topColour" | "legColour" | "shoeColour" | "hat" | "hatColour" | "extra"> & {
  /** Our own drawing of them, already dyed; "" or missing for a puppet. */
  sheet?: string;
};

function Limb({ d, w, fill }: { d: string; w: number; fill: string }) {
  return (
    <>
      <path d={d} stroke={INK} strokeWidth={w + 4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={d} stroke={fill} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}

function Leg({ x, o, side = false }: { x: number; o: Look; side?: boolean }) {
  return (
    <>
      <Limb d={`M${x} -42V-8`} w={8} fill={o.legColour} />
      <path d={side ? `M${x - 5} 0v-7q6-3 9 1q7 1 8 6z` : `M${x - 6} 0v-5q6-6 12 0v5z`} fill={o.shoeColour} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    </>
  );
}

function Body({ o, view }: { o: Look; view: "side" | "front" | "back" }) {
  const half = view === "side" ? 12 : 16;
  const hem = o.top === "coat" ? -28 : -42;
  const d = `M${-half} -78c3-6 ${half * 2 - 3}-6 ${half * 2} 0l3 ${hem + 78}c-8 4-${half * 2 - 2} 4-${half * 2 + 6} 0z`;
  return (
    <>
      <path d={d} fill={o.top === "dungarees" ? "#f6ecd8" : o.topColour} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      {o.top === "stripes" && <path d={`M${-half} -70h${half * 2}M${-half - 1} -62h${half * 2 + 2}M${-half - 1} -54h${half * 2 + 2}`} stroke="#fbf6ec" strokeWidth={3.4} />}
      {o.top === "jumper" && <path d={`M${-half - 1} -44h${half * 2 + 2}`} stroke="rgba(59,43,34,.4)" strokeWidth={3} strokeDasharray="2 2" />}
      {o.top === "coat" && view === "front" && <path d="M0 -78V-30M-5 -62h.1M-5 -50h.1" stroke={INK} strokeWidth={2} strokeLinecap="round" />}
      {o.top === "coat" && view === "back" && <path d="M-10 -52h20M0 -46V-30" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />}
      {o.top === "coat" && view === "side" && <path d="M-6 -50h10" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />}
      {o.top === "dungarees" && (
        <>
          <path d={view === "back" ? `M${-half - 2} -42v-12h${half * 2 + 4}v12c-8 4-${half * 2 - 2} 4-${half * 2 + 4} 0z` : `M${-half - 2} -42v-10l7-2v-14h${half * 2 - 10}v14l7 2v10c-8 4-${half * 2 - 2} 4-${half * 2 + 4} 0z`} fill={o.topColour} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={view === "back" ? "M-11 -78l20 25M11 -78l-20 25" : `M${-half + 6} -68v-10M${half - 6} -68v-10`} stroke={INK} strokeWidth={2.4} />
        </>
      )}
      {o.extra === "apron" && view !== "back" && <path d={`M${-half + 4} -66h${half * 2 - 8}l3 32h-${half * 2 - 2}z`} fill="#fbf6ec" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />}
    </>
  );
}

function Hat({ o, cx = 0 }: { o: Look; cx?: number }) {
  const y = -94;
  if (o.hat === "beanie")
    return (
      <g>
        <path d={`M${cx - 15} ${y - 5}c0-22 30-22 30 0z`} fill={o.hatColour} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={`M${cx - 16} ${y - 4}h32v-6h-32z`} fill={o.hatColour} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <circle cx={cx} cy={y - 24} r={5} fill="#fbf6ec" stroke={INK} strokeWidth={1.8} />
      </g>
    );
  if (o.hat === "bucket")
    return <path d={`M${cx - 20} ${y - 4}l8-14h24l8 14q-20 6-40 0z`} fill={o.hatColour} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />;
  if (o.hat === "baker")
    return (
      <g>
        <path d={`M${cx - 12} ${y - 8}v-9c-12-2-8-18 3-15 3-9 16-9 19 0 11-3 14 13 2 15v9z`} fill={o.hatColour} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={`M${cx - 12} ${y - 9}h24`} stroke={INK} strokeWidth={1.8} />
      </g>
    );
  return null;
}

function Scarf({ view }: { view: "side" | "front" | "back" }) {
  return (
    <g>
      <path d="M-12 -80q12 6 24 0v6q-12 6-24 0z" fill="#c4553f" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d={view === "side" ? "M-10 -76l-12 18 7 3 9-18z" : "M4 -74l3 20h7l-2-21z"} fill="#c4553f" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
    </g>
  );
}

const HAIR = {
  // side view: the back of the head, hanging down behind
  side: {
    long: "M9 -108C-4 -116-17 -107-16 -92c0 14-5 20-4 30 6 3 13 1 15-3 1-10 2-18 5-28 2-5 8-4 14-9 0-3-2-5-5-6z",
    bob: "M9 -108C-4 -116-18 -107-16 -92c0 8-3 12-1 17 6 2 12 0 14-4 1-6 1-9 3-14 2-5 8-4 14-9 0-3-2-5-5-6z",
    bun: "M9 -108C-4 -116-16 -107-14 -92c1 4 3 7 6 8 2-4 4-6 6-10 3-4 8-3 13-8 0-3-1-5-2-6z",
    short: "M11 -108C-2 -116-15 -106-13 -93c1 3 2 6 5 7 1-4 3-7 6-9 4-2 9-3 13-6 0-3-2-5-4-7z",
  },
  front: {
    long: "M-14 -93c-2-24 30-25 28 0-3-2-5-5-6-9-5 4-11 5-16 3-1 3-3 5-6 6zM-14 -96c-4 8-5 18-4 27 4 2 6 0 6-4 0-8 0-14 2-19zM14 -96c4 8 5 18 4 27-4 2-6 0-6-4 0-8 0-14-2-19z",
    bob: "M-14 -93c-2-24 30-25 28 0-3-2-5-5-6-9-5 4-11 5-16 3-1 3-3 5-6 6zM-14 -96c-4 6-5 11-4 18 4 2 6 0 6-3 0-5 0-8 2-11zM14 -96c4 6 5 11 4 18-4 2-6 0-6-3 0-5 0-8-2-11z",
    bun: "M-14 -92c-1-24 29-24 28 0-4-2-6-5-7-9-8 2-13 2-16 1-1 4-3 6-5 8z",
    short: "M-14 -92c-2-24 30-25 28 0-2-2-4-5-5-9-4 3-12 4-17 2-2 3-4 5-6 7z",
  },
  back: {
    long: "M-15 -94c0-22 30-22 30 0 0 12 4 20 3 31-8 5-28 5-36 0-1-11 3-19 3-31z",
    bob: "M-15 -94c0-22 30-22 30 0 0 8 3 12 2 18-8 5-26 5-34 0-1-6 2-10 2-18z",
    bun: "M-15 -94c0-22 30-22 30 0 0 6-4 12-15 12s-15-6-15-12z",
    short: "M-15 -94c0-22 30-22 30 0 0 7-5 11-15 11s-15-4-15-11z",
  },
} as const;

function Bun({ x, y, o }: { x: number; y: number; o: Look }) {
  return o.hair === "bun" ? <circle cx={x} cy={y} r={7} fill={o.hairColour} stroke={INK} strokeWidth={2.2} /> : null;
}

function Arm({ x, o, held, className }: { x: number; o: Look; held?: ReactNode; className: string }) {
  const sleeve = o.top === "dungarees" ? "#f6ecd8" : o.topColour;
  return (
    <g className={className} style={{ transformOrigin: `${x}px -74px` }}>
      <Limb d={`M${x} -74V-52`} w={6.5} fill={sleeve} />
      <circle cx={x} cy={-47} r={4.4} fill={o.skin} stroke={INK} strokeWidth={1.8} />
      {held}
    </g>
  );
}

/** What's in the hand: both are there, and the action shows one. */
function Held({ x }: { x: number }) {
  return (
    <>
      <g className={s.heldCoffee} transform={`translate(${x} -43) rotate(180)`}>
        <path d="M-5 -10h10l-1.5 13h-7z" fill="#fbf6ec" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        <path d="M-6 -10h12v-3h-12z" fill="#8a5a3b" stroke={INK} strokeWidth={1.6} />
      </g>
      <g className={s.heldCookie} transform={`translate(${x} -39)`}>
        <circle r={7.5} fill="#d6a24a" stroke={INK} strokeWidth={1.8} />
        <path d="M-3 -2h.1M3 -1h.1M0 3h.1" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>
    </>
  );
}

/** Where the head is in each pose, next to where a puppet's would be. */
export function hatSpot(n: number): string {
  const at = n === POSE.chair || n === POSE.bench ? [-2, 3] : n >= POSE.walk && n < POSE.back ? [4, -6] : n === POSE.coffee ? [0, -8] : [0, -8];
  return `translate(${at[0]} ${at[1]}) translate(0 -94) scale(1.2) translate(0 94)`;
}

/** One cell of a sheet. The frame loop changes `viewBox` to change pose. */
export function Cell({ sheet, n, cell = CELL }: { sheet: string; n: number; cell?: typeof CELL }) {
  return (
    <svg data-cell="" x={-cell.x * cell.k} y={-cell.y * cell.k} width={cell.w * cell.k} height={cell.h * cell.k} viewBox={boxOf(cell, n)} overflow="hidden">
      <image href={sheet} width={cell.w * cell.cols} height={cell.h * cell.rows} preserveAspectRatio="none" />
    </svg>
  );
}

const VIEW_POSE = { front: POSE.front, side: POSE.walk, back: POSE.back };

function SpritePerson({ look: o, view }: { look: Look; view: "front" | "side" | "back" }) {
  const n = VIEW_POSE[view];
  return (
    <>
      <ellipse cx={0} cy={0} rx={21} ry={4.5} fill="rgba(59,43,34,.2)" data-shade="" />
      <Cell sheet={o.sheet!} n={n} />
      {/* things you can put on top of any drawing */}
      <g data-hat="" transform={hatSpot(n)}>
        {o.extra === "headphones" && (
          <g className={s.viewNotSide}>
            <path d="M-15 -94c-2-24 32-24 30 0" stroke="#33465b" strokeWidth={4} fill="none" />
            <path d="M-18 -98h6v11h-6zM12 -98h6v11h-6z" fill="#33465b" stroke={INK} strokeWidth={1.8} />
          </g>
        )}
        {o.extra === "headphones" && (
          <g className={s.viewSide}>
            <path d="M-2 -113q3-3 6 0M1 -110v10" stroke="#33465b" strokeWidth={4} fill="none" strokeLinecap="round" />
            <circle cx={0} cy={-94} r={5.4} fill="#33465b" stroke={INK} strokeWidth={1.8} />
          </g>
        )}
        {o.extra === "glasses" && <path className={s.viewFront} d="M-8 -92.5a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0-7.4 0M.6 -92.5a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0-7.4 0" stroke={INK} strokeWidth={1.3} fill="rgba(205,219,220,.3)" />}
        <Hat o={o} />
      </g>
      {o.extra === "tote" && <path className={s.tote} d="M13 -52h15l2 19h-19zM15 -52q-2-14 2-24" fill="#e8dcc5" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />}
      <g className={s.heldCookie} transform="translate(1 -70)">
        <circle r={7.6} fill="#d6a24a" stroke={INK} strokeWidth={1.6} />
        <path d="M-3 -2h.1M3 -1h.1M0 3h.1" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>
    </>
  );
}

export function Person({ look: o, view = "front" }: { look: Look; view?: "front" | "side" | "back" }) {
  if (o.sheet) return <SpritePerson look={o} view={view} />;
  const face = (
    <>
      <circle cx={-5} cy={-93} r={1.9} fill={INK} className={s.blink} />
      <circle cx={5} cy={-93} r={1.9} fill={INK} className={s.blink} />
      <path className={s.smile} d="M-4 -87q4 4 8 0" stroke={INK} strokeWidth={1.7} fill="none" strokeLinecap="round" />
      <path d="M-10 -88h.1M10 -88h.1" stroke="#d48a78" strokeWidth={4.5} strokeLinecap="round" opacity={0.6} />
    </>
  );
  return (
    <>
      <ellipse cx={0} cy={1} rx={20} ry={4.5} fill="rgba(59,43,34,.2)" />

      {/* side, facing right */}
      <g className={s.viewSide}>
        <g className={s.swingB} style={{ transformOrigin: "-1px -74px" }}>
          <Limb d="M-1 -74V-52" w={6.5} fill={o.top === "dungarees" ? "#f6ecd8" : o.topColour} />
        </g>
        <g className={s.swingA} style={{ transformOrigin: "0px -42px" }}>
          <Leg x={0} o={o} side />
        </g>
        <g className={s.swingB} style={{ transformOrigin: "1px -42px" }}>
          <Leg x={1} o={o} side />
        </g>
        <g className={s.bobUp}>
          <Body o={o} view="side" />
          {o.extra === "tote" && <path d="M-9 -50h18l2 20h-22zM-6 -50q5-28 10-27" fill="#e8dcc5" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />}
          <Bun x={-13} y={-109} o={o} />
          <path d="M14 -97c5 2 5 6 1 7" fill={o.skin} stroke={INK} strokeWidth={2} />
          <circle cx={2} cy={-94} r={14} fill={o.skin} stroke={INK} strokeWidth={2.4} />
          <circle cx={9} cy={-95} r={1.9} fill={INK} className={s.blink} />
          <path d="M8 -87q3 2 6 0" stroke={INK} strokeWidth={1.7} fill="none" strokeLinecap="round" />
          <path d="M5 -89h.1" stroke="#d48a78" strokeWidth={4.5} strokeLinecap="round" opacity={0.6} />
          <path d={HAIR.side[o.hair]} fill={o.hairColour} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          {o.extra === "glasses" && <path d="M5 -95a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M5 -96l-9-2" stroke={INK} strokeWidth={1.7} fill="rgba(205,219,220,.5)" />}
          <Hat o={o} cx={1} />
          {o.extra === "headphones" && <path d="M-1 -113q3-3 6 0M2 -110v10" stroke="#33465b" strokeWidth={4.5} fill="none" strokeLinecap="round" />}
          {o.extra === "headphones" && <circle cx={1} cy={-94} r={6} fill="#33465b" stroke={INK} strokeWidth={2} />}
          {o.extra === "scarf" && <Scarf view="side" />}
        </g>
        <Arm x={0} o={o} className={`${s.swingA} ${s.armHold}`} held={<Held x={0} />} />
      </g>

      {/* from the front (and sitting down) */}
      <g className={s.viewFront}>
        <g className={s.legsUp}>
          <g className={s.stepA}>
            <Leg x={-7} o={o} />
          </g>
          <g className={s.stepB}>
            <Leg x={7} o={o} />
          </g>
        </g>
        <g className={s.legsSat}>
          <Limb d="M-7 -2V14M7 -2V14" w={8} fill={o.legColour} />
          <path d="M-13 22v-5q6-6 12 0v5zM1 22v-5q6-6 12 0v5z" fill={o.shoeColour} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </g>
        <g className={s.upper}>
          {o.hair === "long" || o.hair === "bob" ? <path d={HAIR.back[o.hair]} fill={o.hairColour} stroke={INK} strokeWidth={2.2} /> : null}
          <Arm x={-18} o={o} className={s.swingB} />
          <Body o={o} view="front" />
          {o.extra === "tote" && <path d="M10 -50h16l2 20h-20zM12 -50l-14-28" fill="#e8dcc5" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />}
          <Bun x={0} y={-113} o={o} />
          <circle cx={0} cy={-94} r={14} fill={o.skin} stroke={INK} strokeWidth={2.4} />
          {face}
          <path d={HAIR.front[o.hair]} fill={o.hairColour} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          {o.extra === "glasses" && <path d="M-9.5 -93a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M.5 -93a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0" stroke={INK} strokeWidth={1.7} fill="rgba(205,219,220,.45)" />}
          <Hat o={o} />
          {o.extra === "headphones" && <path d="M-15 -94c-2-24 32-24 30 0" stroke="#33465b" strokeWidth={4.5} fill="none" />}
          {o.extra === "headphones" && <path d="M-18 -98h6v11h-6zM12 -98h6v11h-6z" fill="#33465b" stroke={INK} strokeWidth={2} />}
          {o.extra === "scarf" && <Scarf view="front" />}
          <Arm x={18} o={o} className={`${s.swingA} ${s.armHoldFront}`} held={<Held x={18} />} />
        </g>
      </g>

      {/* feet stuck out in front, for sitting on the ground */}
      <g className={s.legsFloor}>
        <Limb d="M-7 -14l-5 8M7 -14l5 8" w={9} fill={o.legColour} />
        <ellipse cx={-13} cy={-4} rx={6.5} ry={8} fill={o.shoeColour} stroke={INK} strokeWidth={2} />
        <ellipse cx={13} cy={-4} rx={6.5} ry={8} fill={o.shoeColour} stroke={INK} strokeWidth={2} />
      </g>

      {/* from behind */}
      <g className={s.viewBack}>
        <g className={s.stepA}>
          <Leg x={-7} o={o} />
        </g>
        <g className={s.stepB}>
          <Leg x={7} o={o} />
        </g>
        <Arm x={-18} o={o} className={s.swingA} />
        <Arm x={18} o={o} className={s.swingB} />
        <Body o={o} view="back" />
        {o.extra === "tote" && <path d="M-26 -50h16l2 20h-20zM-12 -50l14-28" fill="#e8dcc5" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />}
        <circle cx={0} cy={-94} r={14} fill={o.skin} stroke={INK} strokeWidth={2.4} />
        <path d={HAIR.back[o.hair]} fill={o.hairColour} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <Bun x={0} y={-106} o={o} />
        <Hat o={o} />
        {o.extra === "headphones" && <path d="M-15 -94c-2-24 32-24 30 0M-15 -97v8M15 -97v8" stroke="#33465b" strokeWidth={5} fill="none" strokeLinecap="round" />}
        {o.extra === "scarf" && <path d="M-12 -80q12 6 24 0v6q-12 6-24 0z" fill="#c4553f" stroke={INK} strokeWidth={2} strokeLinejoin="round" />}
      </g>
    </>
  );
}

/** A still of somebody, for menus. */
export function Portrait({ look, view = "front", size = 44, whole = false }: { look: Look; view?: "front" | "side" | "back"; size?: number; whole?: boolean }) {
  return (
    <svg viewBox={whole ? "-40 -132 80 140" : look.sheet ? "-21 -126 42 42" : "-21 -118 42 42"} width={whole ? (size * 80) / 140 : size} height={size} aria-hidden="true" className={s.person} data-face={view} data-action="none">
      <Person look={look} view={view} />
    </svg>
  );
}

/** The dog on his own, for rooms and menus. */
export function DogStill({ sheet, n, size = 80 }: { sheet: string; n: number; size?: number }) {
  return (
    <svg viewBox="-56 -92 112 96" width={size} height={(size * 96) / 112} aria-hidden="true">
      <Cell sheet={sheet} n={n} cell={DOG_CELL} />
    </svg>
  );
}
