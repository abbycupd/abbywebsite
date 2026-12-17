"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import k from "../../kerrie.module.css";
import g from "./games.module.css";
import { Board, useScore } from "../rooms/use-score";
import { COLS, ROWS, STEP, paceOf, startSnake, steer, tickSnake, type Dir, type SnakeGame } from "../../_lib/games/snake";
import { INK, line } from "../rooms/room";

const KEYS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
const C = 30;
const mid = (n: number) => n * C + C / 2;

/** The scarf, as one long knitted ribbon with a fringe at the far end. */
function Scarf({ game }: { game: SnakeGame }) {
  const pts = game.body.map((c) => `${mid(c.x)} ${mid(c.y)}`).join("L");
  const [hx, hy] = STEP[game.dir];
  const head = game.body[0];
  const n = game.body.length;
  const end = game.body[n - 1];
  const prev = game.body[n - 2];
  const tx = end.x - prev.x;
  const ty = end.y - prev.y;
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {[-6, -2, 2, 6].map((o) => (
        <path key={o} d={`M${mid(end.x) + ty * o} ${mid(end.y) + tx * o}l${tx * 16} ${ty * 16}`} stroke={INK} strokeWidth={3} />
      ))}
      <path d={`M${pts}`} stroke={INK} strokeWidth={24} />
      <path d={`M${pts}`} stroke="#c4553f" strokeWidth={18.5} />
      <path d={`M${pts}`} stroke="#f3db8c" strokeWidth={18.5} strokeLinecap="butt" strokeDasharray="9 21" />
      <path d={`M${pts}`} stroke="rgba(59,43,34,.35)" strokeWidth={1.6} strokeDasharray="4 4" />
      <g transform={`translate(${mid(head.x)} ${mid(head.y)}) rotate(${hx === 1 ? 0 : hx === -1 ? 180 : hy === 1 ? 90 : -90})`}>
        <path d="M6 -6L34 -2M6 6L34 2" stroke={INK} strokeWidth={5} />
        <path d="M6 -6L34 -2M6 6L34 2" stroke="#d8a748" strokeWidth={2.4} />
        <circle r={12} fill="#c4553f" stroke={INK} strokeWidth={2.6} />
        <circle cx={4} cy={-4.5} r={2.2} fill={INK} />
        <circle cx={4} cy={4.5} r={2.2} fill={INK} />
      </g>
    </g>
  );
}

export function Snake() {
  const { rows, report } = useScore("snake");
  const [game, setGame] = useState<SnakeGame>(() => startSnake());
  const [mode, setMode] = useState<"ready" | "on" | "paused" | "over">("ready");
  const now = useRef(game);
  now.current = game;
  const from = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (mode !== "on") return;
    const t = setTimeout(() => {
      const n = tickSnake(now.current);
      setGame(n);
      if (n.dead) {
        setMode("over");
        void report(n.score);
      }
    }, paceOf(game.eaten));
    return () => clearTimeout(t);
  }, [mode, game, report]);

  useEffect(() => {
    const stop = () => document.hidden && setMode((m) => (m === "on" ? "paused" : m));
    document.addEventListener("visibilitychange", stop);
    return () => document.removeEventListener("visibilitychange", stop);
  }, []);

  const go = (d?: Dir) => {
    if (mode === "over") return;
    if (mode !== "on") setMode("on");
    if (d) setGame((x) => steer(x, d));
  };
  const again = () => {
    setGame(startSnake());
    setMode("on");
  };
  const down = (e: PointerEvent) => (from.current = { x: e.clientX, y: e.clientY });
  const move = (e: PointerEvent) => {
    const a = from.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    const dy = e.clientY - a.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    from.current = { x: e.clientX, y: e.clientY };
  };

  return (
    <div className={g.play}>
      <div className={g.machine}>
        <div
          className={g.screen}
          tabIndex={0}
          role="application"
          aria-label="The scarf game. Steer with the arrow keys, and press P to pause."
          onKeyDown={(e) => {
            const d = KEYS[e.key];
            if (d) {
              e.preventDefault();
              go(d);
            } else if (e.key === "p" || e.key === " ") {
              e.preventDefault();
              if (mode === "over") again();
              else setMode((m) => (m === "on" ? "paused" : "on"));
            }
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (from.current = null)}
        >
          <svg viewBox={`0 0 ${COLS * C} ${ROWS * C}`} aria-hidden="true">
            <rect width={COLS * C} height={ROWS * C} fill="#5d7859" />
            {Array.from({ length: ROWS }, (_, y) =>
              Array.from({ length: COLS }, (_, x) => ((x + y) % 2 ? null : <rect key={`${x}.${y}`} x={x * C} y={y * C} width={C} height={C} fill="rgba(251,246,236,.07)" />)),
            )}
            {game.wool.x >= 0 && (
              <g transform={`translate(${mid(game.wool.x)} ${mid(game.wool.y)})`} {...line}>
                <circle r={12} fill="#f1bcaa" />
                <path d="M-9 -6q9 4 16-4M-12 1q12 6 23-4M-8 8q10 2 18-7M9 8q8 3 5 8" fill="none" strokeWidth={1.8} />
              </g>
            )}
            {game.button && (
              <g transform={`translate(${mid(game.button.x)} ${mid(game.button.y)})`} {...line} opacity={game.button.left < 12 && game.button.left % 2 ? 0.35 : 1}>
                <circle r={11} fill="#f3db8c" />
                <path d="M-3.5 -3.5h.1M3.5 -3.5h.1M-3.5 3.5h.1M3.5 3.5h.1" strokeWidth={4} />
              </g>
            )}
            <Scarf game={game} />
          </svg>
          {mode !== "on" && (
            <div className={g.over}>
              <p className={g.overTitle}>{mode === "ready" ? "one very long scarf" : mode === "paused" ? "put down for a minute" : game.score >= (rows.abby?.best ?? 0) && game.score >= (rows.kerrie?.best ?? 0) && game.score > 0 ? "the longest yet" : "it's all unravelled"}</p>
              <p>{mode === "over" ? `${game.score} points, ${game.body.length} rows long.` : "Find the wool, don't run into the edge, and don't knit into yourself. Buttons are worth more if you're quick."}</p>
              <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => (mode === "over" ? again() : go())}>
                {mode === "ready" ? "cast on" : mode === "paused" ? "carry on" : "start another"}
              </button>
            </div>
          )}
        </div>
        <div className={g.strip}>
          <output>{game.score} points</output>
          <span>{game.body.length} rows long</span>
          {mode === "on" && (
            <button type="button" onClick={() => setMode("paused")}>
              pause
            </button>
          )}
        </div>
        <div className={g.pad} aria-label="Steering">
          {(["up", "left", "down", "right"] as Dir[]).map((d) => (
            <button key={d} type="button" data-d={d} aria-label={d} onPointerDown={(e) => (e.preventDefault(), go(d))} onClick={(e) => e.detail === 0 && go(d)}>
              <svg viewBox="0 0 24 24" width={26} height={26} aria-hidden="true">
                <path d="M12 5l8 11H4z" fill="currentColor" transform={`rotate(${{ up: 0, right: 90, down: 180, left: 270 }[d]} 12 12)`} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <Board rows={rows} />
    </div>
  );
}
