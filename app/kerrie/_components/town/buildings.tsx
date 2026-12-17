/*
 * Every building in Realville. Each drawer is a plain function that takes the
 * lot's left edge and returns what to draw, which windows can light up at
 * dusk, any trees it plants (drawn in front, and masking the lights), and
 * where its paper tag hangs. Widths are fixed per kind so the town can be
 * laid out before anything is drawn.
 */
import type { ReactNode } from "react";
import s from "./realville.module.css";
import { BASE, BRICKS, Chimney, DISPLAY, HAND, INK, KERB, SLATE, STONE, Sash, fit, type Rect, type TreeSpec } from "./parts";

export interface Drawn {
  node: ReactNode;
  lights: Rect[];
  trees: TreeSpec[];
  tag: { x: number; y: number };
  /** Where a personal building wears its round plaque. */
  plaque?: { x: number; y: number };
  /** Where somebody stands to go in; the middle of the lot if left out. */
  door?: number;
}

const brick = (seed: number) => BRICKS[Math.abs(seed) % BRICKS.length];

export function darken(hex: string, f = 0.75) {
  const n = parseInt(hex.replace("#", ""), 16);
  if (Number.isNaN(n)) return hex;
  const c = (v: number) => Math.round(v * f).toString(16).padStart(2, "0");
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

export function Wall({ x, y, w, h, fill }: Rect & { fill: string }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeWidth={3} />
      <rect x={x} y={y} width={w} height={h} fill="url(#rv-bricks)" />
    </>
  );
}

