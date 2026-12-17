"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import k from "../../kerrie.module.css";
import g from "../arcade/games.module.css";
import s from "./pub.module.css";
import { Board, useScore } from "../rooms/use-score";
import { tallyText, usePost } from "../rooms/use-post";
import { INK, range } from "../rooms/room";
import { PEOPLE } from "../../_lib/types";
import { aimOf, colourOf, judge, openFrame, packFrame, play, POCKETS, rack, roll, roomAt, soloJudge, soloStart, strike, TABLE, type Frame, type Rolling, type Shot, type Solo, type Spot } from "../../_lib/games/pool";
import { cx } from "../../_lib/util";

const FILL = { cue: "#fbf6ec", black: "#2b2522", red: "#b5432f", yellow: "#e2b23c" };
const { w: W, h: H, r: R } = TABLE;

/** Where the cue ball would first touch something, and which way that ball would go. */
function lookAhead(balls: Spot[], dx: number, dy: number) {
  const cue = balls[0] || [0, 0];
  let best = Infinity;
  let hit = -1;
  balls.forEach((b, i) => {
    if (!i || !b) return;
    const ox = b[0] - cue[0];
    const oy = b[1] - cue[1];
    const along = ox * dx + oy * dy;
    if (along <= 0) return;
    const off2 = ox * ox + oy * oy - along * along;
    if (off2 >= 4 * R * R) return;
    const d = along - Math.sqrt(4 * R * R - off2);
    if (d < best) {
      best = d;
      hit = i;
    }
  });
  const edge = Math.min(dx > 0 ? (W - R - cue[0]) / dx : dx < 0 ? (R - cue[0]) / dx : Infinity, dy > 0 ? (H - R - cue[1]) / dy : dy < 0 ? (R - cue[1]) / dy : Infinity);
  if (best > edge) return { x: cue[0] + dx * edge, y: cue[1] + dy * edge, hit: -1, ox: 0, oy: 0 };
  const x = cue[0] + dx * best;
  const y = cue[1] + dy * best;
  const b = balls[hit] as [number, number];
  return { x, y, hit, ox: (b[0] - x) / (2 * R), oy: (b[1] - y) / (2 * R) };
}

function Ball({ n }: { n: number }) {
  return (
    <>
      <circle r={R} cy={3} fill="rgba(0,0,0,.25)" />
      <circle r={R} fill={FILL[colourOf(n)]} stroke={INK} strokeWidth={2} />
      {n === 8 && <circle r={4.6} fill="#fbf6ec" />}
      <path d="M-5 -4q3-4 7-3" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={n === 0 ? 0.9 : 0.55} />
    </>
  );
}

interface Playing {
  balls: Spot[];
  inHand: boolean;
  canShoot: boolean;
  onShot: (shot: Shot, t: Rolling) => void;
  replay?: { balls: Spot[]; shot: Shot } | null;
  /** The balls have started or stopped moving. */
  onRolling: (on: boolean) => void;
}

/**
 * The table: point to aim, pull the cue back, let go. The shot is worked out
 * in full the moment it's struck and then shown, so leaving half way through
 * never loses (or rescues) it.
 */
