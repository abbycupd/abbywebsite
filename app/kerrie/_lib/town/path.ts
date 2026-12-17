/**
 * Where feet can go. The street has two pavements with a road between them.
 * Walking by hand you can wander anywhere; when you tap somewhere, the route
 * goes via a zebra crossing, like your mother told you.
 */
export interface Pt {
  x: number;
  y: number;
}

export const BACK = { min: 656, max: 684, rest: 672 } as const;
export const ROAD = { min: 696, max: 786 } as const;
export const NEAR = { min: 800, max: 860, rest: 838 } as const;

export type Lane = "back" | "road" | "near";
export const laneOf = (y: number): Lane => (y < ROAD.min ? "back" : y > ROAD.max ? "near" : "road");

/** Keeps a point off the buildings and on the scene. */
export function clampPt(p: Pt, width: number): Pt {
  return { x: Math.max(30, Math.min(width - 30, p.x)), y: Math.max(BACK.min, Math.min(NEAR.max, p.y)) };
}

/** A tap in the road means "over there somewhere": settle on a pavement. */
export function settle(p: Pt, from: Pt): Pt {
  if (p.y < BACK.min) return { x: p.x, y: BACK.rest };
  if (laneOf(p.y) !== "road") return p;
  return { x: p.x, y: laneOf(from.y) === "back" ? BACK.max : NEAR.min };
}

/** The route from one spot to another, as the corners to walk between. */
export function planPath(from: Pt, to: Pt, crossings: number[]): Pt[] {
  const a = laneOf(from.y);
  const b = laneOf(to.y);
  if (a === b || a === "road" || b === "road" || !crossings.length) return [to];
  let best = crossings[0];
  let cost = Infinity;
  for (const c of crossings) {
    const d = Math.abs(from.x - c) + Math.abs(to.x - c);
    if (d < cost) {
      cost = d;
      best = c;
    }
  }
  const edge = (lane: Lane) => (lane === "back" ? BACK.max : NEAR.min);
  return [{ x: best, y: edge(a) }, { x: best, y: edge(b) }, to];
}

export function pathLength(from: Pt, path: Pt[]): number {
  let d = 0;
  let p = from;
  for (const q of path) {
    d += Math.hypot(q.x - p.x, q.y - p.y);
    p = q;
  }
  return d;
}

/** Further up the picture is further away, so a touch smaller. */
export const depth = (y: number) => 0.86 + ((y - BACK.min) / (NEAR.max - BACK.min)) * 0.2;
