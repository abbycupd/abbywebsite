/* Air hockey. The rink is upright: player 0 defends the bottom, player 1 the top. */
export const RINK = { w: 400, h: 640, goal: 148, puck: 17, mallet: 27, to: 7 };
export interface Body { x: number; y: number; vx: number; vy: number }
export interface Hockey { puck: Body; mallets: [Body, Body]; score: [number, number]; wait: number; hit: number; wall: number; held: number }

const still = (x: number, y: number): Body => ({ x, y, vx: 0, vy: 0 });
export function faceOff(to: 0 | 1 = 0, score: [number, number] = [0, 0]): Hockey {
  return { puck: still(RINK.w / 2, RINK.h / 2 + (to === 0 ? 70 : -70)), mallets: [still(RINK.w / 2, RINK.h - 90), still(RINK.w / 2, 90)], score, wait: 0.7, hit: 0, wall: 0, held: 0 };
}

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const inGoal = (x: number) => Math.abs(x - RINK.w / 2) < RINK.goal / 2 - 4;

/** Moves everything on by `dt` seconds. `want` is where each hand is. Changes `g` in place. */
export function slide(g: Hockey, want: [{ x: number; y: number }, { x: number; y: number }], dt: number): 0 | 1 | null {
  const { w, h, puck: r, mallet: m } = RINK;
  const reach = 1500 * dt;
  g.mallets.forEach((b, i) => {
    const tx = clamp(want[i].x, m, w - m);
    const ty = i === 0 ? clamp(want[i].y, h / 2 + m, h - m) : clamp(want[i].y, m, h / 2 - m);
    const dx = tx - b.x;
    const dy = ty - b.y;
    const d = Math.hypot(dx, dy);
    const f = d > reach ? reach / d : 1;
    b.vx = (dx * f) / dt;
    b.vy = (dy * f) / dt;
    b.x += dx * f;
    b.y += dy * f;
  });
  if (g.wait > 0) {
    g.wait -= dt;
    return null;
  }
  const p = g.puck;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const drag = Math.pow(0.72, dt);
  p.vx *= drag;
  p.vy *= drag;
  for (const b of g.mallets) {
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d >= r + m) continue;
    const nx = dx / d;
    const ny = dy / d;
    p.x = b.x + nx * (r + m);
    p.y = b.y + ny * (r + m);
    const into = (p.vx - b.vx) * nx + (p.vy - b.vy) * ny;
    if (into < 0) {
      p.vx -= 1.85 * into * nx;
      p.vy -= 1.85 * into * ny;
      g.hit++;
    }
  }
  if (p.x < r || p.x > w - r) {
    p.vx = (p.x < r ? 1 : -1) * Math.abs(p.vx) * 0.92;
    p.x = clamp(p.x, r, w - r);
    g.wall++;
  }
  if ((p.y < r || p.y > h - r) && !inGoal(p.x)) {
    p.vy = (p.y < r ? 1 : -1) * Math.abs(p.vy) * 0.92;
    p.y = clamp(p.y, r, h - r);
    g.wall++;
  }
  // The seven-second rule: dawdle with it in your half and it goes across.
  const crossed = (p.y - p.vy * dt - h / 2) * (p.y - h / 2) < 0;
  g.held = crossed ? 0 : g.held + dt;
  if (g.held > 7) {
    Object.assign(g, { puck: faceOff(p.y > h / 2 ? 1 : 0).puck, wait: 0.5, held: 0 });
    return null;
  }
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 1250) {
    p.vx *= 1250 / speed;
    p.vy *= 1250 / speed;
  }
  if (p.y < -r || p.y > h + r) {
    const who: 0 | 1 = p.y < 0 ? 0 : 1;
    const score: [number, number] = [...g.score];
    score[who]++;
    Object.assign(g, faceOff((1 - who) as 0 | 1, score), { mallets: g.mallets });
    return who;
  }
  return null;
}

export type HockeySkill = "gentle" | "fair" | "fierce";
const PACE = { gentle: 260, fair: 420, fierce: 680 };
/** Where the machine would like its mallet to be next. It only has so much speed. */
export function machine(g: Hockey, skill: HockeySkill, dt: number): { x: number; y: number } {
  const me = g.mallets[1];
  const p = g.puck;
  let x = RINK.w / 2 + (p.x - RINK.w / 2) * 0.5;
  let y = 84;
  if (p.y < RINK.h / 2) {
    const ahead = skill === "gentle" ? 0 : 0.12;
    x = p.x + p.vx * ahead;
    // get behind it, then go through it; never knock it into our own goal
    const behind = me.y < p.y - 14;
    y = behind ? p.y + (Math.abs(me.x - p.x) < 34 ? 16 : -44) : Math.max(RINK.mallet, p.y - 60);
    if (!behind && Math.abs(me.x - p.x) < 40) x = p.x + (me.x < p.x ? -52 : 52);
  } else if (p.vy < -60) x = clamp(p.x + p.vx * ((p.y - 90) / -p.vy), 70, RINK.w - 70);
  const dx = x - me.x;
  const dy = y - me.y;
  const d = Math.hypot(dx, dy);
  const f = Math.min(1, (PACE[skill] * dt) / (d || 1));
  return { x: me.x + dx * f, y: me.y + dy * f };
}
