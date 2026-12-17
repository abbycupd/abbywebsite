"use client";

import { useRouter } from "next/navigation";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import s from "./realville.module.css";

/*
 * The town's drawing kit. One line colour, three stroke weights (3 for
 * outlines, 2 for details, 1.2 for texture), flat fills, and textures from
 * patterns defined once in <Defs/>. Everything is built from these so new
 * buildings look like they were drawn by the same hand.
 */

export const INK = "#3b2b22";
export const HAND = { fontFamily: "var(--k-font-hand), cursive" } as const;
export const DISPLAY = { fontFamily: "var(--k-font-display), Georgia, serif" } as const;

export const H = 900; // scene height
export const BASE = 640; // where buildings meet the back pavement
export const KERB = 688;
export const ROAD_TOP = 696;
export const ROAD_BOTTOM = 786;
export const FRONT = 868; // where things on the front pavement stand

export type Rect = { x: number; y: number; w: number; h: number };

export const STONE = "#e8dcc5";
export const SLATE = "#5d5e69";
export const BRICKS = ["#a4513b", "#b25f45", "#9a4a36", "#b8694d", "#a95a40"];

/** Sizes a line of hand lettering to fit a sign. */
export function fit(text: string, width: number, max: number, perChar = 0.46) {
  const size = Math.min(max, width / Math.max(1, text.length * perChar));
  return { fontSize: Math.max(10, size) };
}

/* ───────────── pieces ───────────── */

export function Sash({ r, lintel = STONE, panes = 2 }: { r: Rect; lintel?: string; panes?: 1 | 2 | 4 }) {
  return (
    <g>
      <rect x={r.x - 5} y={r.y - 10} width={r.w + 10} height={9} fill={lintel} stroke={INK} strokeWidth={2} />
      <rect className={s.glass} x={r.x} y={r.y} width={r.w} height={r.h} stroke={INK} strokeWidth={2.5} />
      {panes >= 2 && <path d={`M${r.x} ${r.y + r.h * 0.5}H${r.x + r.w}`} stroke={INK} strokeWidth={2} />}
      {panes === 4 && <path d={`M${r.x + r.w / 2} ${r.y}V${r.y + r.h}`} stroke={INK} strokeWidth={1.4} />}
      <path d={`M${r.x + 5} ${r.y + 6}l6-0M${r.x + 5} ${r.y + 6}v8`} stroke="rgba(255,255,255,.6)" strokeWidth={1.6} strokeLinecap="round" />
      <rect x={r.x - 5} y={r.y + r.h} width={r.w + 10} height={6} fill={lintel} stroke={INK} strokeWidth={2} />
    </g>
  );
}

export function Pot({ x, y, h = 16 }: { x: number; y: number; h?: number }) {
  return <path d={`M${x} ${y}h10l-1.5 ${h}h-7z`} fill="#b5603f" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />;
}

export function Chimney({ x, y, w = 36, h = 48, fill, pots = 2 }: { x: number; y: number; w?: number; h?: number; fill: string; pots?: number }) {
  return (
    <g>
      {Array.from({ length: pots }, (_, i) => (
        <Pot key={i} x={x + 6 + i * ((w - 22) / Math.max(1, pots - 1))} y={y - 14 - (i % 2) * 3} h={14 + (i % 2) * 3} />
      ))}
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeWidth={2.5} />
      <rect x={x} y={y} width={w} height={h} fill="url(#rv-bricks)" />
      <rect x={x - 4} y={y - 2} width={w + 8} height={8} fill={STONE} stroke={INK} strokeWidth={2} />
    </g>
  );
}

