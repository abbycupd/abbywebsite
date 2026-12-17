"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import s from "./realville.module.css";
import { HAND, INK, ROAD_BOTTOM } from "./parts";
import { bumpCounter } from "../../_lib/lexicon";
import { DOG_CELL, DOG_POSE } from "../../_lib/art";
import { Cell } from "./people";

/* ───────────────────────── the dog ───────────────────────── */

/** A placeholder dog, standing and sitting; `data-pose` on a parent picks one. */
export function DogArt({ sheet }: { sheet?: string }) {
  if (sheet)
    return (
      <>
        <ellipse cx={0} cy={1} rx={38} ry={5} fill="rgba(59,43,34,.18)" />
        <Cell sheet={sheet} n={DOG_POSE.stand} cell={DOG_CELL} />
      </>
    );
  return (
    <>
      <ellipse cx={0} cy={2} rx={40} ry={5} fill="rgba(59,43,34,.18)" />
      <g className={s.dogStand}>
        <path className={s.tail} d="M-34 -42c-10-6-14-18-8-28" stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
        <path className={s.tail} d="M-34 -42c-10-6-14-18-8-28" stroke="#b98a5e" strokeWidth={5.5} strokeLinecap="round" fill="none" />
        <g className={s.legA}>
          <path d="M-26 -30v28h8" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M-26 -30v28h8" stroke="#9c6f47" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M18 -30v28h8" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M18 -30v28h8" stroke="#9c6f47" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
        <path d="M-36 -40c0-14 14-18 36-18s36 4 38 16c2 12-8 18-36 18s-38-2-38-16z" fill="#b98a5e" stroke={INK} strokeWidth={2.6} />
        <path d="M-20 -54c6 3 14 3 20 0M-6 -50c4 2 10 2 14 0" stroke="rgba(59,43,34,.4)" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <g className={s.legB}>
          <path d="M-16 -28v26h8" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M-16 -28v26h8" stroke="#b98a5e" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M28 -28v26h8" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M28 -28v26h8" stroke="#f3e6d2" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
        <ellipse cx={24} cy={-36} rx={11} ry={10} fill="#f3e6d2" stroke={INK} strokeWidth={2} />
        <DogHead x={36} y={-56} />
      </g>
      <g className={s.dogSit}>
        <path className={s.tail} d="M-26 -6c-14 2-22-4-22-12" stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
        <path className={s.tail} d="M-26 -6c-14 2-22-4-22-12" stroke="#b98a5e" strokeWidth={5.5} strokeLinecap="round" fill="none" />
        <path d="M-30 -2c-6-20 2-44 26-52 18-4 30 8 28 26-2 16-6 26-14 28z" fill="#b98a5e" stroke={INK} strokeWidth={2.6} />
        <path d="M-30 -2c0-12 8-20 22-20 10 0 14 10 10 22z" fill="#9c6f47" stroke={INK} strokeWidth={2.4} />
        <path d="M8 -30v28h8M18 -30v28h8" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M8 -30v28h8M18 -30v28h8" stroke="#f3e6d2" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <ellipse cx={14} cy={-40} rx={11} ry={12} fill="#f3e6d2" stroke={INK} strokeWidth={2} />
        <DogHead x={22} y={-66} />
      </g>
    </>
  );
}

function DogHead({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className={s.dogHead}>
      <path d="M-4 -12c10-6 22-2 24 10 1 6-1 10-4 12" fill="#b98a5e" stroke={INK} strokeWidth={2.4} />
      <circle cx={2} cy={2} r={14} fill="#b98a5e" stroke={INK} strokeWidth={2.6} />
      <path d="M8 4c6-4 14-4 16 2 2 6-4 10-12 10-4 0-6-2-6-4" fill="#f3e6d2" stroke={INK} strokeWidth={2.2} />
      <ellipse cx={22} cy={4} rx={3.6} ry={3} fill={INK} />
      <path d="M12 12q4 3 8 0" stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <circle cx={6} cy={-3} r={2.3} fill={INK} className={s.blink} />
      <path className={s.ear} d="M-6 -10c-8 2-12 12-8 24 4 2 8-2 9-8" fill="#7d5636" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M-8 10c4 6 12 8 18 6" stroke="#c4553f" strokeWidth={4} fill="none" strokeLinecap="round" />
      <circle cx={2} cy={17} r={2.6} fill="#d8a748" stroke={INK} strokeWidth={1} />
    </g>
  );
}

