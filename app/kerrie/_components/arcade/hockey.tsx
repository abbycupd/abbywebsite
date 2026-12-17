"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import k from "../../kerrie.module.css";
import g from "./games.module.css";
import { Board, useScore } from "../rooms/use-score";
import { faceOff, machine, RINK, slide, type HockeySkill } from "../../_lib/games/hockey";
import { PEOPLE } from "../../_lib/types";
import { useData } from "../../_lib/store";
import { line } from "../rooms/room";

const { w: W, h: H } = RINK;
type Want = [{ x: number; y: number }, { x: number; y: number }];

export function Hockey() {
  const { me } = useData();
  const { rows, report } = useScore("hockey");
  const [skill, setSkill] = useState<HockeySkill>("fair");
  const [two, setTwo] = useState(false);
  const [mode, setMode] = useState<"ready" | "on" | "paused" | "over">("ready");
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const game = useRef(faceOff(0));
  const want = useRef<Want>([{ x: W / 2, y: H - 90 }, { x: W / 2, y: 90 }]);
  const held = useRef(new Set<string>());
  const svg = useRef<SVGSVGElement>(null);
  const puck = useRef<SVGGElement>(null);
  const hands = [useRef<SVGGElement>(null), useRef<SVGGElement>(null)];
  const [a, b] = hands;

  const draw = useCallback(() => {
    const now = game.current;
    puck.current?.setAttribute("transform", `translate(${now.puck.x.toFixed(1)} ${now.puck.y.toFixed(1)})`);
    [a, b].forEach((r, i) => r.current?.setAttribute("transform", `translate(${now.mallets[i].x.toFixed(1)} ${now.mallets[i].y.toFixed(1)})`));
  }, [a, b]);
  useEffect(draw, [draw]);

  useEffect(() => {
    if (mode !== "on") return;
    let raf = 0;
    let last = performance.now();
    let spare = 0;
    const DT = 1 / 120;
    const loop = (t: number) => {
      spare += Math.min(0.05, (t - last) / 1000);
      last = t;
      while (spare >= DT) {
        spare -= DT;
        const keys = held.current;
        const push = (i: 0 | 1, l: string, r: string, u: string, d: string) => {
          const s = 460 * DT;
          const p = want.current[i];
          if (keys.has(l)) p.x -= s;
          if (keys.has(r)) p.x += s;
          if (keys.has(u)) p.y -= s;
          if (keys.has(d)) p.y += s;
          p.x = Math.min(W - RINK.mallet, Math.max(RINK.mallet, p.x));
          p.y = i === 0 ? Math.min(H - RINK.mallet, Math.max(H / 2 + RINK.mallet, p.y)) : Math.min(H / 2 - RINK.mallet, Math.max(RINK.mallet, p.y));
        };
        push(0, "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown");
        if (two) push(1, "a", "d", "w", "s");
        const goal = slide(game.current, [want.current[0], two ? want.current[1] : machine(game.current, skill, DT)], DT);
        if (goal !== null) {
          const s = game.current.score;
          setScore([...s]);
          if (s[goal] >= RINK.to) {
            setMode("over");
            if (!two) void report(goal === 0 ? s[0] - s[1] + { gentle: 0, fair: 5, fierce: 10 }[skill] : 0, { won: goal === 0 });
            draw();
            return;
          }
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const stop = () => document.hidden && setMode("paused");
    document.addEventListener("visibilitychange", stop);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [mode, two, skill, report, draw]);

  const start = () => {
    game.current = faceOff(0);
    want.current = [{ x: W / 2, y: H - 90 }, { x: W / 2, y: 90 }];
    setScore([0, 0]);
    setMode("on");
    draw();
  };
  const reset = () => {
    game.current = faceOff(0);
    setScore([0, 0]);
    setMode("ready");
    draw();
  };
  // Each finger moves whichever mallet's half it's in, a little ahead so you can see it.
  const point = (e: PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const y = ((e.clientY - box.top) / box.height) * H - (e.pointerType === "touch" ? 26 : 0);
    want.current[two && y < H / 2 ? 1 : 0] = { x, y };
  };
  const down = (e: PointerEvent) => {
    if (mode === "on") point(e);
  };

  const names = two ? ["bottom", "top"] : [PEOPLE[me].name, "the machine"];
  return (
    <div className={g.play}>
      <div className={g.machine}>
        <div className={g.options}>
          <div className={k.segmented}>
            {(["gentle", "fair", "fierce"] as const).map((s) => (
              <label key={s}>
                <input type="radio" name="skill" checked={!two && skill === s} onChange={() => (setSkill(s), setTwo(false), reset())} />
                <span>{s}</span>
              </label>
            ))}
            <label>
              <input type="radio" name="skill" checked={two} onChange={() => (setTwo(true), reset())} />
              <span>two of us, one screen</span>
            </label>
          </div>
        </div>
        <div
          className={g.rink}
          tabIndex={0}
          role="application"
          aria-label="Air hockey. Move your mallet with the mouse, a finger, or the arrow keys."
          onKeyDown={(e) => {
            const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            if (/^Arrow|^[wasd]$/.test(key)) {
              e.preventDefault();
              held.current.add(key);
            }
            if (key === "p" && mode === "on") setMode("paused");
          }}
          onKeyUp={(e) => held.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)}
          onBlur={() => held.current.clear()}
          onPointerDown={down}
          onPointerMove={down}
        >
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <rect width={W} height={H} fill="#eef0e4" />
            {Array.from({ length: 9 }, (_, x) => Array.from({ length: 15 }, (_, y) => <circle key={`${x}.${y}`} cx={24 + x * 44} cy={12 + y * 44} r={1.8} fill="rgba(59,43,34,.2)" />))}
            <path d={`M0 ${H / 2}h${W}`} stroke="#a9553f" strokeWidth={5} />
            <circle cx={W / 2} cy={H / 2} r={62} fill="none" stroke="#a9553f" strokeWidth={5} />
            <path d={`M${W / 2 - 110} 0c0 90 220 90 220 0M${W / 2 - 110} ${H}c0-90 220-90 220 0`} fill="none" stroke="#6f8ea6" strokeWidth={4} />
            <path d={`M${W / 2 - RINK.goal / 2} 0h${RINK.goal}v9h-${RINK.goal}zM${W / 2 - RINK.goal / 2} ${H - 9}h${RINK.goal}v9h-${RINK.goal}z`} fill="#3b2b22" />
            <g ref={puck} {...line}>
              <circle r={RINK.puck} cy={3} fill="rgba(59,43,34,.25)" stroke="none" />
              <circle r={RINK.puck} fill="#2f2b2a" />
              <circle r={10} fill="none" stroke="#8a7a6c" strokeWidth={2} />
            </g>
            {[a, b].map((r, i) => (
              <g key={i} ref={r} {...line}>
                <circle r={RINK.mallet} cy={4} fill="rgba(59,43,34,.25)" stroke="none" />
                <circle r={RINK.mallet} fill={i ? "#6f8ea6" : "#c4553f"} />
                <circle r={12} fill={i ? "#a9c1c8" : "#e58a6c"} />
                <path d="M-5 -6q4-4 8-2" stroke="#fbf6ec" fill="none" />
              </g>
            ))}
          </svg>
          {mode !== "on" && (
            <div className={g.over}>
              <p className={g.overTitle}>{mode === "over" ? (two ? `${score[0] > score[1] ? "Bottom" : "Top"} end wins` : score[0] > score[1] ? "You beat the machine" : "The machine's delighted") : mode === "paused" ? "the fan's off" : "air hockey"}</p>
              <p>{mode === "over" ? `${score[0]}–${score[1]}` : `First to ${RINK.to}. ${two ? "One at each end of the screen: a finger each, or arrows and WASD." : "You're red, at the bottom."}`}</p>
              <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => (mode === "paused" ? setMode("on") : start())}>
                {mode === "over" ? "play again" : mode === "paused" ? "carry on" : "drop the puck"}
              </button>
            </div>
          )}
        </div>
        <div className={g.strip} aria-live="polite">
          <output>
            {names[0]} {score[0]} – {score[1]} {names[1]}
          </output>
          {mode === "on" && (
            <button type="button" onClick={() => setMode("paused")}>
              pause
            </button>
          )}
        </div>
      </div>
      <div className={g.side}>
        <Board title="best win" rows={rows} say={(s) => (s.best ? `${s.best} points` : "no wins yet")} />
        <p className={k.fieldHint}>A point for every goal you win by, plus 5 on fair and 10 on fierce.</p>
      </div>
    </div>
  );
}