export function Cloud({ x, y, scale, dur = 0, delay = 0 }: { x: number; y: number; scale: number; dur?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={dur ? s.cloud : undefined} style={dur ? { animationDuration: `${dur}s`, animationDelay: `${delay}s` } : undefined}>
        <path
          d="M0 44c-14-2-16-26 4-30 2-16 24-24 38-12 8-18 40-20 50 2 18-8 40 4 34 24 16 2 18 18 2 20z"
          className={s.cloudFill}
          stroke={INK}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
        <path d="M18 30c6-4 14-4 18 2M74 20c6-4 14-2 16 4" stroke="rgba(59,43,34,.35)" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

export function treeBlobs(r: number): [number, number, number][] {
  return [
    [0, -r * 0.15, r * 0.66],
    [-r * 0.52, r * 0.22, r * 0.52],
    [r * 0.54, r * 0.24, r * 0.54],
    [-r * 0.26, -r * 0.5, r * 0.46],
    [r * 0.3, -r * 0.52, r * 0.48],
    [0, r * 0.42, r * 0.5],
  ];
}

export interface TreeSpec {
  x: number;
  base: number;
  r: number;
  colour: string;
  dark: string;
  delay?: number;
}

export const TREE_COLOURS = [
  { colour: "#8fa071", dark: "#5d7859" },
  { colour: "#d6a24a", dark: "#a1762a" },
  { colour: "#a8b07f", dark: "#6f7d55" },
  { colour: "#c46c45", dark: "#8f4429" },
];

export function Tree({ x, base, r, colour, dark, delay = 0 }: TreeSpec) {
  const top = base - r * 2.1;
  const blobs = treeBlobs(r);
  return (
    <g>
      <path
        d={`M${x - 7} ${base}c2-${r * 0.5} 0-${r * 0.9} -2-${r * 1.15}l-14-18 6-2 12 14c0-8 2-14 4-18l6 0c2 6 2 12 2 18l12-12 5 3-15 16c-2 ${r * 0.3} -3 ${r * 0.7} 0 ${r * 1.15}z`}
        fill="#6e4a33"
        stroke={INK}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <g className={s.sway} style={{ animationDelay: `${delay}s` }}>
        <g transform={`translate(${x} ${top + r})`}>
          {blobs.map(([bx, by, br], i) => (
            <circle key={`o${i}`} cx={bx} cy={by} r={br} fill={INK} stroke={INK} strokeWidth={5.5} />
          ))}
          {blobs.map(([bx, by, br], i) => (
            <circle key={`f${i}`} cx={bx} cy={by} r={br} fill={colour} />
          ))}
          {blobs.slice(0, 4).map(([bx, by, br], i) => (
            <path key={`h${i}`} d={`M${bx - br * 0.4} ${by + br * 0.35}q${br * 0.35} ${br * 0.25} ${br * 0.7} 0`} stroke={dark} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          ))}
        </g>
      </g>
    </g>
  );
}

/** Black canopy shapes, for masking window light behind trees. */
export function TreeShadow({ x, base, r }: TreeSpec) {
  const top = base - r * 2.1;
  return (
    <g transform={`translate(${x} ${top + r})`}>
      {treeBlobs(r).map(([bx, by, br], i) => (
        <circle key={i} cx={bx} cy={by} r={br + 4} />
      ))}
    </g>
  );
}

export function Lamp({ x, base = FRONT }: { x: number; base?: number }) {
  const top = base - 210;
  return (
    <g>
      <path d={`M${x - 12} ${base}h24l-4-16h-16z`} fill="#2e3b36" stroke={INK} strokeWidth={2} />
      <rect x={x - 3.5} y={top + 40} width={7} height={base - top - 54} fill="#2e3b36" stroke={INK} strokeWidth={1.5} />
      <path d={`M${x - 14} ${top + 46}h28`} stroke="#2e3b36" strokeWidth={4} strokeLinecap="round" />
      <path d={`M${x - 14} ${top + 40}l-4-34h36l-4 34z`} className={s.lampGlass} stroke={INK} strokeWidth={2.4} />
      <path d={`M${x} ${top + 6}v34M${x - 16} ${top + 23}h32`} stroke={INK} strokeWidth={1.4} />
      <path d={`M${x - 22} ${top + 6}l22-16 22 16z`} fill="#2e3b36" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={x} cy={top - 13} r={3.5} fill="#2e3b36" />
    </g>
  );
}

/** A paper tag tied to something clickable: shown on hover/focus, always on touch. */
export function Tag({ x, y, title, sub, rotate = -3, string = 26 }: { x: number; y: number; title: string; sub?: string; rotate?: number; string?: number }) {
  const w = Math.max(title.length * 14 + 40, (sub?.length ?? 0) * 8.6 + 34);
  return (
    <g transform={`translate(${x} ${y})`} className={s.tagWrap}>
      <g className={s.tag}>
        <path d={`M0 ${-string}C4 ${-string * 0.6} -4 ${-string * 0.3} 0 0`} stroke={INK} strokeWidth={1.6} fill="none" />
        <g transform={`rotate(${rotate})`}>
          <path d={`M${-w / 2 + 12} 0H${w / 2}V${sub ? 62 : 44}H${-w / 2}V12Z`} className={s.tagPaper} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <circle cx={-w / 2 + 12} cy={12} r={3.5} fill="none" stroke={INK} strokeWidth={1.6} />
          <text x={6} y={32} textAnchor="middle" style={HAND} fontSize={30} fontWeight={700} fill={INK}>
            {title}
          </text>
          {sub && (
            <text x={6} y={52} textAnchor="middle" style={HAND} fontSize={19} fill="#6e5848">
              {sub}
            </text>
          )}
        </g>
      </g>
    </g>
  );
}

/** A building or object that goes somewhere. An SVG <a>, so it's a real link. */
export function Destination({ href, label, children, onFirst, place }: { place?: string; href: string; label: string; children: ReactNode; /** Return true to handle the click some other way. */ onFirst?: () => boolean }) {
  const router = useRouter();
  const go = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if ((e.currentTarget.closest("[data-dragged]") as HTMLElement | null)?.dataset.dragged === "1") return;
    if (e.detail > 0 && onFirst?.()) return; // detail is 0 for a keyboard "click"
    router.push(href);
  };
  return (
    <a href={href} aria-label={label} className={s.hit} onClick={go} data-place={place}>
      {children}
    </a>
  );
}

/** A building that opens something in place (a plaque, a speech bubble). */
export function Clickable({ label, onActivate, children, className }: { label: string; onActivate: () => void; children: ReactNode; className?: string }) {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onActivate();
    }
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      className={`${s.hit} ${className ?? ""}`}
      onClick={(e) => {
        if ((e.currentTarget.closest("[data-dragged]") as HTMLElement | null)?.dataset.dragged === "1") return;
        onActivate();
      }}
      onKeyDown={onKey}
    >
      {children}
    </g>
  );
}