/* ───────────────────────── the thing in the drain ───────────────────────── */

/**
 * A manhole cover in the road. Knock three times (or type the secret word
 * anywhere in town) and something peeks out. Its name and catchphrase are
 * private lexicon entries.
 */
export function Drain({ x, word, name, revealRef }: { x: number; word: string; name: string; revealRef: RefObject<(() => void) | null> }) {
  const [up, setUp] = useState(false);
  const knocks = useRef<number[]>([]);
  const timer = useRef(0);
  const y = ROAD_BOTTOM - 26;

  const reveal = useCallback(() => {
    setUp(true);
    bumpCounter("sightings");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setUp(false), 4200);
  }, []);

  useEffect(() => {
    (revealRef as { current: (() => void) | null }).current = reveal;
    return () => window.clearTimeout(timer.current);
  }, [reveal, revealRef]);

  const knock = () => {
    const now = Date.now();
    knocks.current = [...knocks.current.filter((t) => now - t < 1600), now];
    if (knocks.current.length >= 3) {
      knocks.current = [];
      reveal();
    }
  };

  return (
    <g className={s.drain} data-up={up}>
      <defs>
        <clipPath id="rv-drain-clip">
          <rect x={x - 60} y={y - 140} width={120} height={140} />
        </clipPath>
      </defs>
      <g clipPath="url(#rv-drain-clip)">
        <g className={s.critter}>
          <path d={`M${x - 26} ${y + 4}c-4-40 8-62 26-62s30 22 26 62z`} fill="#7fa3a0" stroke={INK} strokeWidth={2.6} />
          <path d={`M${x - 20} ${y - 46}l-8-16 14 8M${x + 20} ${y - 46}l8-16-14 8`} fill="#7fa3a0" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <circle cx={x - 9} cy={y - 30} r={8} fill="#fbf6ec" stroke={INK} strokeWidth={2} />
          <circle cx={x + 10} cy={y - 30} r={8} fill="#fbf6ec" stroke={INK} strokeWidth={2} />
          <circle cx={x - 7} cy={y - 28} r={3.4} fill={INK} />
          <circle cx={x + 12} cy={y - 28} r={3.4} fill={INK} />
          <path d={`M${x - 4} ${y - 14}q4 3 8 0`} stroke={INK} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          <path d={`M${x - 28} ${y - 6}l-12-6M${x + 28} ${y - 6}l12-6`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        </g>
      </g>
      <g className={s.critterSays} aria-live="polite">
        {up && (
          <>
            <path d={`M${x + 30} ${y - 104}h${word.length * 13 + 40}v40h-${word.length * 13 + 16}l-18 14 4-14h-10z`} fill="#fbf6ec" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
            <text x={x + 50 + (word.length * 13) / 2} y={y - 76} textAnchor="middle" style={HAND} fontSize={26} fontWeight={700} fill={INK}>
              {word}!
            </text>
          </>
        )}
      </g>
      <g
        role="button"
        tabIndex={0}
        aria-label="A manhole cover. Something might live down there."
        className={s.hit}
        onClick={knock}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            knock();
          }
        }}
      >
        <title>{up ? name : "a manhole cover"}</title>
        <ellipse cx={x} cy={y} rx={34} ry={10} fill="#4b4a4f" stroke={INK} strokeWidth={2.4} />
        <path d={`M${x - 24} ${y - 4}h48M${x - 28} ${y}h56M${x - 24} ${y + 4}h48M${x - 12} ${y - 8}v16M${x + 12} ${y - 8}v16`} stroke="#77757c" strokeWidth={1.4} />
      </g>
    </g>
  );
}
