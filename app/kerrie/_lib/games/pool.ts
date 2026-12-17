/*
 * Pub pool: reds, yellows and the black on a small blue table. Deterministic
 * (fixed steps, no trigonometry), so a shot can be posted and watched again.
 * Pure rules: no React, no storage.
 */
export const TABLE = { w: 800, h: 400, r: 11 };
/** Ball 0 is the cue ball, 1–7 red, 8 black, 9–15 yellow. */
export type Colour = "red" | "yellow";
export const colourOf = (n: number): "cue" | "black" | Colour => (n === 0 ? "cue" : n === 8 ? "black" : n < 8 ? "red" : "yellow");
export const POCKETS: { x: number; y: number; r: number; mouth: number }[] = [
  { x: -4, y: -4, r: 25, mouth: 36 },
  { x: 400, y: -11, r: 21, mouth: 27 },
  { x: 804, y: -4, r: 25, mouth: 36 },
  { x: -4, y: 404, r: 25, mouth: 36 },
  { x: 400, y: 411, r: 21, mouth: 27 },
  { x: 804, y: 404, r: 25, mouth: 36 },
];
export type Spot = [number, number] | 0; // 0: potted
export interface Shot { dx: number; dy: number; power: number; spin: -1 | 0 | 1 } // direction (a unit vector), 0..1, screw/stun/follow

export interface Frame {
  balls: Spot[];
  turn: 0 | 1;
  /** What player 0 is on; player 1 is on the other. "" until somebody pots one. */
  on: "" | Colour;
  inHand: boolean;
  winner: 0 | 1 | null;
  shots: number;
  say: string;
  /** The last shot, to watch again: where everything was, and what was played. */
  last: { balls: Spot[]; shot: Shot } | null;
}

const round = (n: number) => Math.round(n * 100) / 100;

export function rack(first: 0 | 1 = 0): Frame {
  const balls: Spot[] = Array(16).fill(0);
  balls[0] = [200, 200];
  // red and yellow alternate, black in the middle of the third row
  const order = [1, 9, 2, 10, 8, 3, 4, 11, 5, 12, 13, 6, 14, 7, 15];
  let i = 0;
  for (let row = 0; row < 5; row++)
    for (let c = 0; c <= row; c++) balls[order[i++]] = [round(580 + row * 19.4), round(200 + (c - row / 2) * 22.5)];
  return { balls, turn: first, on: "", inHand: false, winner: null, shots: 0, say: "", last: null };
}

export interface Rolling {
  x: number[];
  y: number[];
  vx: number[];
  vy: number[];
  in: boolean[];
  first: number; // the first ball the cue ball touched, or -1
  potted: number[];
  spin: number;
  clicks: number;
  still: boolean;
}

export const TOP_SPEED = 1350;
export const DT = 1 / 240;
const SLOW = 190;

export function strike(balls: Spot[], s: Shot): Rolling {
  const speed = 90 + s.power * (TOP_SPEED - 90);
  return {
    x: balls.map((b) => (b ? b[0] : -100)),
    y: balls.map((b) => (b ? b[1] : -100)),
    vx: balls.map((_, i) => (i ? 0 : s.dx * speed)),
    vy: balls.map((_, i) => (i ? 0 : s.dy * speed)),
    in: balls.map((b) => !!b),
    first: -1,
    potted: [],
    spin: s.spin,
    clicks: 0,
    still: false,
  };
}