export function Door({ x, y, w, h, colour, fan = true }: Rect & { colour: string; fan?: boolean }) {
  return (
    <g>
      <rect x={x - 8} y={y - (fan ? 26 : 6)} width={w + 16} height={h + (fan ? 26 : 6)} fill={STONE} stroke={INK} strokeWidth={2.2} />
      {fan && <rect className={s.glass} x={x} y={y - 20} width={w} height={15} stroke={INK} strokeWidth={2} />}
      {fan && <path d={`M${x + w / 2} ${y - 20}v15M${x + w / 4} ${y - 20}v15M${x + (3 * w) / 4} ${y - 20}v15`} stroke={INK} strokeWidth={1.2} />}
      <rect x={x} y={y} width={w} height={h} fill={colour} stroke={INK} strokeWidth={2.5} />
      <rect x={x + 6} y={y + 8} width={w - 12} height={h * 0.32} fill="none" stroke="rgba(255,255,255,.2)" strokeWidth={1.5} />
      <rect x={x + 6} y={y + h * 0.5} width={w - 12} height={h * 0.38} fill="none" stroke="rgba(255,255,255,.2)" strokeWidth={1.5} />
      <circle cx={x + w - 8} cy={y + h * 0.48} r={2.4} fill="#d8a748" stroke={INK} strokeWidth={1} />
      <rect x={x + w / 2 - 7} y={y + h * 0.42} width={14} height={4} fill="#d8a748" stroke={INK} strokeWidth={0.8} />
      <rect x={x - 10} y={y + h} width={w + 20} height={BASE - y - h} fill="#cfc2ab" stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Plants({ x, y, w }: { x: number; y: number; w: number }) {
  const cols = ["#d48a78", "#e9c46a", "#f3e6d2", "#c46c45"];
  return (
    <g>
      <rect x={x} y={y} width={w} height={9} fill="#6b8f5e" stroke={INK} strokeWidth={2} />
      {Array.from({ length: Math.max(3, Math.round(w / 9)) }, (_, i) => (
        <circle key={i} cx={x + 3 + (i * (w - 6)) / (Math.max(3, Math.round(w / 9)) - 1)} cy={y - 2 - (i % 2) * 3} r={3.6} fill={cols[i % 4]} stroke={INK} strokeWidth={1.2} />
      ))}
    </g>
  );
}

/* ───────────────────────── homes ───────────────────────── */

export const TERRACE_W = 210;

export function terrace(x: number, opts: { door: string; seed: number }): Drawn {
  const w = TERRACE_W;
  const E = 392 + (opts.seed % 3) * 8;
  const fill = brick(opts.seed);
  const bx = x + 16;
  const bw = 98;
  const by = BASE - 140;
  const up1: Rect = { x: bx + 27, y: E + 36, w: 44, h: 76 };
  const up2: Rect = { x: x + w - 72, y: E + 36, w: 40, h: 76 };
  const bayMid: Rect = { x: bx + 30, y: by + 20, w: 38, h: 78 };
  const dormer = opts.seed % 2 === 0;
  return {
    lights: [{ ...up1, h: Math.min(up1.h, by - 16 - up1.y) }, up2, bayMid],
    trees: [],
    tag: { x: x + w / 2, y: E - 70 },
    plaque: { x: x + 112, y: E + 72 },
    door: x + w - 45,
    node: (
      <g>
        <path d={`M${x - 4} ${E + 4}L${x + 18} ${E - 60}H${x + w - 18}L${x + w + 4} ${E + 4}Z`} fill={SLATE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M${x - 4} ${E + 4}L${x + 18} ${E - 60}H${x + w - 18}L${x + w + 4} ${E + 4}Z`} fill="url(#rv-slates)" />
        {dormer && (
          <g>
            <path d={`M${x + 70} ${E - 8}V${E - 46}L${x + 92} ${E - 64}L${x + 114} ${E - 46}V${E - 8}Z`} fill={STONE} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
            <rect className={s.glass} x={x + 80} y={E - 42} width={24} height={30} stroke={INK} strokeWidth={2} />
          </g>
        )}
        <Chimney x={x + w - 54} y={E - 96} fill={fill} />
        <Wall x={x} y={E} w={w} h={BASE - E} fill={fill} />
        <rect x={x - 5} y={E - 3} width={w + 10} height={8} fill="#3f3a3a" stroke={INK} strokeWidth={2} />
        <path d={`M${x} ${E + 22}H${x + w}`} stroke={STONE} strokeWidth={5} />
        <Sash r={up1} />
        <Sash r={up2} />
        {opts.seed % 3 === 1 && <Plants x={up1.x - 4} y={up1.y + up1.h + 8} w={up1.w + 8} />}
        {/* bay window */}
        <path d={`M${bx - 4} ${by}L${bx + 10} ${by - 16}H${bx + bw - 10}L${bx + bw + 4} ${by}Z`} fill="#6b6f78" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <rect x={bx} y={by} width={bw} height={BASE - by} fill={STONE} stroke={INK} strokeWidth={2.5} />
        <rect x={bx} y={by} width={20} height={BASE - by} fill="rgba(59,43,34,.1)" />
        <rect x={bx + bw - 20} y={by} width={20} height={BASE - by} fill="rgba(59,43,34,.1)" />
        <rect className={s.glass} x={bx + 6} y={by + 20} width={12} height={78} stroke={INK} strokeWidth={2} />
        <rect className={s.glass} x={bx + bw - 18} y={by + 20} width={12} height={78} stroke={INK} strokeWidth={2} />
        <rect className={s.glass} x={bayMid.x} y={bayMid.y} width={bayMid.w} height={bayMid.h} stroke={INK} strokeWidth={2.5} />
        <path d={`M${bayMid.x} ${bayMid.y + 30}H${bayMid.x + bayMid.w}`} stroke={INK} strokeWidth={2} />
        <path d={`M${bx} ${by + 108}H${bx + bw}`} stroke={INK} strokeWidth={2} />
        <Door x={x + w - 64} y={BASE - 92} w={38} h={80} colour={opts.door} />
      </g>
    ),
  };
}

export function cottage(x: number, opts: { door: string; seed: number }): Drawn {
  const w = 270;
  const top = BASE - 122;
  const win = (i: number): Rect => ({ x: x + [50, 168, 214][i], y: top + 40, w: 26, h: 34 });
  return {
    lights: [win(0), win(1), win(2)],
    trees: opts.seed % 2 ? [{ x: x + 250, base: BASE, r: 62, colour: "#8fa071", dark: "#5d7859", delay: -2 }] : [],
    tag: { x: x + w / 2, y: top - 110 },
    plaque: { x: x + 152, y: top + 22 },
    door: x + 116,
    node: (
      <g>
        <path className={s.smoke} d={`M${x + 42} ${top - 108}c-10-14 10-22 0-36s8-22 2-30`} stroke="rgba(120,110,100,.55)" strokeWidth={5} fill="none" strokeLinecap="round" />
        <rect x={x + 30} y={top - 104} width={26} height={44} fill="#f1ead8" stroke={INK} strokeWidth={2.5} />
        <rect x={x + 216} y={top - 104} width={26} height={44} fill="#f1ead8" stroke={INK} strokeWidth={2.5} />
        <path d={`M${x + 8} ${top + 4}L${x + 40} ${top - 74}H${x + w - 40}L${x + w - 8} ${top + 4}Z`} fill={SLATE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M${x + 8} ${top + 4}L${x + 40} ${top - 74}H${x + w - 40}L${x + w - 8} ${top + 4}Z`} fill="url(#rv-slates)" />
        <rect x={x + 18} y={top} width={w - 36} height={BASE - top} fill="#f1ead8" stroke={INK} strokeWidth={3} />
        <rect x={x + 18} y={top} width={w - 36} height={BASE - top} fill="url(#rv-render)" />
        <rect x={x + 18} y={BASE - 14} width={w - 36} height={14} fill="#3f3a3a" opacity={0.75} />
        {[0, 1, 2].map((i) => {
          const r = win(i);
          return (
            <g key={i}>
              <rect x={r.x - 4} y={r.y - 4} width={r.w + 8} height={r.h + 8} fill={opts.door} stroke={INK} strokeWidth={2} />
              <rect className={s.glass} x={r.x} y={r.y} width={r.w} height={r.h} stroke={INK} strokeWidth={2} />
              <path d={`M${r.x + r.w / 2} ${r.y}v${r.h}M${r.x} ${r.y + r.h / 2}h${r.w}`} stroke={INK} strokeWidth={1.3} />
            </g>
          );
        })}
        <rect x={x + 96} y={top + 30} width={40} height={BASE - top - 30} fill={opts.door} stroke={INK} strokeWidth={2.5} />
        <path d={`M${x + 96} ${top + 68}h40`} stroke={INK} strokeWidth={2} />
        <circle cx={x + 130} cy={top + 74} r={2.2} fill="#d8a748" stroke={INK} strokeWidth={1} />
        {/* dry-stone wall + gate */}
        <path d={`M${x} ${BASE}V${BASE - 26}q20-6 40 0t40 0V${BASE}ZM${x + 150} ${BASE}V${BASE - 26}q30-6 60 0t60 0V${BASE}Z`} fill="#b7ad9b" stroke={INK} strokeWidth={2.2} />
        <path d={`M${x + 6} ${BASE - 12}h14M${x + 28} ${BASE - 18}h12M${x + 160} ${BASE - 12}h16M${x + 190} ${BASE - 20}h14M${x + 226} ${BASE - 10}h18`} stroke={INK} strokeWidth={1.2} />
        <path d={`M${x + 84} ${BASE}V${BASE - 30}h62V${BASE}M${x + 84} ${BASE - 20}h62M${x + 84} ${BASE - 10}l62-20`} stroke={INK} strokeWidth={2} fill="none" />
      </g>
    ),
  };
}

export function detached(x: number, opts: { door: string; seed: number }): Drawn {
  const w = 310;
  const hx = x + 50;
  const hw = 200;
  const top = BASE - 214;
  const wins: Rect[] = [
    { x: hx + 24, y: top + 30, w: 38, h: 54 },
    { x: hx + hw - 62, y: top + 30, w: 38, h: 54 },
    { x: hx + 24, y: top + 124, w: 38, h: 56 },
    { x: hx + hw - 62, y: top + 124, w: 38, h: 56 },
  ];
  return {
    lights: wins,
    trees: [{ x: x + 284, base: BASE, r: 70, colour: "#a8b07f", dark: "#6f7d55", delay: -3 }],
    tag: { x: x + 150, y: top - 96 },
    plaque: { x: hx + 100, y: top + 56 },
    door: hx + 100,
    node: (
      <g>
        <Chimney x={hx + 140} y={top - 92} fill="#efe3c9" pots={1} w={30} />
        <path d={`M${hx - 12} ${top + 4}L${hx + 36} ${top - 64}H${hx + hw - 36}L${hx + hw + 12} ${top + 4}Z`} fill={SLATE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M${hx - 12} ${top + 4}L${hx + 36} ${top - 64}H${hx + hw - 36}L${hx + hw + 12} ${top + 4}Z`} fill="url(#rv-slates)" />
        <rect x={hx} y={top} width={hw} height={BASE - top} fill="#efe3c9" stroke={INK} strokeWidth={3} />
        <rect x={hx} y={top} width={hw} height={BASE - top} fill="url(#rv-render)" />
        {wins.map((r, i) => (
          <Sash key={i} r={r} lintel="#d8ccb2" panes={4} />
        ))}
        <path d={`M${hx + 72} ${top + 112}h56l10 16h-76z`} fill={SLATE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <Door x={hx + 82} y={top + 132} w={36} h={BASE - top - 140} colour={opts.door} fan={false} />
        {/* garden */}
        <path d={`M${x} ${BASE}c4-22 20-30 34-22 8-14 30-14 36 2 4-6 10-6 14 0V${BASE}Z`} fill="#7f9a62" stroke={INK} strokeWidth={2.2} />
        <path d={`M${x + 196} ${BASE}c4-20 18-26 30-18 10-12 28-10 32 6V${BASE}Z`} fill="#7f9a62" stroke={INK} strokeWidth={2.2} />
        {[16, 30, 48, 206, 222, 240].map((dx, i) => (
          <circle key={i} cx={x + dx} cy={BASE - 14 - (i % 2) * 6} r={3.4} fill={["#d48a78", "#f3db8c", "#fbf6ec"][i % 3]} stroke={INK} strokeWidth={1.1} />
        ))}
      </g>
    ),
  };
}

export function seaside(x: number, opts: { accent: string; seed: number; /** There's already sea behind it. */ bySea?: boolean }): Drawn {
  const w = 420;
  const cols = ["#e8c5b0", "#bcd3d8", "#f0dc9a", "#cadbb0"];
  const houses = [0, 1, 2].map((i) => ({ hx: x + 46 + i * 78, top: BASE - 150 - (i % 2) * 14, fill: i === 1 ? opts.accent : cols[(i + opts.seed) % 4] }));
  const lights: Rect[] = houses.flatMap(({ hx, top }) => [
    { x: hx + 14, y: top + 26, w: 18, h: 26 },
    { x: hx + 44, y: top + 26, w: 18, h: 26 },
  ]);
  return {
    lights,
    trees: [],
    tag: { x: x + 170, y: BASE - 260 },
    plaque: { x: houses[1].hx + 38, y: houses[1].top + 84 },
    node: (
      <g>
        {!opts.bySea && <rect x={x} y={548} width={w} height={BASE - 548} className={s.sea} stroke={INK} strokeWidth={2} />}
        <g className={s.waves}>
          <path d={`M${x + 10} 572q10-6 20 0t20 0M${x + 120} 590q10-6 20 0t20 0M${x + 300} 566q10-6 20 0t20 0M${x + 360} 606q10-6 20 0t20 0`} stroke="#fbf6ec" strokeWidth={2} fill="none" strokeLinecap="round" />
        </g>
        <g className={s.bob}>
          <path d={`M${x + 290} 600h46l-8 12h-30z`} fill="#c4553f" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M${x + 312} 600v-34l18 30z`} fill="#fbf6ec" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        </g>
        {/* basalt headland */}
        <path d={`M${x + w - 70} ${BASE}V586l14-8 14 6 14-10 14 6 14-8V${BASE}Z`} fill="#4e4b52" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <path d={`M${x + w - 56} 580V${BASE}M${x + w - 42} 586V${BASE}M${x + w - 28} 576V${BASE}M${x + w - 14} 582V${BASE}`} stroke="rgba(255,255,255,.18)" strokeWidth={2} />
        {houses.map(({ hx, top, fill }, i) => (
          <g key={i}>
            <path d={`M${hx - 4} ${top + 2}L${hx + 38} ${top - 34}L${hx + 80} ${top + 2}Z`} fill={SLATE} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
            <rect x={hx} y={top} width={76} height={BASE - top} fill={fill} stroke={INK} strokeWidth={3} />
            <rect x={hx} y={top} width={76} height={BASE - top} fill="url(#rv-render)" />
            <rect className={s.glass} x={hx + 14} y={top + 26} width={18} height={26} stroke={INK} strokeWidth={2} />
            <rect className={s.glass} x={hx + 44} y={top + 26} width={18} height={26} stroke={INK} strokeWidth={2} />
            <rect x={hx + 28} y={BASE - 52} width={22} height={52} fill={i === 1 ? "#fbf6ec" : opts.accent} stroke={INK} strokeWidth={2.2} />
          </g>
        ))}
        {/* chip-shop sign, because of course */}
        <rect x={x + 60} y={BASE - 92} width={50} height={18} fill="#fbf6ec" stroke={INK} strokeWidth={1.6} />
        <text x={x + 85} y={BASE - 79} textAnchor="middle" style={HAND} fontSize={15} fill={INK}>
          chips
        </text>
      </g>
    ),
  };
}

/* ───────────────────────── shops ───────────────────────── */

export type Contents = "cafe" | "bread" | "cookies" | "papers" | "books" | "globes" | "cabinets";

function WindowContents({ kind, x, y, w, h }: Rect & { kind: Contents }) {
  const floor = y + h;
  switch (kind) {
    case "cafe":
      return (
        <g>
          {[0.28, 0.72].map((f) => {
            const cx = x + w * f;
            return (
              <g key={f}>
                <path d={`M${cx - 20} ${floor - 30}h40M${cx} ${floor - 30}v30M${cx - 10} ${floor}h20`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
                <path d={`M${cx - 12} ${floor - 42}h10v8a5 5 0 0 1-10 0z`} fill="#fbf6ec" stroke={INK} strokeWidth={1.6} />
                <path d={`M${cx + 4} ${floor - 40}h9v7a4.5 4.5 0 0 1-9 0z`} fill="#e9c46a" stroke={INK} strokeWidth={1.6} />
              </g>
            );
          })}
          <path d={`M${x + w / 2} ${y}v14`} stroke={INK} strokeWidth={1.4} />
          <path d={`M${x + w / 2 - 9} ${y + 24}a9 9 0 0 1 18 0z`} fill="#e9c46a" stroke={INK} strokeWidth={1.6} />
        </g>
      );
    case "bread":
      return (
        <g>
          <path d={`M${x + 4} ${floor - 34}H${x + w - 4}`} stroke={INK} strokeWidth={2.4} />
          {Array.from({ length: Math.floor(w / 30) }, (_, i) => (
            <g key={i}>
              <ellipse cx={x + 18 + i * 30} cy={floor - 42} rx={12} ry={8} fill="#d6a24a" stroke={INK} strokeWidth={1.6} />
              <path d={`M${x + 12 + i * 30} ${floor - 44}l4-4M${x + 18 + i * 30} ${floor - 44}l4-4`} stroke={INK} strokeWidth={1.1} />
            </g>
          ))}
          {Array.from({ length: Math.floor(w / 40) }, (_, i) => (
            <circle key={i} cx={x + 22 + i * 40} cy={floor - 9} r={9} fill="#c98a3d" stroke={INK} strokeWidth={1.6} />
          ))}
          <path d={`M${x + w - 22} ${floor}l10-46M${x + w - 12} ${floor}l8-42`} stroke="#c98a3d" strokeWidth={7} strokeLinecap="round" />
        </g>
      );
    case "cookies":
      return (
        <g>
          {[0.25, 0.7].map((f, j) => {
            const cx = x + w * f;
            return (
              <g key={f}>
                <path d={`M${cx - 22} ${floor - 26}h44M${cx} ${floor - 26}v18M${cx - 10} ${floor - 8}h20`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
                {[-12, 4, -4].map((dx, i) => (
                  <g key={i}>
                    <circle cx={cx + dx} cy={floor - 34 - i * 7} r={10} fill={j ? "#b57a43" : "#d6a24a"} stroke={INK} strokeWidth={1.5} />
                    <circle cx={cx + dx - 3} cy={floor - 36 - i * 7} r={1.6} fill={INK} />
                    <circle cx={cx + dx + 4} cy={floor - 31 - i * 7} r={1.4} fill={INK} />
                  </g>
                ))}
              </g>
            );
          })}
        </g>
      );
    case "papers":
      return (
        <g>
          {Array.from({ length: Math.floor(w / 26) }, (_, i) => (
            <g key={i} transform={`rotate(${(i % 3) - 1} ${x + 14 + i * 26} ${floor - 30})`}>
              <rect x={x + 4 + i * 26} y={floor - 56} width={22} height={30} fill={["#fbf6ec", "#f1bcaa", "#bed4de", "#f3db8c"][i % 4]} stroke={INK} strokeWidth={1.4} />
              <path d={`M${x + 8 + i * 26} ${floor - 48}h14M${x + 8 + i * 26} ${floor - 42}h10M${x + 8 + i * 26} ${floor - 36}h12`} stroke={INK} strokeWidth={1} />
            </g>
          ))}
          <path d={`M${x + 4} ${floor - 24}H${x + w - 4}`} stroke={INK} strokeWidth={2.2} />
          <rect x={x + 10} y={floor - 20} width={w - 20} height={18} fill="#e8dcc5" stroke={INK} strokeWidth={1.4} />
        </g>
      );
    case "globes":
      return (
        <g>
          <rect x={x + 8} y={y + 8} width={34} height={44} fill="#bed4de" stroke={INK} strokeWidth={1.4} />
          <path d={`M${x + 8} ${y + 40}l10-12 8 8 8-12 8 10v18h-34z`} fill="#93a98a" stroke={INK} strokeWidth={1.2} />
          <rect x={x + 48} y={y + 12} width={32} height={42} fill="#f3db8c" stroke={INK} strokeWidth={1.4} transform={`rotate(3 ${x + 64} ${y + 32})`} />
          <path d={`M${x + 64} ${y + 46}c0-12-2-16-8-18M${x + 64} ${y + 30}c4-8 10-6 12-2M${x + 64} ${y + 30}c-6-8-10-4-12 0`} stroke={INK} strokeWidth={1.3} fill="none" />
          {w > 120 && (
            <g transform={`translate(${x + w - 38} ${floor - 30})`}>
              <path d="M-16 24h32M0 24v-6M-20 2a20 20 0 0 0 34 14" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
              <circle r={16} fill="#9fbfc4" stroke={INK} strokeWidth={2} />
              <path d="M-12 -6c4-6 12-8 14-4s-4 6-2 10-8 4-10 0zM4 6c4-4 8-2 8 2l-6 6z" fill="#93a98a" stroke={INK} strokeWidth={1.2} />
            </g>
          )}
          <path d={`M${x + 10} ${floor - 12}h${w * 0.45}l-4-18h-${w * 0.45 - 8}z`} fill="#8a5a3b" stroke={INK} strokeWidth={1.8} />
          <path d={`M${x + 24} ${floor - 30}v-6h16v6M${x + 18} ${floor - 12}v-18M${x + w * 0.45} ${floor - 12}v-18`} stroke={INK} strokeWidth={1.6} fill="none" />
        </g>
      );
    case "cabinets":
      return (
        <g>
          {Array.from({ length: Math.floor(w / 42) }, (_, i) => {
            const cx = x + 8 + i * 42;
            const c = ["#6b4a7a", "#c4553f", "#2f5a4e", "#33465b"][i % 4];
            return (
              <g key={i}>
                <path d={`M${cx} ${floor}v-70l6-8h22l6 8v70z`} fill={c} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
                <rect x={cx + 5} y={floor - 62} width={24} height={20} fill="#1d1b1a" stroke={INK} strokeWidth={1.4} />
                <path d={["M4 12h4v-4h4v4h4", "M6 14l5-8 5 8z", "M4 6h3v3h3v3h3v3h3", "M5 8h12M5 12h8"][i % 4]} transform={`translate(${cx + 6} ${floor - 62})`} stroke="#f3db8c" strokeWidth={1.8} fill="none" />
                <path d={`M${cx + 2} ${floor - 36}h30l3 8h-36z`} fill="#e8dcc5" stroke={INK} strokeWidth={1.4} />
                <circle cx={cx + 10} cy={floor - 35} r={2.4} fill="#c4553f" stroke={INK} strokeWidth={1} />
                <circle cx={cx + 24} cy={floor - 32} r={1.8} fill="#d8a748" stroke={INK} strokeWidth={0.8} />
              </g>
            );
          })}
        </g>
      );
    case "books":
      return (
        <g>
          {[floor - 50, floor - 6].map((sy, row) => (
            <g key={row}>
              <path d={`M${x + 4} ${sy}H${x + w - 4}`} stroke={INK} strokeWidth={2.4} />
              {Array.from({ length: Math.floor((w - 16) / 9) }, (_, i) => {
                const bh = 22 + ((i * 7 + row * 3) % 4) * 4;
                return <rect key={i} x={x + 8 + i * 9} y={sy - bh} width={8} height={bh} fill={["#c4553f", "#33465b", "#d6a24a", "#5d7859", "#8a6a8f"][(i + row) % 5]} stroke={INK} strokeWidth={1} />;
              })}
            </g>
          ))}
        </g>
      );
  }
}

export interface ShopOpts {
  name: string;
  fascia: string;
  contents: Contents;
  seed: number;
  storeys?: 2 | 3;
  awning?: 0 | 1 | 2 | 3 | null;
  hang?: ReactNode;
  board?: [string, string];
  w?: number;
  /** A painted (rendered) front instead of brick, for personal places. */
  painted?: string;
}

export function shop(x: number, o: ShopOpts): Drawn {
  const w = o.w ?? 250;
  const storeys = o.storeys ?? 2;
  const T = BASE - (storeys === 3 ? 340 : 254);
  const fill = o.painted ?? brick(o.seed + 1);
  const sf = BASE - 154; // shopfront top
  const cols = Math.max(2, Math.floor((w - 20) / 78));
  const ups: Rect[] = [];
  for (let f = 0; f < storeys - 1; f++) {
    for (let c = 0; c < cols; c++) {
      const gap = (w - cols * 40) / (cols + 1);
      ups.push({ x: x + gap + c * (40 + gap), y: T + 30 + f * 92, w: 40, h: 64 });
    }
  }
  const win: Rect = { x: x + 22, y: BASE - 104, w: w - 100, h: 88 };
  const dark = darken(o.fascia, 0.72);
  const name = fit(o.name, w - 44, 32);
  return {
    lights: [...ups, win],
    trees: [],
    tag: { x: x + w / 2, y: T - 60 },
    plaque: { x: x + w / 2, y: T + 62 },
    door: x + w - 48,
    node: (
      <g>
        {o.painted ? (
          <>
            <rect x={x} y={T} width={w} height={sf - T} fill={fill} stroke={INK} strokeWidth={3} />
            <rect x={x} y={T} width={w} height={sf - T} fill="url(#rv-render)" />
          </>
        ) : (
          <Wall x={x} y={T} w={w} h={sf - T} fill={fill} />
        )}
        <rect x={x - 6} y={T - 18} width={w + 12} height={20} fill={STONE} stroke={INK} strokeWidth={2.5} />
        <path d={`M${x - 6} ${T - 6}H${x + w + 6}`} stroke={INK} strokeWidth={1.2} strokeDasharray="5 5" />
        {ups.map((r, i) => (
          <Sash key={i} r={r} />
        ))}
        {/* shopfront */}
        <rect x={x} y={sf} width={w} height={BASE - sf} fill={o.fascia} stroke={INK} strokeWidth={3} />
        <rect x={x + 8} y={sf + 4} width={w - 16} height={38} fill={o.fascia} stroke={INK} strokeWidth={2.2} />
        <rect x={x + 13} y={sf + 9} width={w - 26} height={28} fill="none" stroke="rgba(251,246,236,.55)" strokeWidth={1.4} />
        <text x={x + w / 2} y={sf + 32} textAnchor="middle" style={HAND} fontSize={name.fontSize} fontWeight={700} fill="#fbf6ec">
          {o.name}
        </text>
        <rect x={x} y={sf} width={12} height={BASE - sf} fill={STONE} stroke={INK} strokeWidth={2} />
        <rect x={x + w - 12} y={sf} width={12} height={BASE - sf} fill={STONE} stroke={INK} strokeWidth={2} />
        <rect className={s.glass} x={win.x} y={win.y} width={win.w} height={win.h} stroke={INK} strokeWidth={2.5} />
        <WindowContents kind={o.contents} {...win} />
        <path d={`M${win.x + win.w / 3} ${win.y}v${win.h}M${win.x + (2 * win.w) / 3} ${win.y}v${win.h}`} stroke={INK} strokeWidth={1.2} opacity={0.5} />
        <rect x={win.x} y={win.y + win.h} width={win.w} height={BASE - win.y - win.h} fill={dark} stroke={INK} strokeWidth={2} />
        <rect x={x + w - 70} y={BASE - 110} width={44} height={110} fill={dark} stroke={INK} strokeWidth={2.5} />
        <rect className={s.glass} x={x + w - 63} y={BASE - 102} width={30} height={46} stroke={INK} strokeWidth={2} />
        <circle cx={x + w - 34} cy={BASE - 50} r={2.4} fill="#d8a748" stroke={INK} strokeWidth={1} />
        {o.awning != null && (
          <g>
            <path
              d={`M${win.x - 6} ${BASE - 112}H${win.x + win.w + 6}L${win.x + win.w + 16} ${BASE - 82}${Array.from({ length: 8 }, (_, i) => `a${(win.w + 32) / 16} 6 0 0 1 ${-(win.w + 32) / 8} 0`).join("")}Z`}
              fill={`url(#rv-awn-${o.awning})`}
              stroke={INK}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d={`M${win.x - 6} ${BASE - 112}H${win.x + win.w + 6}`} stroke={INK} strokeWidth={4} />
          </g>
        )}
        {o.hang && (
          <g>
            <path d={`M${x + w - 4} ${sf - 64}h44M${x + w + 2} ${sf - 64}l20 -14`} stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
            <g className={s.swing} style={{ transformOrigin: `${x + w + 26}px ${sf - 64}px` }}>
              <path d={`M${x + w + 16} ${sf - 64}v10M${x + w + 36} ${sf - 64}v10`} stroke={INK} strokeWidth={1.4} />
              <g transform={`translate(${x + w + 26} ${sf - 24})`}>{o.hang}</g>
            </g>
          </g>
        )}
        {o.board && (
          <g>
            <path d={`M${x + w - 2} ${KERB - 2}l10-64 10 64M${x + w + 2} ${KERB - 30}h14`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <rect x={x + w - 30} y={KERB - 72} width={76} height={56} rx={3} fill="#2f3532" stroke="#8a5a3b" strokeWidth={5} />
            <text x={x + w + 8} y={KERB - 50} textAnchor="middle" style={HAND} fontSize={fit(o.board[0], 66, 17, 0.44).fontSize} fill="#fbf6ec">
              {o.board[0]}
            </text>
            <text x={x + w + 8} y={KERB - 30} textAnchor="middle" style={HAND} fontSize={fit(o.board[1], 66, 17, 0.44).fontSize} fill="#f3db8c">
              {o.board[1]}
            </text>
          </g>
        )}
      </g>
    ),
  };
}

/* hanging-sign faces, drawn around (0, 0) */
export const HANG = {
  cup: (
    <g>
      <circle r={22} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
      <path d="M-10 -6h18v10a9 9 0 0 1-18 0z" fill="#8a5a3b" stroke={INK} strokeWidth={1.8} />
      <path d="M8 -2a5 5 0 0 1 0 9" stroke={INK} strokeWidth={1.8} fill="none" />
      <path d="M-5 -10c-2-4 2-6 0-10M1 -10c-2-4 2-6 0-10" stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />
    </g>
  ),
  cookie: (
    <g>
      <circle r={22} fill="#d6a24a" stroke={INK} strokeWidth={2.4} />
      <path d="M-14 6a16 16 0 0 0 20 10" stroke="#a1762a" strokeWidth={2} fill="none" />
      {[
        [-8, -8],
        [6, -10],
        [10, 4],
        [-4, 6],
        [-12, 2],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={2.6} fill={INK} />
      ))}
    </g>
  ),
  loaf: (
    <g>
      <rect x={-24} y={-18} width={48} height={36} rx={4} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
      <ellipse cx={0} cy={2} rx={15} ry={9} fill="#d6a24a" stroke={INK} strokeWidth={1.8} />
      <path d="M-8 0l4-5M0 0l4-5M8 0l3-4" stroke={INK} strokeWidth={1.2} />
    </g>
  ),
  book: (
    <g>
      <rect x={-24} y={-18} width={48} height={36} rx={3} fill="#33465b" stroke={INK} strokeWidth={2.4} />
      <path d="M-15 -8q7-4 15 0q8-4 15 0v18q-7-4-15 0q-8-4-15 0z" fill="#fbf6ec" stroke={INK} strokeWidth={1.6} />
      <path d="M0 -8v18" stroke={INK} strokeWidth={1.2} />
    </g>
  ),
  paper: (
    <g>
      <rect x={-24} y={-18} width={48} height={36} rx={3} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
      <path d="M-16 -9h32M-16 -3h14M-16 3h14M-16 9h14" stroke={INK} strokeWidth={1.6} />
      <rect x={2} y={-4} width={14} height={14} fill="#bed4de" stroke={INK} strokeWidth={1.2} />
    </g>
  ),
  crest: (
    <g>
      <path d="M-22 -20h44v22c0 14-22 22-22 22s-22-8-22-22z" fill="#1f3b33" stroke={INK} strokeWidth={2.4} />
      <path d="M-10 -6l10 14 10-14" stroke="#d8b25a" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
};

export function pub(x: number, o: { name: string; tile: string; seed: number }): Drawn {
  const w = 320;
  const T = BASE - 344;
  const gf = BASE - 164;
  const ups: Rect[] = [];
  for (let f = 0; f < 2; f++) for (let c = 0; c < 4; c++) ups.push({ x: x + 30 + c * 74, y: T + 34 + f * 88, w: 40, h: 62 });
  const arches: Rect[] = [
    { x: x + 26, y: BASE - 118, w: 84, h: 100 },
    { x: x + w - 110, y: BASE - 118, w: 84, h: 100 },
  ];
  const name = fit(o.name, w - 40, 30, 0.5);
  return {
    lights: [...ups, ...arches],
    trees: [],
    tag: { x: x + w / 2, y: T - 96 },
    plaque: { x: x + w / 2, y: T + 66 },
    node: (
      <g>
        <path d={`M${x + w / 2 - 70} ${T - 16}q70-58 140 0z`} fill="#e9dcc0" stroke={INK} strokeWidth={2.5} />
        <text x={x + w / 2} y={T - 24} textAnchor="middle" style={DISPLAY} fontSize={13} fontStyle="italic" fill={INK}>
          est. a long time ago
        </text>
        <rect x={x} y={T} width={w} height={gf - T} fill="#e9dcc0" stroke={INK} strokeWidth={3} />
        <rect x={x} y={T} width={w} height={gf - T} fill="url(#rv-render)" />
        <rect x={x - 8} y={T - 18} width={w + 16} height={20} fill={STONE} stroke={INK} strokeWidth={2.5} />
        {ups.map((r, i) => (
          <g key={i}>
            <path d={`M${r.x - 7} ${r.y - 4}q${r.w / 2 + 7} -18 ${r.w + 14} 0z`} fill={STONE} stroke={INK} strokeWidth={2} />
            <Sash r={r} lintel="#d8ccb2" />
          </g>
        ))}
        <rect x={x} y={gf} width={w} height={BASE - gf} fill={o.tile} stroke={INK} strokeWidth={3} />
        <rect x={x} y={gf} width={w} height={BASE - gf} fill="url(#rv-tiles)" />
        <rect x={x + 8} y={gf + 4} width={w - 16} height={40} fill="#1d1b1a" stroke={INK} strokeWidth={2.2} />
        <text x={x + w / 2} y={gf + 33} textAnchor="middle" style={DISPLAY} fontSize={name.fontSize * 0.8} fontWeight={600} letterSpacing="0.06em" fill="#d8b25a">
          {o.name.toUpperCase()}
        </text>
        {arches.map((r, i) => (
          <g key={i}>
            <path d={`M${r.x} ${r.y + r.h}V${r.y + 20}a${r.w / 2} 24 0 0 1 ${r.w} 0V${r.y + r.h}Z`} className={s.glassWarm} stroke={INK} strokeWidth={2.5} />
            <path d={`M${r.x} ${r.y + 48}h${r.w}M${r.x + r.w / 2} ${r.y + 48}V${r.y + r.h}`} stroke={INK} strokeWidth={1.8} />
            <path d={`M${r.x + 10} ${r.y + 36}q${r.w / 2 - 10} -26 ${r.w - 20} 0`} stroke="rgba(59,43,34,.35)" strokeWidth={1.4} fill="none" />
          </g>
        ))}
        <path d={`M${x + w / 2 - 28} ${BASE}V${BASE - 96}a28 22 0 0 1 56 0V${BASE}Z`} fill="#3a2a20" stroke={INK} strokeWidth={2.5} />
        <path d={`M${x + w / 2} ${BASE - 118}V${BASE}`} stroke={INK} strokeWidth={2} />
        <circle cx={x + w / 2 - 6} cy={BASE - 50} r={2.2} fill="#d8a748" />
        <circle cx={x + w / 2 + 6} cy={BASE - 50} r={2.2} fill="#d8a748" />
        {[x + 14, x + w - 14].map((bx, i) => (
          <g key={i}>
            <path d={`M${bx} ${gf - 26}v10`} stroke={INK} strokeWidth={1.4} />
            <path d={`M${bx - 16} ${gf - 16}h32l-6 14h-20z`} fill="#6b4a33" stroke={INK} strokeWidth={1.8} />
            {Array.from({ length: 6 }, (_, j) => (
              <circle key={j} cx={bx - 14 + j * 5.6} cy={gf - 18 + (j % 2) * 4} r={4} fill={["#d48a78", "#f3e6d2", "#e9c46a", "#7f9a62"][j % 4]} stroke={INK} strokeWidth={1} />
            ))}
            <path d={`M${bx - 10} ${gf - 2}c-2 8-4 12-2 18M${bx + 8} ${gf - 2}c2 8 4 10 2 16`} stroke="#5d7859" strokeWidth={2} fill="none" />
          </g>
        ))}
        <path d={`M${x + w} ${T + 150}h38M${x + w + 4} ${T + 150}l18-14`} stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
        <g className={s.swing} style={{ transformOrigin: `${x + w + 26}px ${T + 150}px` }}>
          <path d={`M${x + w + 16} ${T + 150}v8M${x + w + 36} ${T + 150}v8`} stroke={INK} strokeWidth={1.4} />
          <g transform={`translate(${x + w + 26} ${T + 182})`}>{HANG.crest}</g>
        </g>
      </g>
    ),
  };
}

/** A little pub: two storeys, one bay, four stools. Sits happily beside a big one. */
export function snug(x: number, o: { name: string; tile: string; seed: number }): Drawn {
  const w = 190;
  const T = BASE - 226;
  const gf = BASE - 128;
  const ups: Rect[] = [
    { x: x + 28, y: T + 28, w: 36, h: 54 },
    { x: x + w - 64, y: T + 28, w: 36, h: 54 },
  ];
  const bay: Rect = { x: x + 18, y: BASE - 96, w: 80, h: 70 };
  const name = fit(o.name, w - 34, 24, 0.62);
  const wall = ["#efe0c4", "#e3d6c8", "#dfe3d0"][Math.abs(o.seed) % 3];
  return {
    lights: [...ups, bay],
    trees: [],
    tag: { x: x + w / 2, y: T - 92 },
    plaque: { x: x + w / 2, y: T + 56 },
    node: (
      <g>
        <Chimney x={x + w - 52} y={T - 86} w={30} fill={wall} pots={2} />
        <path d={`M${x - 6} ${T + 4}L${x + 22} ${T - 48}H${x + w - 22}L${x + w + 6} ${T + 4}Z`} fill={SLATE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M${x - 6} ${T + 4}L${x + 22} ${T - 48}H${x + w - 22}L${x + w + 6} ${T + 4}Z`} fill="url(#rv-slates)" />
        <rect x={x} y={T} width={w} height={gf - T} fill={wall} stroke={INK} strokeWidth={3} />
        <rect x={x} y={T} width={w} height={gf - T} fill="url(#rv-render)" />
        <rect x={x - 5} y={T - 3} width={w + 10} height={8} fill="#3f3a3a" stroke={INK} strokeWidth={2} />
        {ups.map((r, i) => (
          <Sash key={i} r={r} lintel="#d8ccb2" />
        ))}
        {/* tiled ground floor */}
        <rect x={x} y={gf} width={w} height={BASE - gf} fill={o.tile} stroke={INK} strokeWidth={3} />
        <rect x={x} y={gf} width={w} height={BASE - gf} fill="url(#rv-tiles)" />
        <rect x={x + 6} y={gf + 4} width={w - 12} height={28} fill="#1d1b1a" stroke={INK} strokeWidth={2} />
        <text x={x + w / 2} y={gf + 24} textAnchor="middle" style={DISPLAY} fontSize={name.fontSize * 0.78} fontWeight={600} letterSpacing="0.05em" fill="#d8b25a">
          {o.name.toUpperCase()}
        </text>
        <rect className={s.glassWarm} x={bay.x} y={bay.y} width={bay.w} height={bay.h} stroke={INK} strokeWidth={2.4} />
        <path d={`M${bay.x} ${bay.y + 26}h${bay.w}M${bay.x + bay.w / 2} ${bay.y + 26}V${bay.y + bay.h}`} stroke={INK} strokeWidth={1.6} />
        <rect x={bay.x} y={bay.y + bay.h} width={bay.w} height={BASE - bay.y - bay.h} fill={darken(o.tile, 0.7)} stroke={INK} strokeWidth={2} />
        {/* door, with a fanlight */}
        <rect x={x + w - 64} y={BASE - 100} width={42} height={100} fill="#3a2a20" stroke={INK} strokeWidth={2.5} />
        <rect className={s.glassWarm} x={x + w - 58} y={BASE - 94} width={30} height={14} stroke={INK} strokeWidth={1.6} />
        <circle cx={x + w - 30} cy={BASE - 46} r={2.2} fill="#d8a748" />
        {/* a lantern on a bracket */}
        <path d={`M${x + w} ${gf - 30}h18v8`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <path d={`M${x + w + 10} ${gf - 22}h16l-3 22h-10z`} className={s.lampGlass} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        <path d={`M${x + w + 8} ${gf - 22}h20`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      </g>
    ),
  };
}

export function university(x: number, o: { seed: number }): Drawn {
  const w = 470;
  const WT = BASE - 258;
  const tx = x + 185;
  const tw = 100;
  const TT = 200;
  const fill = "#b0573f";
  const wing = (wx: number, ww: number) => {
    const cols = 3;
    const out: Rect[] = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) out.push({ x: wx + 18 + c * ((ww - 36) / cols) + ((ww - 36) / cols - 44) / 2, y: WT + 42 + r * 104, w: 44, h: 66 });
    return out;
  };
  const wins = [...wing(x, 185), ...wing(x + 285, 185)];
  const merlons = (x0: number, x1: number, y: number) => {
    let d = `M${x0} ${y}`;
    for (let mx = x0; mx < x1 - 1; mx += 20) d += `V${y - 12}H${Math.min(mx + 10, x1)}V${y}H${Math.min(mx + 20, x1)}`;
    return d;
  };
  return {
    lights: wins,
    trees: [{ x: x + w + 6, base: KERB - 4, r: 72, colour: "#8fa071", dark: "#5d7859", delay: -1 }],
    tag: { x: x + 100, y: WT - 90 },
    plaque: { x: tx + tw / 2, y: BASE - 118 },
    node: (
      <g>
        {/* wings */}
        {[x, x + 285].map((wx) => (
          <g key={wx}>
            <path d={`${merlons(wx, wx + 185, WT)}V${BASE}H${wx}Z`} fill={fill} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <rect x={wx} y={WT} width={185} height={BASE - WT} fill="url(#rv-bricks)" />
            <path d={`M${wx + 62} ${WT}L${wx + 92} ${WT - 50}L${wx + 122} ${WT}`} fill={fill} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
            <path d={`M${wx + 58} ${WT + 2}L${wx + 92} ${WT - 56}L${wx + 126} ${WT + 2}`} stroke={STONE} strokeWidth={5} fill="none" strokeLinejoin="round" />
            <path d={`M${wx + 84} ${WT - 4}v-16a8 8 0 0 1 16 0v16z`} className={s.glass} stroke={INK} strokeWidth={1.8} />
            <path d={`M${wx} ${WT + 4}H${wx + 185}`} stroke={STONE} strokeWidth={5} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x={wx + (i % 2 ? 0 : 0)} y={WT + 12 + i * 30} width={i % 2 ? 10 : 16} height={14} fill={STONE} stroke={INK} strokeWidth={1.2} />
            ))}
          </g>
        ))}
        {wins.map((r, i) => (
          <g key={i}>
            <path d={`M${r.x - 6} ${r.y - 4}V${r.y - 10}H${r.x + r.w + 6}V${r.y - 4}`} stroke={STONE} strokeWidth={4} fill="none" />
            <rect className={s.glass} x={r.x} y={r.y} width={r.w} height={r.h} stroke={INK} strokeWidth={2.4} />
            <path d={`M${r.x + r.w / 2} ${r.y}v${r.h}M${r.x} ${r.y + r.h * 0.38}h${r.w}`} stroke={STONE} strokeWidth={3.5} />
          </g>
        ))}
        {/* tower */}
        <g className={s.flag}>
          <path d={`M${tx + tw / 2} ${TT - 34}v-56`} stroke={INK} strokeWidth={2.4} />
          <path d={`M${tx + tw / 2} ${TT - 88}c14-6 22 6 36 0v20c-14 6-22-6-36 0z`} fill="#c4553f" stroke={INK} strokeWidth={1.8} />
        </g>
        <path d={`${merlons(tx, tx + tw, TT)}V${BASE}H${tx}Z`} fill={fill} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <rect x={tx} y={TT} width={tw} height={BASE - TT} fill="url(#rv-bricks)" />
        {[tx - 8, tx + tw - 8].map((ox) => (
          <g key={ox}>
            <rect x={ox} y={TT - 18} width={16} height={BASE - TT + 18} fill={fill} stroke={INK} strokeWidth={2.5} />
            <path d={`M${ox - 2} ${TT - 18}L${ox + 8} ${TT - 46}L${ox + 18} ${TT - 18}Z`} fill={STONE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          </g>
        ))}
        <path d={`M${tx + 28} ${TT + 172}V${TT + 74}q22-36 44 0V${TT + 172}Z`} className={s.glass} stroke={INK} strokeWidth={2.5} />
        <path d={`M${tx + 50} ${TT + 56}V${TT + 172}M${tx + 28} ${TT + 120}h44M${tx + 36} ${TT + 84}q14 16 28 0`} stroke={STONE} strokeWidth={3} fill="none" />
        <rect className={s.glass} x={tx + 38} y={TT + 22} width={24} height={26} stroke={INK} strokeWidth={2} />
        <path d={`M${tx + 18} ${BASE}V${BASE - 84}q32-50 64 0V${BASE}`} fill={STONE} stroke={INK} strokeWidth={2.5} />
        <path d={`M${tx + 28} ${BASE}V${BASE - 80}q22-36 44 0V${BASE}Z`} fill="#3a2a20" stroke={INK} strokeWidth={2.2} />
        <path d={`M${tx + 50} ${BASE - 110}V${BASE}`} stroke={INK} strokeWidth={1.6} />
      </g>
    ),
  };
}

/* ───────────────────────── destinations ───────────────────────── */

export function archives(x: number, o: { name: string }): Drawn {
  const w = 300;
  const top = BASE - 236;
  const wins: Rect[] = [
    { x: x + 34, y: top + 40, w: 34, h: 110 },
    { x: x + w - 68, y: top + 40, w: 34, h: 110 },
  ];
  return {
    lights: wins,
    trees: [],
    tag: { x: x + w / 2, y: top - 130 },
    node: (
      <g>
        <path d={`M${x - 4} ${top - 28}L${x + w / 2} ${top - 96}L${x + w + 4} ${top - 28}Z`} fill="#ddcfb2" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <circle cx={x + w / 2} cy={top - 54} r={14} className={s.glass} stroke={INK} strokeWidth={2.2} />
        <path d={`M${x + w / 2 - 14} ${top - 54}h28M${x + w / 2} ${top - 68}v28`} stroke={INK} strokeWidth={1.4} />
        <rect x={x - 4} y={top - 30} width={w + 8} height={30} fill="#ddcfb2" stroke={INK} strokeWidth={2.5} />
        <text x={x + w / 2} y={top - 9} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 210, 17, 1.03).fontSize} letterSpacing="0.3em" fontWeight={600} fill={INK}>
          {o.name.toUpperCase()}
        </text>
        <rect x={x + 8} y={top} width={w - 16} height={BASE - top} fill="#e6dcc6" stroke={INK} strokeWidth={3} />
        <rect x={x + 8} y={top} width={w - 16} height={BASE - top} fill="url(#rv-ashlar)" />
        {wins.map((r, i) => (
          <Sash key={i} r={r} lintel="#d4c6a8" panes={4} />
        ))}
        <path d={`M${x + w / 2 - 30} ${BASE - 24}V${top + 70}q30-34 60 0V${BASE - 24}Z`} fill="#3a2a20" stroke={INK} strokeWidth={2.5} />
        <path d={`M${x + w / 2} ${top + 52}V${BASE - 24}`} stroke={INK} strokeWidth={1.6} />
        {[x + 86, x + 118, x + w - 138, x + w - 106].map((cx2) => (
          <g key={cx2}>
            <rect x={cx2} y={top + 10} width={20} height={BASE - top - 34} fill="#efe6d2" stroke={INK} strokeWidth={2.2} />
            <path d={`M${cx2 + 6} ${top + 14}V${BASE - 28}M${cx2 + 14} ${top + 14}V${BASE - 28}`} stroke="rgba(59,43,34,.25)" strokeWidth={1.2} />
            <rect x={cx2 - 4} y={top + 2} width={28} height={10} fill="#ddcfb2" stroke={INK} strokeWidth={1.8} />
            <rect x={cx2 - 4} y={BASE - 34} width={28} height={10} fill="#ddcfb2" stroke={INK} strokeWidth={1.8} />
          </g>
        ))}
        {[0, 1, 2].map((i) => (
          <rect key={i} x={x + 30 - i * 10} y={BASE - 24 + i * 8} width={w - 60 + i * 20} height={8} fill="#d4c6a8" stroke={INK} strokeWidth={1.8} />
        ))}
      </g>
    ),
  };
}

export const GABLE_W = 340;

const MINI = ["#f3db8c", "#f1bcaa", "#f8f2e4", "#bed4de", "#d8bd95", "#cadbb0", "#d8c8e1"];

export function gable(x: number, o: { name: string; seed: number; count: number }): Drawn {
  const w = GABLE_W;
  const apex = 250;
  const eave = 380;
  const fill = brick(o.seed);
  const bx = x + 34;
  const bw = w - 68;
  const by = 432;
  const bh = 168;
  const notes = Array.from({ length: Math.min(14, Math.max(4, o.count)) }, (_, i) => {
    const cols = 5;
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      x: bx + 18 + c * ((bw - 36) / cols) + ((i * 7) % 9),
      y: by + 14 + r * 52 + ((i * 5) % 7),
      w: 38 + (i % 3) * 6,
      h: 34 + (i % 2) * 6,
      r: ((i * 37) % 13) - 6,
      c: MINI[(i + o.seed) % MINI.length],
      pin: i % 3 !== 0,
    };
  });
  return {
    lights: [],
    trees: [],
    tag: { x: x + w / 2, y: 330 },
    node: (
      <g>
        <Chimney x={x + w / 2 - 22} y={apex - 34} w={44} fill={fill} pots={3} />
        <path d={`M${x} ${BASE}V${eave}L${x + w / 2} ${apex}L${x + w} ${eave}V${BASE}Z`} fill={fill} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M${x} ${BASE}V${eave}L${x + w / 2} ${apex}L${x + w} ${eave}V${BASE}Z`} fill="url(#rv-bricks)" />
        <path d={`M${x - 6} ${eave + 4}L${x + w / 2} ${apex - 6}L${x + w + 6} ${eave + 4}`} stroke={STONE} strokeWidth={8} fill="none" strokeLinejoin="round" />
        <path d={`M${x - 6} ${eave + 4}L${x + w / 2} ${apex - 6}L${x + w + 6} ${eave + 4}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
        {/* ghost sign */}
        <text x={x + w / 2} y={eave - 4} textAnchor="middle" style={DISPLAY} fontSize={22} fontStyle="italic" fill="rgba(251,246,236,.32)">
          post no bills
        </text>
        {/* lamps */}
        {[bx + 30, bx + bw - 30].map((lx) => (
          <g key={lx}>
            <path d={`M${lx} ${by - 62}v-12q0-10 10-10h4`} stroke={INK} strokeWidth={2.4} fill="none" transform={`translate(0 0)`} />
            <path d={`M${lx - 12} ${by - 56}h24l-4-10h-16z`} fill="#2e3b36" stroke={INK} strokeWidth={1.8} />
          </g>
        ))}
        {/* title plank */}
        <rect x={x + w / 2 - 88} y={by - 50} width={176} height={40} rx={2} fill="url(#rv-wood)" stroke={INK} strokeWidth={3} />
        <circle cx={x + w / 2 - 78} cy={by - 30} r={2.5} fill={INK} />
        <circle cx={x + w / 2 + 78} cy={by - 30} r={2.5} fill={INK} />
        <text x={x + w / 2} y={by - 20} textAnchor="middle" style={HAND} fontSize={fit(o.name, 150, 33).fontSize} fontWeight={700} fill="#fbf6ec">
          {o.name}
        </text>
        <rect x={bx - 10} y={by - 10} width={bw + 20} height={bh + 20} rx={3} fill="url(#rv-wood)" stroke={INK} strokeWidth={3} />
        <rect x={bx} y={by} width={bw} height={bh} fill="#c9a06e" stroke={INK} strokeWidth={2} />
        <rect x={bx} y={by} width={bw} height={bh} fill="url(#rv-cork)" />
        {notes.map((n, i) => (
          <g key={i} transform={`rotate(${n.r} ${n.x + n.w / 2} ${n.y + n.h / 2})`}>
            <rect x={n.x + 2} y={n.y + 3} width={n.w} height={n.h} fill="rgba(59,43,34,.2)" />
            <rect x={n.x} y={n.y} width={n.w} height={n.h} fill={n.c} stroke={INK} strokeWidth={1.5} />
            <path d={`M${n.x + 6} ${n.y + 14}h${n.w - 14}M${n.x + 6} ${n.y + 21}h${n.w - 20}`} stroke="rgba(59,43,34,.45)" strokeWidth={1.4} strokeLinecap="round" />
            {n.pin ? (
              <circle cx={n.x + n.w / 2} cy={n.y + 5} r={3.4} fill={["#c4553f", "#33465b", "#d8a748"][i % 3]} stroke={INK} strokeWidth={1.2} />
            ) : (
              <rect x={n.x + n.w / 2 - 10} y={n.y - 5} width={20} height={9} fill="rgba(240,230,200,.8)" stroke="rgba(59,43,34,.4)" strokeWidth={1} transform={`rotate(-4 ${n.x + n.w / 2} ${n.y})`} />
            )}
          </g>
        ))}
        <rect x={x + 20} y={BASE - 34} width={w - 40} height={34} fill="#3f3a3a" opacity={0.18} />
      </g>
    ),
  };
}

export function busStop(x: number, o: { label: string; count: number }): Drawn {
  const w = 250;
  const sx = x + 40;
  const label = fit(o.label, 84, 22, 0.46);
  return {
    lights: [],
    trees: [{ x: x + 40, base: BASE - 6, r: 76, colour: "#d6a24a", dark: "#a1762a", delay: -4 }],
    tag: { x: x + 150, y: 430 },
    node: (
      <g>
        <path d={`M${x} ${BASE}c6-30 26-40 46-28 10-20 40-22 52 0 12-14 34-12 40 6 14-12 36-6 40 10 16-10 40-4 44 12 12-6 24 0 28 0V${BASE}Z`} fill="#7f9a62" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        {/* shelter */}
        <rect x={sx + 40} y={548} width={124} height={8} fill="#2e3b36" stroke={INK} strokeWidth={2} />
        <path d={`M${sx + 44} ${KERB - 6}V556M${sx + 160} ${KERB - 6}V556`} stroke="#2e3b36" strokeWidth={5} />
        <rect x={sx + 46} y={560} width={112} height={96} className={s.glassPanel} stroke={INK} strokeWidth={1.6} />
        <path d={`M${sx + 84} 560v96M${sx + 122} 560v96`} stroke={INK} strokeWidth={1.2} opacity={0.5} />
        <rect x={sx + 58} y={636} width={88} height={6} fill="#8a5a3b" stroke={INK} strokeWidth={1.6} />
        <path d={`M${sx + 64} 642v12M${sx + 140} 642v12`} stroke={INK} strokeWidth={2} />
        <rect x={sx + 126} y={572} width={26} height={36} fill="#fbf6ec" stroke={INK} strokeWidth={1.4} />
        <path d={`M${sx + 130} 580h18M${sx + 130} 586h14M${sx + 130} 592h18M${sx + 130} 598h10`} stroke={INK} strokeWidth={1} />
        {/* the stop flag */}
        <path d={`M${x + 216} ${KERB - 4}V486`} stroke="#2e3b36" strokeWidth={5} />
        <rect x={x + 174} y={460} width={84} height={34} rx={4} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
        <circle cx={x + 192} cy={477} r={11} fill="#c4553f" stroke={INK} strokeWidth={1.6} />
        <path d={`M${x + 186} 474h12M${x + 186} 480h12M${x + 188} 470v14M${x + 196} 470v14`} stroke="#fbf6ec" strokeWidth={1.4} />
        <text x={x + 230} y={483} textAnchor="middle" style={HAND} fontSize={18} fontWeight={700} fill={INK}>
          stop
        </text>
        <rect x={x + 170} y={498} width={92} height={36} fill="#33465b" stroke={INK} strokeWidth={2.2} />
        <text x={x + 216} y={522} textAnchor="middle" style={HAND} fontSize={label.fontSize} fontWeight={700} fill="#fbf6ec">
          {o.label}
        </text>
      </g>
    ),
  };
}

export function postbox(x: number): Drawn {
  const w = 170;
  const cx = x + 86;
  return {
    lights: [],
    trees: [],
    tag: { x: cx, y: 500 },
    node: (
      <g>
        <path d={`M${x} ${BASE}V${BASE - 54}c10-16 30-14 38-2 10-18 34-16 44 0 12-14 34-14 42 2 12-12 32-10 46 2V${BASE}Z`} fill="#6f8a57" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <rect x={x} y={BASE - 26} width={w} height={26} fill="#b7ad9b" stroke={INK} strokeWidth={2.2} />
        <rect x={x - 3} y={BASE - 30} width={w + 6} height={7} fill={STONE} stroke={INK} strokeWidth={1.8} />
        <g className={s.letter}>
          <rect x={cx - 15} y={600} width={30} height={20} fill="#fbf6ec" stroke={INK} strokeWidth={1.6} transform={`rotate(-6 ${cx} 610)`} />
          <path d={`M${cx - 15} 602l15 9 15-9`} stroke={INK} strokeWidth={1.2} fill="none" transform={`rotate(-6 ${cx} 610)`} />
        </g>
        <path d={`M${cx - 26} ${KERB - 4}h52v-10h-52z`} fill="#2f2b2a" stroke={INK} strokeWidth={2} />
        <path d={`M${cx - 22} ${KERB - 14}V588h44V${KERB - 14}Z`} fill="#c23a2b" stroke={INK} strokeWidth={2.6} />
        <path d={`M${cx - 26} 590c0-26 52-26 52 0z`} fill="#c23a2b" stroke={INK} strokeWidth={2.6} />
        <rect x={cx - 26} y={586} width={52} height={8} fill="#a52e22" stroke={INK} strokeWidth={2} />
        <rect x={cx - 14} y={604} width={28} height={5} fill="#2f2b2a" />
        <rect x={cx - 11} y={618} width={22} height={16} fill="#fbf6ec" stroke={INK} strokeWidth={1.2} />
        <path d={`M${cx - 7} 623h14M${cx - 7} 628h10`} stroke={INK} strokeWidth={0.9} />
        <path d={`M${cx + 12} 596V${KERB - 18}`} stroke="rgba(255,255,255,.25)" strokeWidth={4} />
      </g>
    ),
  };
}

export function signpost(x: number, o: { town: string }): Drawn {
  const w = 300;
  const px = x + 196;
  const arm = (y: number, text: string, dir: 1 | -1, fill: string) => {
    const len = Math.max(110, text.length * 11 + 40);
    const x0 = dir === 1 ? px - 14 : px + 14;
    const x1 = x0 + dir * len;
    return (
      <g>
        <path d={`M${x0} ${y}H${x1 - dir * 14}L${x1} ${y + 15}L${x1 - dir * 14} ${y + 30}H${x0}Z`} fill={fill} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <text x={(x0 + x1) / 2 - dir * 4} y={y + 22} textAnchor="middle" style={HAND} fontSize={20} fontWeight={700} fill={INK}>
          {text}
        </text>
      </g>
    );
  };
  return {
    lights: [],
    trees: [],
    tag: { x: px, y: 380 },
    node: (
      <g>
        <path d={`M${x + 40} ${BASE}V${BASE - 36}h220V${BASE}`} stroke="#8a5a3b" strokeWidth={4} fill="none" />
        <path d={`M${x + 40} ${BASE - 24}h220M${x + 40} ${BASE - 12}h220M${x + 40} ${BASE - 36}l40 36M${x + 120} ${BASE - 36}l40 36M${x + 200} ${BASE - 36}l40 36`} stroke="#8a5a3b" strokeWidth={3} />
        <rect x={px - 7} y={452} width={14} height={KERB - 456} fill="#8a5a3b" stroke={INK} strokeWidth={2.4} />
        <circle cx={px} cy={450} r={9} fill="#c4553f" stroke={INK} strokeWidth={2} />
        {arm(474, "our map", 1, "#fbf6ec")}
        {arm(514, "out afield", 1, "#e8dcc5")}
        {arm(554, `back to ${o.town.toLowerCase()}`, -1, "#e8dcc5")}
        <g transform={`rotate(-5 ${px} 620)`}>
          <path d={`M${px - 24} 600l16 5 16-5 16 5v34l-16-5-16 5-16-5z`} fill="#f3e6c8" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M${px - 8} 605v34M${px + 8} 600v34`} stroke={INK} strokeWidth={1} />
          <path d={`M${px - 18} 628c6-8 12 2 18-5s10-10 16-8`} stroke="#c4553f" strokeWidth={1.8} strokeDasharray="2 4" fill="none" strokeLinecap="round" />
        </g>
      </g>
    ),
  };
}
