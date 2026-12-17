"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import s from "./realville.module.css";
import { HAND, INK } from "./parts";
import { DogArt } from "./critters";
import { Person, hatSpot, type Look } from "./people";
import { CELL, DOG_CELL, DOG_POSE, POSE, boxOf } from "../../_lib/art";
import { BusArt } from "./buses";
import { bumpCounter, type Lexicon } from "../../_lib/lexicon";
import { busBase, type TownEngine, type TripPhase } from "../../_lib/town/engine";
import { depth } from "../../_lib/town/path";
import type { Person as Who } from "../../_lib/types";

/*
 * Everything in the street that moves. The engine decides where things are;
 * this copies it onto the drawing every frame, keeps the draw order right
 * (nearer things in front) and moves the camera. React only re-renders when
 * something you'd read changes: a bus blind, a speech bubble, a door.
 */

export interface Metrics {
  scale: number; // screen pixels per scene unit
  width: number; // visible pixels
}

export interface TownUi {
  door: string | null;
  stop: string | null;
  trip: { phase: TripPhase; bus: "town" | "coach"; to: string } | null;
}

type BusId = "town" | "coach";
type Speaker = Who | "dog";
const PEOPLE_H = 0.92;
const DOG_H = 0.64;

export function Stage({
  engine,
  scroller,
  metrics,
  follow,
  looks,
  dogSheet,
  lex,
  onUi,
}: {
  engine: TownEngine;
  scroller: RefObject<HTMLDivElement>;
  metrics: RefObject<Metrics>;
  /** Whether the camera keeps up with the lead. Scrolling by hand lets go. */
  follow: { current: boolean };
  looks: Record<Who, Look>;
  dogSheet: string;
  lex: Lexicon;
  onUi: (ui: TownUi) => void;
}) {
  const root = useRef<SVGGElement>(null);
  const nodes = useRef<Record<string, SVGGElement | null>>({});
  const bubbleNode = useRef<SVGGElement>(null);
  const ballNode = useRef<SVGGElement>(null);
  const [blinds, setBlinds] = useState<Record<BusId, { dir: 1 | -1; blind: string }>>({ town: { dir: -1, blind: "" }, coach: { dir: 1, blind: "" } });
  const [bubble, setBubble] = useState<{ who: Speaker; text: string; key: number; quiet: boolean } | null>(null);
  const looksRef = useRef(looks);
  looksRef.current = looks;
  const dogRef = useRef(dogSheet);
  dogRef.current = dogSheet;
  const bubbleRef = useRef(bubble);
  bubbleRef.current = bubble;
  const onUiRef = useRef(onUi);
  onUiRef.current = onUi;
  const lines = useRef<string[]>([]);
  lines.current = lex.chatLines.split("|").map((x) => x.trim()).filter(Boolean);

  const say = useCallback((who: Speaker, text: string, quiet = false) => setBubble({ who, text, key: Date.now(), quiet }), []);

  useEffect(() => {
    if (!bubble) return;
    const t = window.setTimeout(() => setBubble(null), 2800);
    return () => window.clearTimeout(t);
  }, [bubble]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let cam: number | null = null;
    let order = "";
    let shown = "";
    let blindKey = "";
    let nextChat = last + 14000;
    const stillSince: Record<string, number> = {};
    const walked: Record<string, { x: number; y: number; d: number }> = {};
    /** How far they've walked, so feet keep time with the ground. */
    const paces = (id: string, x: number, y: number) => {
      const w = (walked[id] ??= { x, y, d: 0 });
      const step = Math.hypot(x - w.x, y - w.y);
      if (step < 60) w.d += step;
      w.x = x;
      w.y = y;
      return w.d;
    };
    const pose = (n: SVGGElement, frame: number, cell: typeof CELL) => {
      const at = n.querySelector("[data-cell]");
      const box = boxOf(cell, frame);
      if (at && at.getAttribute("viewBox") !== box) {
        at.setAttribute("viewBox", box);
        if (cell === CELL) n.querySelector("[data-hat]")?.setAttribute("transform", hatSpot(frame));
      }
    };
    engine.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const set = (n: SVGGElement | null | undefined, k: string, v: string) => {
      if (n && n.dataset[k] !== v) n.dataset[k] = v;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = scroller.current;
      const m = metrics.current;
      if (!el || !m) return;
      engine.view = { left: el.scrollLeft / m.scale, right: (el.scrollLeft + m.width) / m.scale };
      engine.tick(dt, now);

      /* people */
      const depths: [string, number][] = [];
      for (const w of [engine.people.abby, engine.people.kerrie]) {
        const n = nodes.current[w.id];
        if (!n) continue;
        const hidden = w.driver === "away" || !!w.aboard;
        set(n, "gone", String(hidden));
        depths.push([w.id, w.y]);
        if (hidden) continue;
        if (w.moving || w.action !== "none") stillSince[w.id] = now;
        const resting = now - (stillSince[w.id] ?? 0) > 1400;
        const sideways = w.facing === "left" || w.facing === "right";
        const face = w.action !== "none" || resting ? "front" : sideways ? "side" : w.facing === "up" ? "back" : "front";
        const k = depth(w.y) * PEOPLE_H;
        const drawn = !!looksRef.current[w.id].sheet;
        if (drawn) {
          const d = paces(w.id, w.x, w.y);
          const beat = Math.floor(d / 15) % 4;
          const t = (now + (w.id === "kerrie" ? 1700 : 0)) % 4300;
          pose(
            n,
            w.action === "sit" ? (w.lift ? POSE.bench : POSE.chair)
            : w.action === "coffee" || w.action === "cookie" ? POSE.coffee
            : !w.moving || engine.calm ? (face === "back" ? POSE.back : face === "side" ? POSE.walk + 3 : t < 130 ? POSE.blink : POSE.front)
            : face === "side" ? POSE.walk + (Math.floor(d / 6.5) % 6)
            : face === "back" ? [POSE.back1, POSE.back, POSE.back2, POSE.back][beat]
            : [POSE.front1, POSE.front, POSE.front2, POSE.front][beat],
            CELL,
          );
        }
        // drawn sitting, knees and all: the seat is higher up the picture than the puppet's
        const up = drawn && w.lift ? w.lift - 34 : w.lift;
        n.setAttribute("transform", `translate(${w.x.toFixed(1)} ${(w.y - up).toFixed(1)}) scale(${(face === "side" && w.facing === "left" ? -k : k).toFixed(3)} ${k.toFixed(3)})`);
        set(n, "face", face);
        set(n, "moving", String(w.moving));
        set(n, "action", w.action);
        set(n, "seat", w.lift ? "bench" : "floor");
      }

      /* dog */
      const d = engine.dog;
      const dn = nodes.current.dog;
      const dk = depth(d.y) * DOG_H;
      dn?.setAttribute("transform", `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) scale(${(d.facing === "left" ? -dk : dk).toFixed(3)} ${dk.toFixed(3)})`);
      if (dn && dogRef.current) {
        const still = d.pose !== "walk";
        const t = now % 5200;
        pose(
          dn,
          d.pose === "sit" ? (t < 150 ? DOG_POSE.sitBlink : DOG_POSE.sit)
          : d.pose === "lie" ? DOG_POSE.lie
          : d.pose === "sleep" ? DOG_POSE.sleep
          : d.pose === "play" ? DOG_POSE.play
          : still || engine.calm ? (Math.floor(now / 190) % 2 && !engine.calm ? DOG_POSE.wag : DOG_POSE.stand)
          : DOG_POSE.walk + (Math.floor(paces("dog", d.x, d.y) / 9) % 6),
          DOG_CELL,
        );
        if (still) paces("dog", d.x, d.y);
      }
      const ball = engine.ball;
      if (ballNode.current) {
        set(ballNode.current, "gone", String(ball.phase === "none"));
        if (ball.phase !== "none") {
          const bk = depth(ball.y);
          ballNode.current.setAttribute("transform", `translate(${ball.x.toFixed(1)} ${(ball.y - ball.h * bk).toFixed(1)}) scale(${bk.toFixed(3)}) rotate(${Math.round(ball.x * 4) % 360})`);
        }
      }
      set(dn, "pose", d.pose === "lie" || d.pose === "sleep" || d.pose === "play" ? (dogRef.current ? d.pose : "sit") : d.pose);
      set(dn, "gone", String(!!d.aboard));
      depths.push(["dog", d.y]);

      /* buses */
      for (const b of engine.buses) {
        const n = nodes.current[b.id];
        n?.setAttribute("transform", `translate(${b.x.toFixed(1)} ${busBase(b.dir)})`);
        set(n, "moving", String(b.speed > 1));
        set(n, "doors", b.doors ? "open" : "shut");
        set(n, "riders", String(engine.leader.aboard === b.id));
        depths.push([b.id, busBase(b.dir)]);
      }
      const bk = engine.buses.map((b) => `${b.dir}${b.next}`).join("|");
      if (bk !== blindKey) {
        blindKey = bk;
        setBlinds(Object.fromEntries(engine.buses.map((b) => [b.id, { dir: b.dir, blind: b.next }])) as Record<BusId, { dir: 1 | -1; blind: string }>);
      }

      /* nearer things in front */
      const sorted = depths.sort((a, b) => a[1] - b[1]).map(([id]) => id);
      if (sorted.join() !== order && root.current) {
        order = sorted.join();
        const focused = document.activeElement as SVGElement | null;
        for (const id of sorted) {
          const n = nodes.current[id];
          if (n) root.current.appendChild(n);
        }
        if (focused && root.current.contains(focused) && document.activeElement !== focused) focused.focus({ preventScroll: true });
      }

      /* bubble follows whoever's talking */
      const b = bubbleRef.current;
      if (b && bubbleNode.current) {
        const p = b.who === "dog" ? { x: d.x, y: d.y - 62 } : { x: engine.people[b.who].x, y: engine.people[b.who].y - engine.people[b.who].lift - 112 };
        bubbleNode.current.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      }
      if (now > nextChat) {
        nextChat = now + 24000 + Math.random() * 30000;
        const about = [engine.leader, engine.follower].filter((w) => w.driver !== "away" && !w.aboard && !w.moving && w.x > engine.view.left && w.x < engine.view.right);
        const who = about[Math.floor(Math.random() * about.length)];
        const line = lines.current[Math.floor(Math.random() * lines.current.length)];
        if (who && line && !bubbleRef.current) say(who.id, line, true);
      }

      /* camera */
      const busy = engine.leader.moving || !!engine.trip;
      if (follow.current && (busy || cam !== null)) {
        const want = Math.max(0, Math.min(el.scrollWidth - m.width, engine.leader.x * m.scale - m.width / 2));
        if (cam === null) cam = el.scrollLeft;
        cam += (want - cam) * (1 - Math.exp(-dt * (engine.riding ? 7 : 4.2)));
        if (engine.calm || (!busy && Math.abs(want - cam) < 0.5)) {
          el.scrollLeft = want;
          cam = null;
        } else el.scrollLeft = cam;
      } else cam = null;

      /* things worth telling the page about */
      const ui: TownUi = {
        door: engine.leader.moving || engine.trip ? null : engine.nearDoor(),
        stop: engine.trip ? null : engine.nearStop()?.id ?? null,
        trip: engine.trip ? { phase: engine.trip.phase, bus: engine.trip.bus, to: engine.trip.to.name } : null,
      };
      const uk = JSON.stringify(ui);
      if (uk !== shown) {
        shown = uk;
        onUiRef.current(ui);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [engine, scroller, metrics, follow, say]);

  const pat = () => {
    engine.pat();
    bumpCounter("pats");
    const all = lex.dogLines.split("|").map((x) => x.trim()).filter(Boolean);
    say("dog", all[Math.floor(Math.random() * all.length)] ?? "boof.");
  };
  const keep = (id: string) => (n: SVGGElement | null) => {
    nodes.current[id] = n;
  };
  const party = engine.together ? [looks[engine.lead], looks[engine.lead === "abby" ? "kerrie" : "abby"]] : [looks[engine.lead]];

  return (
    <>
      <g ref={root}>
        {(["town", "coach"] as const).map((id) => (
          <g key={id} ref={keep(id)} className={s.bus} data-bus={id} aria-hidden="true">
            <BusArt
              kind={id}
              dir={blinds[id].dir}
              blind={blinds[id].blind}
              livery={id === "town" ? { number: lex.busNumber, name: lex.busName } : { number: lex.coachNumber, name: lex.coachName }}
              riders={party}
            />
          </g>
        ))}
        {(["abby", "kerrie"] as const).map((id) => (
          <g key={id} ref={keep(id)} className={s.person} data-who={id} data-face="front" data-action="none" data-gone="true" aria-hidden="true">
            <Person look={looks[id]} />
          </g>
        ))}
        <g
          ref={keep("dog")}
          className={s.dog}
          data-pose="stand"
          role="button"
          tabIndex={0}
          aria-label={`${lex.dogName}. Give him a pat.`}
          onClick={(e) => {
            e.stopPropagation();
            pat();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              pat();
            }
          }}
        >
          <rect x={-56} y={-86} width={122} height={96} fill="transparent" />
          <DogArt sheet={dogSheet} />
        </g>
      </g>
      <g ref={ballNode} className={s.ball} data-gone="true" aria-hidden="true">
        <circle r={7} fill="#cbd158" stroke={INK} strokeWidth={2} />
        <path d="M-5.5 -4q5 4 0 8.5M5.5 -4.5q-5 4 0 8.5" stroke="#fbf6ec" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      </g>
      <g aria-live="polite">
        {bubble && (
          <g key={bubble.key} ref={bubbleNode} aria-hidden={bubble.quiet || undefined} className={s.bubbleAt}>
            <g className={s.bubble}>
              <path
                d={`M-${bubble.text.length * 4.9 + 16} -44h${bubble.text.length * 9.8 + 32}v36h-${bubble.text.length * 4.9 + 8}l-8 10-2-10h-${bubble.text.length * 4.9 + 14}z`}
                fill="#fbf6ec"
                stroke={INK}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              <text x={0} y={-19} textAnchor="middle" style={HAND} fontSize={22} fill={INK}>
                {bubble.text}
              </text>
            </g>
          </g>
        )}
      </g>
    </>
  );
}