/** One fixed step. Changes `t` in place. */
export function roll(t: Rolling): void {
  const { w, h, r } = TABLE;
  let moving = false;
  for (let i = 0; i < 16; i++) {
    if (!t.in[i]) continue;
    const v = Math.sqrt(t.vx[i] * t.vx[i] + t.vy[i] * t.vy[i]);
    if (v <= SLOW * DT) {
      t.vx[i] = t.vy[i] = 0;
      continue;
    }
    moving = true;
    const f = (v - (SLOW + v * 0.28) * DT) / v;
    t.vx[i] *= f;
    t.vy[i] *= f;
    t.x[i] += t.vx[i] * DT;
    t.y[i] += t.vy[i] * DT;
  }
  for (let i = 0; i < 16; i++) {
    if (!t.in[i]) continue;
    for (let j = i + 1; j < 16; j++) {
      if (!t.in[j]) continue;
      const dx = t.x[j] - t.x[i];
      const dy = t.y[j] - t.y[i];
      const d2 = dx * dx + dy * dy;
      if (d2 >= 4 * r * r || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const push = (2 * r - d) / 2;
      t.x[i] -= nx * push;
      t.y[i] -= ny * push;
      t.x[j] += nx * push;
      t.y[j] += ny * push;
      const into = (t.vx[i] - t.vx[j]) * nx + (t.vy[i] - t.vy[j]) * ny;
      if (into <= 0) continue;
      const k = into * 0.975;
      const wasX = t.vx[i];
      const wasY = t.vy[i];
      t.vx[i] -= k * nx;
      t.vy[i] -= k * ny;
      t.vx[j] += k * nx;
      t.vy[j] += k * ny;
      t.clicks++;
      if (i === 0 && t.first < 0) {
        t.first = j;
        t.vx[0] += wasX * 0.3 * t.spin;
        t.vy[0] += wasY * 0.3 * t.spin;
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    if (!t.in[i]) continue;
    let mouth = false;
    for (const p of POCKETS) {
      const dx = t.x[i] - p.x;
      const dy = t.y[i] - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < p.r * p.r) {
        t.in[i] = false;
        break;
      }
      if (d2 < p.mouth * p.mouth) mouth = true;
    }
    const gone = t.x[i] < 0 || t.y[i] < 0 || t.x[i] > w || t.y[i] > h; // over the lip
    if (!t.in[i] || gone) {
      t.in[i] = false;
      t.vx[i] = t.vy[i] = 0;
      t.potted.push(i);
      continue;
    }
    if (mouth) continue;
    if ((t.x[i] < r && t.vx[i] < 0) || (t.x[i] > w - r && t.vx[i] > 0)) {
      t.vx[i] *= -0.8;
      t.clicks++;
    }
    if ((t.y[i] < r && t.vy[i] < 0) || (t.y[i] > h - r && t.vy[i] > 0)) {
      t.vy[i] *= -0.8;
      t.clicks++;
    }
    if (t.x[i] < r) t.x[i] = r;
    if (t.x[i] > w - r) t.x[i] = w - r;
    if (t.y[i] < r) t.y[i] = r;
    if (t.y[i] > h - r) t.y[i] = h - r;
  }
  t.still = !moving;
}

/** Rolls a shot all the way to the end. */
export function play(balls: Spot[], s: Shot): Rolling {
  const t = strike(balls, s);
  for (let n = 0; n < 240 * 25 && !t.still; n++) roll(t);
  return t;
}

const spots = (t: Rolling): Spot[] => t.x.map((x, i) => (t.in[i] ? [round(x), round(t.y[i])] : 0));
const left = (balls: Spot[], c: Colour) => balls.filter((b, i) => b && colourOf(i) === c).length;
const other = (c: Colour): Colour => (c === "red" ? "yellow" : "red");
/** What a player is aiming at: a colour, the black, or anything (open table). */
export function aimOf(f: Frame, who: 0 | 1): "" | Colour | "black" {
  if (!f.on) return "";
  const c = who === 0 ? f.on : other(f.on);
  return left(f.balls, c) ? c : "black";
}

/** Is there room to put the cue ball here? */
export function roomAt(balls: Spot[], x: number, y: number): boolean {
  const { w, h, r } = TABLE;
  if (x < r || y < r || x > w - r || y > h - r) return false;
  if (POCKETS.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < (p.r + r) ** 2)) return false;
  return balls.every((b, i) => i === 0 || !b || (b[0] - x) ** 2 + (b[1] - y) ** 2 > 4 * r * r + 2);
}
function respot(balls: Spot[]): [number, number] {
  for (let x = 200; x > 20; x -= 12) for (let d = 0; d < 180; d += 12) for (const s of [1, -1]) if (roomAt(balls, x, 200 + d * s)) return [x, 200 + d * s];
  return [200, 200];
}

/** The referee. Turns a finished shot into the next state of the frame. */
export function judge(f: Frame, shot: Shot, t: Rolling): Frame {
  const me = f.turn;
  const them = (1 - me) as 0 | 1;
  const aim = aimOf(f, me);
  const balls = spots(t);
  const hit = t.first < 0 ? "" : colourOf(t.first);
  const inOff = t.potted.includes(0);
  const foul = inOff ? "In-off." : !hit ? "Missed everything." : hit === "black" && aim !== "black" ? "Hit the black first." : aim && hit !== aim ? `Hit a ${hit} first.` : "";
  const next: Frame = { ...f, balls, shots: f.shots + 1, inHand: false, say: "", last: { balls: f.balls, shot } };
  if (inOff) balls[0] = respot(balls);

  if (t.potted.includes(8)) {
    // the black counts only with your own colour already cleared
    const good = aim === "black" && !foul;
    return { ...next, winner: good ? me : them, say: good ? "Black's down. That's the frame." : `${foul || "Black went early."} That's the frame.` };
  }
  const colours = t.potted.map(colourOf).filter((c): c is Colour => c === "red" || c === "yellow");
  if (foul) return { ...next, turn: them, inHand: true, say: `${foul} Ball in hand.` };
  if (!f.on && colours.length) {
    const mine = colours[0];
    next.on = me === 0 ? mine : other(mine);
    return { ...next, say: `On ${mine}s.` };
  }
  const kept = colours.some((c) => c === aim);
  return kept ? { ...next, say: colours.length > 1 ? "Two in one go." : "Nice. Again." } : { ...next, turn: them, say: colours.length ? "Wrong colour, though." : "" };
}

/* ───────── on your own: clear the table, any order, black last ───────── */

/** Points for a solo frame: ten a ball, a run bonus, and a little off for fouls. */
export interface Solo { balls: Spot[]; inHand: boolean; score: number; run: number; shots: number; lives: number; over: boolean; say: string }
export const soloStart = (): Solo => ({ balls: rack().balls, inHand: false, score: 0, run: 0, shots: 0, lives: 5, over: false, say: "" });
export function soloJudge(s: Solo, t: Rolling): Solo {
  const balls = spots(t);
  const inOff = t.potted.includes(0);
  const coloured = t.potted.filter((n) => n !== 0 && n !== 8).length;
  const black = t.potted.includes(8);
  const remaining = balls.some((b, i) => b && i !== 0 && i !== 8);
  if (inOff) balls[0] = respot(balls);
  const n: Solo = { ...s, balls, shots: s.shots + 1, inHand: inOff, say: "" };
  if (black) {
    if (remaining || inOff) return { ...n, over: true, say: "Black went early. Rack them up again?" };
    return { ...n, over: true, score: s.score + 50 + s.lives * 20, say: "Cleared the table." };
  }
  if (coloured && !inOff) {
    let score = s.score;
    for (let i = 0; i < coloured; i++) score += 10 + 5 * Math.min(6, s.run + i);
    return { ...n, score, run: s.run + coloured, say: coloured > 1 ? "Two in one go." : s.run ? `That's ${s.run + 1} on the trot.` : "Potted." };
  }
  const lives = s.lives - 1;
  return { ...n, run: 0, lives, over: lives <= 0, say: lives <= 0 ? "That's your lot." : inOff ? "In-off. Ball in hand." : "Missed." };
}

/* ───────── posting it ───────── */
export const packFrame = (f: Frame): string => JSON.stringify(f);
export function openFrame(json: string): Frame | null {
  try {
    const f = JSON.parse(json) as Frame;
    const ok = Array.isArray(f.balls) && f.balls.length === 16 && f.balls.every((b) => b === 0 || (Array.isArray(b) && b.length === 2 && b.every((n) => Number.isFinite(n))));
    return ok ? f : null;
  } catch {
    return null;
  }
}