function Table({ balls, inHand, canShoot, onShot, replay, onRolling }: Playing) {
  const [dir, setDir] = useState({ dx: 1, dy: 0 });
  const [power, setPower] = useState(0);
  const [spin, setSpin] = useState<-1 | 0 | 1>(0);
  const [rolling, setRolling] = useState(false);
  const [cue, setCue] = useState<[number, number] | null>(null); // moved in hand
  const svg = useRef<SVGSVGElement>(null);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const drag = useRef<"aim" | "ball" | "power" | null>(null);
  const raf = useRef(0);
  const shown: Spot[] = cue && inHand ? [cue, ...balls.slice(1)] : balls;

  const place = useCallback((t: { x: number[]; y: number[]; in: boolean[] }) => {
    refs.current.forEach((el, i) => {
      if (!el) return;
      el.setAttribute("transform", `translate(${t.x[i].toFixed(1)} ${t.y[i].toFixed(1)})`);
      el.style.display = t.in[i] ? "" : "none";
    });
  }, []);
  const settle = useCallback((b: Spot[]) => place({ x: b.map((p) => (p ? p[0] : 0)), y: b.map((p) => (p ? p[1] : 0)), in: b.map(Boolean) }), [place]);

  const animate = useCallback(
    (from: Spot[], shot: Shot) => {
      const t = strike(from, shot);
      setRolling(true);
      onRolling(true);
      let last = performance.now();
      let spare = 0;
      const quick = matchMedia("(prefers-reduced-motion: reduce)").matches ? 6 : 1;
      const loop = (now: number) => {
        spare += Math.min(0.05, (now - last) / 1000) * quick;
        last = now;
        for (; spare >= 1 / 240 && !t.still; spare -= 1 / 240) roll(t);
        place(t);
        if (t.still) {
          setRolling(false);
          onRolling(false);
        } else raf.current = requestAnimationFrame(loop);
      };
      raf.current = requestAnimationFrame(loop);
    },
    [place, onRolling],
  );
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => setCue(null), [balls]);
  useEffect(() => {
    if (!rolling) settle(shown);
  });

  const shoot = (p = power) => {
    if (!canShoot || rolling || p < 0.03 || !shown[0]) return setPower(0);
    const round = (n: number) => Math.round(n * 1e6) / 1e6;
    const shot: Shot = { dx: round(dir.dx), dy: round(dir.dy), power: round(p), spin };
    const from = shown;
    setPower(0);
    onShot(shot, play(from, shot));
    animate(from, shot);
  };

  const at = (e: PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * (W + 80) - 40, y: ((e.clientY - box.top) / box.height) * (H + 80) - 40 };
  };
  const aimAt = (p: { x: number; y: number }) => {
    const c = shown[0] as [number, number];
    const d = Math.hypot(p.x - c[0], p.y - c[1]);
    if (d > 4) setDir({ dx: (p.x - c[0]) / d, dy: (p.y - c[1]) / d });
  };
  const down = (e: PointerEvent) => {
    if (!canShoot || rolling || !shown[0]) return;
    const p = at(e);
    const c = shown[0] as [number, number];
    svg.current!.setPointerCapture(e.pointerId);
    drag.current = inHand && Math.hypot(p.x - c[0], p.y - c[1]) < 30 ? "ball" : "aim";
    if (drag.current === "aim") aimAt(p);
  };
  const move = (e: PointerEvent) => {
    if (!drag.current || drag.current === "power") return;
    const p = at(e);
    if (drag.current === "aim") aimAt(p);
    else if (roomAt(shown, p.x, p.y)) setCue([Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]);
  };
  const turn = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    setDir(({ dx, dy }) => ({ dx: dx * Math.cos(a) - dy * Math.sin(a), dy: dx * Math.sin(a) + dy * Math.cos(a) }));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.2 : 2;
    if (e.key === "ArrowLeft") turn(-step);
    else if (e.key === "ArrowRight") turn(step);
    else if (e.key === "ArrowUp") setPower((p) => Math.min(1, p + 0.05));
    else if (e.key === "ArrowDown") setPower((p) => Math.max(0, p - 0.05));
    else if (e.key === " " || e.key === "Enter") shoot(power || 0.5);
    else return;
    e.preventDefault();
  };
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const long = box.width > box.height;
    setPower(Math.max(0, Math.min(1, long ? (e.clientX - box.left - 20) / (box.width - 40) : (e.clientY - box.top - 20) / (box.height - 40))));
  };

  const c = shown[0] as [number, number];
  const see = canShoot && !rolling && c ? lookAhead(shown, dir.dx, dir.dy) : null;
  const angle = (Math.atan2(dir.dy, dir.dx) * 180) / Math.PI;
  return (
    <div className={s.poolWrap}>
      <div className={s.table} tabIndex={0} role="application" aria-label="Pool table. Left and right to aim, shift for tiny turns, up and down for power, space to shoot." onKeyDown={onKey}>
        <svg ref={svg} viewBox={`-40 -40 ${W + 80} ${H + 80}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} aria-hidden="true">
          <rect x={-38} y={-38} width={W + 76} height={H + 76} rx={16} fill="#7d5034" stroke={INK} strokeWidth={3} />
          <rect x={-14} y={-14} width={W + 28} height={H + 28} fill="#2e5a78" stroke={INK} strokeWidth={2.5} />
          <rect width={W} height={H} fill="#3d7396" />
          <path d={`M160 0v${H}M160 130a70 70 0 0 0 0 140`} stroke="rgba(251,246,236,.45)" strokeWidth={2} fill="none" />
          <circle cx={580} cy={200} r={3} fill="rgba(251,246,236,.5)" />
          {POCKETS.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.r - 2} fill="#1f1a18" stroke={INK} strokeWidth={3} />
          ))}
          {range(3).flatMap((i) => [-26, H + 26].map((y) => <circle key={`${i}${y}`} cx={100 + i * 100} cy={y} r={2.6} fill="#f3db8c" />))}
          {range(3).flatMap((i) => [-26, H + 26].map((y) => <circle key={`b${i}${y}`} cx={500 + i * 100} cy={y} r={2.6} fill="#f3db8c" />))}
          {see && (
            <g pointerEvents="none">
              <path d={`M${c[0]} ${c[1]}L${see.x} ${see.y}`} stroke="#fbf6ec" strokeWidth={2} strokeDasharray="3 7" strokeLinecap="round" opacity={0.85} />
              <circle cx={see.x} cy={see.y} r={R} fill="none" stroke="#fbf6ec" strokeWidth={1.8} opacity={0.85} />
              {see.hit > 0 && <path d={`M${see.x + see.ox * 2 * R} ${see.y + see.oy * 2 * R}l${see.ox * 46} ${see.oy * 46}`} stroke={FILL[colourOf(see.hit)]} strokeWidth={3} strokeLinecap="round" />}
            </g>
          )}
          {range(16).map((n) => (
            <g key={n} ref={(el) => void (refs.current[n] = el)} style={n === 0 && inHand && canShoot ? { cursor: "grab" } : undefined}>
              {n === 0 && inHand && canShoot && !rolling && <circle r={22} fill="rgba(251,246,236,.25)" stroke="#fbf6ec" strokeWidth={1.6} strokeDasharray="4 5" />}
              <Ball n={n} />
            </g>
          ))}
          {see && (
            <g transform={`translate(${c[0]} ${c[1]}) rotate(${angle}) translate(${-R - 8 - power * 110} 0)`} pointerEvents="none">
              <path d="M0 -2.6L-330 -6.5v13L0 2.6z" fill="#d9b076" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
              <path d="M-210 -5L-330 -6.5v13L-210 5z" fill="#3b2b22" />
              <path d="M0 -2.6h-7v5.2h7z" fill="#6f8ea6" stroke={INK} strokeWidth={1.4} />
            </g>
          )}
        </svg>
      </div>
      <div
        className={s.pull}
        data-off={!canShoot || rolling || undefined}
        role="slider"
        tabIndex={0}
        aria-label="Pull the cue back, then let go"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(power * 100)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          if (!canShoot || rolling) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = "power";
          pull(e);
        }}
        onPointerMove={(e) => drag.current === "power" && pull(e)}
        onPointerUp={() => {
          if (drag.current === "power") shoot();
          drag.current = null;
        }}
        onPointerCancel={() => ((drag.current = null), setPower(0))}
        style={{ "--power": power } as React.CSSProperties}
      >
        <i />
        <span>{power ? "let go" : "pull back"}</span>
      </div>
      <div className={s.cueBits}>
        <div className={k.segmented} role="group" aria-label="Where to hit the cue ball">
          {([[1, "follow"], [0, "plain"], [-1, "screw back"]] as const).map(([v, t]) => (
            <label key={v}>
              <input type="radio" name="spin" checked={spin === v} onChange={() => setSpin(v)} />
              <span>{t}</span>
            </label>
          ))}
        </div>
        <div className={s.nudge}>
          <button type="button" className={k.btn} onClick={() => turn(-0.5)} aria-label="aim a hair to the left">
            ‹
          </button>
          <span>a hair</span>
          <button type="button" className={k.btn} onClick={() => turn(0.5)} aria-label="aim a hair to the right">
            ›
          </button>
        </div>
        {replay && !rolling && (
          <button type="button" className={k.btn} onClick={() => animate(replay.balls, replay.shot)}>
            watch the last shot
          </button>
        )}
      </div>
    </div>
  );
}

type Mode = "solo" | "here" | "post";

export function Pool() {
  const { rows, report } = useScore("pool");
  const post = usePost("pool");
  const [mode, setMode] = useState<Mode>("solo");
  const [solo, setSolo] = useState<Solo>(soloStart);
  const [here, setHere] = useState<Frame>(() => rack());
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blank, setBlank] = useState<Frame>(() => rack());

  const match = fresh ? null : post.last;
  const posted = (match && openFrame(match.moves)) || blank;
  const me: 0 | 1 = match && match.startedBy !== post.me ? 1 : 0;
  const them = PEOPLE[post.other].name;
  const frame = mode === "post" ? posted : here;
  const myGo = mode !== "post" || !match || match.turn === post.me;

  const onShot = (shot: Shot, t: Rolling) => {
    if (mode === "solo") {
      const n = soloJudge(solo, t);
      setSolo(n);
      if (n.over) void report(n.score, { won: !n.balls.some((b, i) => b && i !== 0) });
      return;
    }
    const n = judge(frame, shot, t);
    if (mode === "here") return setHere(n);
    const turn = n.winner !== null ? "" : n.turn === me ? post.me : post.other;
    if (!match) {
      setFresh(false);
      void post.start(packFrame(n), turn || post.other);
      setBlank(rack());
    } else void post.move(match, packFrame(n), turn, n.winner === null ? "" : n.winner === me ? post.me : post.other);
  };

  const who = (p: 0 | 1) => (mode === "post" ? PEOPLE[p === me ? post.me : post.other].name : p ? "Player two" : "Player one");
  const aim = aimOf(frame, frame.turn);
  const on = aim === "" ? "any colour" : aim === "black" ? "the black" : `${aim}s`;
  const status =
    mode === "solo"
      ? solo.over
        ? `${solo.say} ${solo.score} points in ${solo.shots} shots.`
        : `${solo.say ? `${solo.say} ` : ""}Black last. ${solo.lives} ${solo.lives === 1 ? "miss" : "misses"} left.`
      : frame.winner !== null
        ? `${frame.say} ${who(frame.winner)} wins.`
        : mode === "post" && !match
          ? `Break, and the table goes to ${them}.`
          : `${frame.say ? `${frame.say} ` : ""}${mode === "post" && !myGo ? `${them}'s at the table.` : `${mode === "post" ? "Your go" : `${who(frame.turn)} to play`}, on ${on}.${frame.inHand ? " Drag the cue ball where you like." : ""}`}`;
  const over = mode === "solo" ? solo.over : frame.winner !== null;

  return (
    <div className={s.pool}>
      <div className={g.options}>
        <div className={k.segmented}>
          {([["solo", "on your own"], ["here", "two of us, one screen"], ["post", "by post"]] as const).map(([id, t]) => (
            <label key={id}>
              <input type="radio" name="pool-mode" checked={mode === id} onChange={() => (setMode(id), setFresh(false), setBusy(false))} />
              <span>{t}</span>
            </label>
          ))}
        </div>
      </div>
      <Table
        key={mode}
        balls={mode === "solo" ? solo.balls : frame.balls}
        inHand={mode === "solo" ? solo.inHand : frame.inHand}
        canShoot={!over && myGo}
        onShot={onShot}
        onRolling={setBusy}
        replay={mode === "post" && match ? frame.last : null}
      />
      <p className={g.status} aria-live="polite">
        {busy ? "…" : status}{" "}
        {!busy && (over || mode === "here") && (
          <button type="button" className={k.btn} onClick={() => (mode === "solo" ? setSolo(soloStart()) : mode === "here" ? setHere(rack(here.winner === null ? 0 : ((1 - here.winner) as 0 | 1))) : setFresh(true))}>
            rack them up
          </button>
        )}
      </p>
      <div className={s.below}>
        <Board rows={rows} say={(x) => `${x.best}`} title="best on your own" />
        <div className={cx(g.note)}>
          <strong>Between us, by post</strong>
          <span>{post.played ? tallyText(post.tally) : "No finished frames yet."}</span>
          {mode !== "post" && post.open && (
            <button type="button" className={k.btn} onClick={() => setMode("post")}>
              {post.open.turn === post.me ? "it's your go" : `waiting for ${them}`}
            </button>
          )}
        </div>
        <p className={k.fieldHint}>
          On your own: ten a ball, more for a run, fifty for the black. Two players: reds against yellows, then the black. Fouls give the other person ball in hand. Point at the table to aim.
        </p>
      </div>
    </div>
  );
}
