"use client";

import { memo, useRef } from "react";
import b from "./board.module.css";
import { noPan, type View } from "../../_lib/use-pan-zoom";
import { NOTE_COLOURS, type Quote } from "../../_lib/types";

const HEX = Object.fromEntries(NOTE_COLOURS.map((c) => [c.id, c.hex]));

/** A thumbnail of the whole board. Click or drag on it to jump around. */
export const Minimap = memo(function Minimap({
  world,
  quotes,
  view,
  viewport,
  onJump,
}: {
  world: { w: number; h: number };
  quotes: Quote[];
  view: View;
  viewport: { w: number; h: number };
  onJump: (x: number, y: number) => void;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const width = 170;
  const height = Math.min(150, Math.round((width * world.h) / world.w));
  const k = Math.min(width / world.w, height / world.h);

  const jump = (clientX: number, clientY: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    onJump((clientX - r.left) / k, (clientY - r.top) / k);
  };

  return (
    <svg
      ref={ref}
      {...noPan}
      className={b.minimap}
      width={world.w * k}
      height={world.h * k}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        jump(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.buttons) jump(e.clientX, e.clientY);
      }}
    >
      {quotes.map((q) => (
        <rect key={q.id} x={q.x * k} y={q.y * k} width={Math.max(2, 220 * k)} height={Math.max(2, 200 * k)} fill={HEX[q.colour]} stroke="rgba(59,43,34,.5)" strokeWidth={0.5} />
      ))}
      <rect
        x={(-view.x / view.scale) * k}
        y={(-view.y / view.scale) * k}
        width={(viewport.w / view.scale) * k}
        height={(viewport.h / view.scale) * k}
        fill="rgba(251,246,236,.25)"
        stroke="#3b2b22"
        strokeWidth={1.5}
        rx={2}
      />
    </svg>
  );
});
