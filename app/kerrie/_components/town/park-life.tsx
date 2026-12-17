"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import s from "./realville.module.css";
import { BASE, Clickable, HAND, INK } from "./parts";

const DUCKS = ["quack.", "quack?", "got any bread?", "oats, then. or peas.", "we've had a meeting about you.", "quack (disappointed)"];
const BAND = ["a one, a two…", "this one's for the ducks", "any requests? no.", "encore!"];
const TREE = ["shh. I'm counting.", "…forty-one, forty-two…", "you've made me lose count.", "these are mine."];

/** Things in the park that answer back if you poke them. Nothing here is saved. */
export function ParkLife({ x }: { x: number }) {
  return (
    <>
      <Poke label="Some ducks" lines={DUCKS} x={x + 470} y={BASE - 78}>
        <ellipse cx={x + 470} cy={BASE - 34} rx={110} ry={26} fill="transparent" />
      </Poke>
      <Poke
        label="The bandstand"
        lines={BAND}
        x={x + 800}
        y={BASE - 196}
        extra={[-46, -8, 34].map((dx, i) => (
          <path key={dx} className={s.tune} style={{ animationDelay: `${i * 0.3}s` }} d={`M${x + 800 + dx} ${BASE - 66}v-26l14-5v25M${x + 795 + dx} ${BASE - 66}a5 4 0 1 0 5-3M${x + 809 + dx} ${BASE - 72}a5 4 0 1 0 5-3`} stroke={INK} strokeWidth={3.2} fill={INK} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      >
        <rect x={x + 710} y={BASE - 170} width={180} height={140} fill="transparent" />
      </Poke>
      <Poke
        label="A tree with a hole in it"
        lines={TREE}
        x={x + 660}
        y={BASE - 84}
        extra={
          <g className={s.squirrel} stroke={INK} strokeWidth={2} strokeLinejoin="round">
            <path d={`M${x + 666} ${BASE - 34}c16 2 18-22 8-30 14 2 20 32-4 36z`} fill="#b5643c" />
            <path d={`M${x + 650} ${BASE - 32}c-3-20 18-22 18 0z`} fill="#c97b4a" />
            <path d={`M${x + 652} ${BASE - 58}l-1-9 7 5 8-5-1 9z`} fill="#c97b4a" />
            <circle cx={x + 658} cy={BASE - 52} r={9} fill="#c97b4a" />
            <path d={`M${x + 655} ${BASE - 54}h.1M${x + 662} ${BASE - 54}h.1`} strokeWidth={3.4} strokeLinecap="round" />
            <circle cx={x + 658} cy={BASE - 39} r={4} fill="#7d5034" />
          </g>
        }
      >
        <ellipse cx={x + 660} cy={BASE - 40} rx={30} ry={34} fill="transparent" />
      </Poke>
    </>
  );
}

function Poke({ label, lines, x, y, extra, children }: { label: string; lines: string[]; x: number; y: number; extra?: ReactNode; children: ReactNode }) {
  const [said, setSaid] = useState(-1);
  const at = useRef(-1);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const poke = () => {
    at.current = (at.current + 1) % lines.length;
    setSaid(at.current);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid(-1), 3600);
  };
  const w = said < 0 ? 0 : lines[said].length * 11 + 34;
  return (
    <g>
      {said >= 0 && extra}
      <Clickable label={label} onActivate={poke}>
        {children}
      </Clickable>
      <g className={s.critterSays} aria-live="polite">
        {said >= 0 && (
          <>
            <path d={`M${x - w / 2} ${y - 46}h${w}v36h-${w / 2 - 8}l-10 13-4-13h-${w / 2 - 6}z`} fill="#fbf6ec" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
            <text x={x} y={y - 20} textAnchor="middle" style={HAND} fontSize={24} fontWeight={700} fill={INK}>
              {lines[said]}
            </text>
          </>
        )}
      </g>
    </g>
  );
}
