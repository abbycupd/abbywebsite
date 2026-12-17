import type { Person } from "../types";
import { BACK, NEAR, clampPt, laneOf, planPath, settle, type Pt } from "./path";

/*
 * The little people, the dog and the buses. Plain state and arithmetic, no
 * React and no DOM: the view calls `tick` each frame and copies positions
 * onto the drawing. Each character has a `driver`:
 *
 *   "lead"    moved by the keyboard or a tap, on this device
 *   "follow"  tags along behind the lead
 *   "away"    not in town
 *
 * Live multiplayer later means one more driver, "remote", whose positions
 * arrive from the other person's device (see `applyRemote`). Until that
 * exists, nobody is ever shown as here when they aren't.
 */

export type Driver = "lead" | "follow" | "remote" | "away";
export type Action = "none" | "coffee" | "cookie" | "sit" | "wave";
export type Facing = "left" | "right" | "up" | "down";

export interface Walker extends Pt {
  id: Person;
  driver: Driver;
  facing: Facing;
  moving: boolean;
  action: Action;
  actionUntil: number;
  path: Pt[];
  onArrive: (() => void) | null;
  aboard: string | null; // bus id
  /** Height above the ground (a bench seat). */
  lift: number;
}

export interface Dog extends Pt {
  facing: "left" | "right";
  pose: "walk" | "stand" | "sit" | "lie" | "sleep" | "play";
  until: number;
  target: Pt | null;
  aboard: string | null;
}

/** One tennis ball. `h` is its height off the ground. */
export interface Ball extends Pt {
  phase: "none" | "air" | "ground" | "mouth" | "dropped";
  h: number;
  from: Pt;
  to: Pt;
  at: number;
}
const FLIGHT = 950;

export interface Stop {
  id: string;
  name: string;
  x: number;
}

export interface BusRoute {
  id: "town" | "coach";
  stops: Stop[];
}

export interface Bus {
  id: "town" | "coach";
  x: number; // centre
  dir: 1 | -1;
  speed: number;
  halt: number; // stopped until this time
  doors: boolean;
  next: string; // what the destination blind says
  called: string[]; // stop ids already served this run
  yielding: boolean;
}

export type TripPhase = "to-stop" | "waiting" | "boarding" | "riding" | "off";
export interface Trip {
  bus: Bus["id"];
  from: Stop;
  to: Stop;
  phase: TripPhase;
  at: number; // when this phase began
}

export interface World {
  width: number;
  crossings: number[];
  benches: number[];
  doors: { id: string; x: number; treat: "coffee" | "cookie" | null }[];
  routes: BusRoute[];
}

export const WALK = 215; // units a second
const BUS_SPEED = 210;
const RIDE_SPEED = 1050;
const BUS_HALF = 125;
export const busBase = (dir: 1 | -1) => (dir === 1 ? 736 : 780); // far lane goes right, near lane left: we drive on the left

const TRAIL_STEP = 8;

export class TownEngine {
  world: World;
  people: Record<Person, Walker>;
  dog: Dog;
  buses: Bus[];
  trip: Trip | null = null;
  ball: Ball = { phase: "none", x: 0, y: 0, h: 0, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, at: 0 };
  /** Balls brought back since we came out. */
  fetched = 0;
  lead: Person = "abby";
  together = true;
  held = new Set<"left" | "right" | "up" | "down">();
  /** The part of the street on screen, so errands can happen off it. */
  view = { left: 0, right: 1600 };
  now = 0;
  private trail: Pt[] = [];
  private idleSince = 0;
  private treated = false;
  random: () => number = Math.random;
  /** Reduced motion: no traffic, no pottering, and the bus simply arrives. */
  calm = false;

  constructor(world: World, start: Pt = { x: 420, y: NEAR.rest }) {
    this.world = world;
    const walker = (id: Person, dx: number): Walker => ({ id, x: start.x + dx, y: start.y, driver: "away", facing: "right", moving: false, action: "none", actionUntil: 0, path: [], onArrive: null, aboard: null, lift: 0 });
    this.people = { abby: walker("abby", 0), kerrie: walker("kerrie", -56) };
    this.dog = { x: start.x - 120, y: start.y + 8, facing: "right", pose: "stand", until: 0, target: null, aboard: null };
    this.buses = [
      { id: "town", x: world.width * 0.35, dir: -1, speed: 0, halt: 0, doors: false, next: "", called: [], yielding: false },
      { id: "coach", x: -900, dir: 1, speed: 0, halt: 0, doors: false, next: "", called: [], yielding: false },
    ];
    this.cast("abby", true);
  }

  get leader(): Walker {
    return this.people[this.lead];
  }
  get follower(): Walker {
    return this.people[this.lead === "abby" ? "kerrie" : "abby"];
  }
  get riding(): boolean {
    return !!this.trip && this.trip.phase === "riding";
  }

  /** Who is out. One of us, or both together. */
  cast(lead: Person, together: boolean) {
    const was = this.leader;
    const wasOut = was.driver !== "away";
    this.lead = lead;
    this.together = together;
    const l = this.leader;
    const f = this.follower;
    if (wasOut && l.driver === "away") Object.assign(l, { x: was.x, y: was.y, facing: was.facing });
    if (together && f.driver === "away") Object.assign(f, { x: l.x - 50, y: l.y });
    l.driver = "lead";
    f.driver = together ? "follow" : "away";
    l.path = [];
    f.path = [];
    l.onArrive = null;
    this.trail = [];
  }

  /** Puts everybody at a spot at once (arriving back from a building). */
  place(p: Pt) {
    const q = clampPt(p, this.world.width);
    const l = this.leader;
    Object.assign(l, { x: q.x, y: q.y, path: [], onArrive: null, moving: false, facing: "down", action: "none", lift: 0, aboard: null });
    Object.assign(this.follower, { x: q.x - 52, y: q.y + 4, path: [], moving: false, facing: "down", action: "none", lift: 0, aboard: null });
    Object.assign(this.dog, { x: q.x + 74, y: q.y + 10, pose: "stand", target: null, until: this.now + 1500, aboard: null });
    this.trail = [];
    this.ball.phase = "none";
    this.trip = null;
    this.idleSince = this.now;
  }

  walkTo(target: Pt, onArrive?: () => void) {
    if (this.trip && this.trip.phase !== "to-stop") return;
    const l = this.leader;
    const to = clampPt(settle(target, l), this.world.width);
    this.stand();
    l.path = planPath(l, to, this.world.crossings);
    l.onArrive = onArrive ?? null;
  }

  /** Something other than walking. Sitting finds the nearest bench first. */
  act(action: Action) {
    if (this.trip) return;
    const l = this.leader;
    if (action === "sit") {
      const bench = this.world.benches.reduce<number | null>((best, b) => (Math.abs(b - l.x) < 700 && (best === null || Math.abs(b - l.x) < Math.abs(best - l.x)) ? b : best), null);
      if (bench !== null) {
        this.walkTo({ x: bench - 24, y: NEAR.min + 12 }, () => this.settleDown(22));
        return;
      }
      this.settleDown(0);
      return;
    }
    this.start(action, 7000);
  }

  private settleDown(lift: number) {
    const l = this.leader;
    const f = this.follower;
    l.facing = "down";
    if (f.driver === "follow") Object.assign(f, { x: l.x + 48, y: l.y, path: [], facing: "down", moving: false });
    this.start("sit", Infinity);
    l.lift = lift;
    f.lift = f.driver === "follow" ? lift : 0;
  }

  private start(action: Action, ms: number) {
    for (const w of [this.leader, this.follower]) {
      if (w.driver === "away") continue;
      w.path = [];
      w.moving = false;
      w.action = action;
      w.actionUntil = this.now + ms;
      w.lift = 0;
    }
  }

  private stand() {
    for (const w of [this.leader, this.follower]) {
      w.action = "none";
      w.lift = 0;
    }
  }

  /** Lob the ball down the street, whichever way the thrower is facing. */
  throwBall(): boolean {
    const l = this.leader;
    const d = this.dog;
    if (this.trip || l.aboard || (this.ball.phase !== "none" && this.ball.phase !== "dropped")) return false;
    this.stand();
    const lane = laneOf(l.y) === "back" ? BACK : NEAR;
    const way = l.facing === "left" ? -1 : 1;
    const far = 250 + this.random() * 210;
    const to = clampPt({ x: l.x + way * far, y: lane.min + 4 + this.random() * (lane.max - lane.min - 6) }, this.world.width);
    if (Math.abs(to.x - l.x) < 160) to.x = l.x - way * far; // the end of the world: throw it the other way
    this.ball = { phase: "air", x: l.x, y: l.y, h: 60, from: { x: l.x, y: l.y }, to, at: this.now };
    l.facing = to.x > l.x ? "right" : "left";
    Object.assign(d, { target: null, pose: "walk", until: 0 });
    if (this.calm) this.ball = { ...this.ball, phase: "ground", ...to, h: 0 };
    return true;
  }

  /** The dog's whole attention. Returns true while there's a ball in it. */
  private tickFetch(dt: number): boolean {
    const b = this.ball;
    const d = this.dog;
    const l = this.leader;
    if (b.phase === "none") return false;
    if (b.phase === "dropped") {
      const bored = l.moving || this.now - b.at > 9000;
      if (!bored) return true;
      b.phase = "none";
      d.pose = "stand";
      d.until = this.now + 800;
      return false;
    }
    if (b.phase === "air") {
      const t = Math.min(1, (this.now - b.at) / FLIGHT);
      b.x = b.from.x + (b.to.x - b.from.x) * t;
      b.y = b.from.y + (b.to.y - b.from.y) * t;
      b.h = 60 * (1 - t) + 4 * 130 * t * (1 - t);
      if (t === 1) Object.assign(b, { phase: "ground", h: 0 });
    }
    const goal = b.phase === "mouth" ? { x: l.x + (d.x < l.x ? -52 : 52), y: Math.min(l.y + 6, (laneOf(l.y) === "back" ? BACK : NEAR).max) } : b.to;
    const dx = goal.x - d.x;
    const dy = goal.y - d.y;
    const dist = Math.hypot(dx, dy);
    const step = (b.phase === "mouth" ? 300 : 390) * dt;
    d.pose = dist > 1 ? "walk" : "stand";
    if (Math.abs(dx) > 2) d.facing = dx > 0 ? "right" : "left";
    if (dist > step) {
      d.x += (dx / dist) * step;
      d.y += (dy / dist) * step;
    } else {
      d.x = goal.x;
      d.y = goal.y;
      if (b.phase === "ground") b.phase = "mouth";
      else if (b.phase === "mouth") {
        d.facing = l.x > d.x ? "right" : "left";
        d.pose = "play";
        Object.assign(b, { phase: "dropped", at: this.now, h: 0, x: d.x + (d.facing === "right" ? 34 : -34), y: d.y + 2 });
        this.fetched++;
        this.idleSince = this.now;
      }
    }
    if (b.phase === "mouth") Object.assign(b, { x: d.x + (d.facing === "right" ? 38 : -38), y: d.y + 1, h: 34 });
    return true;
  }

  /** The door the lead is standing at, if any. */
  nearDoor(): string | null {
    const l = this.leader;
    if (l.aboard || laneOf(l.y) !== "back") return null;
    let best: string | null = null;
    let d = 78;
    for (const door of this.world.doors) {
      const k = Math.abs(door.x - l.x);
      if (k < d) {
        d = k;
        best = door.id;
      }
    }
    return best;
  }

  /* ───────────── buses ───────────── */

  nearStop(): Stop | null {
    const l = this.leader;
    if (l.aboard) return null;
    for (const r of this.world.routes) for (const s of r.stops) if (Math.abs(s.x - l.x) < 70 && laneOf(l.y) !== "road") return s;
    return null;
  }

  /** Catch a bus. Walks to the right side of the road first. */
  ride(busId: Bus["id"], fromId: string, toId: string): boolean {
    const route = this.world.routes.find((r) => r.id === busId);
    const from = route?.stops.find((s) => s.id === fromId);
    const to = route?.stops.find((s) => s.id === toId);
    if (!from || !to || from === to || (this.trip && this.trip.phase !== "to-stop")) return false;
    this.trip = null;
    if (this.calm) {
      this.place({ x: to.x, y: NEAR.rest });
      return true;
    }
    const dir = to.x > from.x ? 1 : -1;
    this.walkTo({ x: from.x - 40, y: dir === 1 ? BACK.max - 4 : NEAR.min + 6 }, () => {
      if (this.trip) Object.assign(this.trip, { phase: "waiting", at: this.now });
    });
    this.trip = { bus: busId, from, to, phase: "to-stop", at: this.now };
    return true;
  }

  cancelTrip() {
    if (this.trip?.phase === "to-stop" || this.trip?.phase === "waiting") this.trip = null;
  }

  private tickTrip() {
    const t = this.trip;
    if (!t) return;
    const bus = this.buses.find((b) => b.id === t.bus)!;
    const dir = t.to.x > t.from.x ? 1 : -1;
    const since = this.now - t.at;
    const party = [this.leader, this.follower].filter((w) => w.driver !== "away");
    if (t.phase === "waiting") {
      const onScreen = bus.x > this.view.left - 200 && bus.x < this.view.right + 200;
      const coming = bus.dir === dir && (t.from.x - bus.x) * dir > 0;
      // Off screen and no use to us: have it turn up shortly. (Dispatch is very good here.)
      if (!onScreen && (!coming || Math.abs(bus.x - t.from.x) > 1500)) {
        bus.dir = dir;
        bus.x = dir === 1 ? Math.min(t.from.x - 500, this.view.left - 320) : Math.max(t.from.x + 500, this.view.right + 320);
        bus.called = [];
      }
      if (bus.dir === dir && Math.abs(bus.x - t.from.x) < 4 && bus.halt > this.now) {
        Object.assign(t, { phase: "boarding", at: this.now });
        bus.halt = this.now + 2600;
        for (const w of party) w.path = [{ x: t.from.x - dir * 10, y: w.y }];
      }
    } else if (t.phase === "boarding") {
      bus.halt = Math.max(bus.halt, this.now + 400);
      party.forEach((w, i) => {
        if (since > 900 + i * 450) Object.assign(w, { aboard: bus.id, path: [], moving: false });
      });
      if (since > 1900) this.dog.aboard = bus.id;
      if (since > 2400) {
        Object.assign(t, { phase: "riding", at: this.now });
        for (const w of party) w.x = bus.x;
        this.dog.x = bus.x;
        bus.halt = 0;
        bus.doors = false;
      }
    } else if (t.phase === "riding") {
      for (const w of party) w.x = bus.x;
      this.dog.x = bus.x;
      if (Math.abs(bus.x - t.to.x) < 2 && bus.halt > this.now) Object.assign(t, { phase: "off", at: this.now });
    } else if (t.phase === "off") {
      bus.halt = Math.max(bus.halt, this.now + 300);
      const y = dir === 1 ? BACK.max - 6 : NEAR.min + 8;
      party.forEach((w, i) => {
        if (w.aboard && since > 500 + i * 450) Object.assign(w, { aboard: null, x: t.to.x + i * 46, y, facing: "down" });
      });
      if (since > 1500 && this.dog.aboard) Object.assign(this.dog, { aboard: null, x: t.to.x + 110, y: y + 6, pose: "stand", until: this.now + 900, target: null });
      if (since > 1900) {
        this.trip = null;
        this.trail = [];
        this.idleSince = this.now;
      }
    }
  }

  private tickBus(b: Bus, dt: number) {
    const route = this.world.routes.find((r) => r.id === b.id)!;
    const t = this.trip?.bus === b.id ? this.trip : null;
    if (b.halt > this.now) {
      b.speed = 0;
      b.doors = true;
      return;
    }
    b.doors = false;
    const ahead = route.stops.filter((s) => (s.x - b.x) * b.dir > 1 && !b.called.includes(s.id)).sort((p, q) => (p.x - q.x) * b.dir);
    const target = t?.phase === "riding" ? t.to : t?.phase === "waiting" && b.dir === (t.to.x > t.from.x ? 1 : -1) && (t.from.x - b.x) * b.dir > 0 ? t.from : ahead[0];
    const end = b.dir === 1 ? route.stops[route.stops.length - 1] : route.stops[0];
    b.next = t?.phase === "riding" || t?.phase === "boarding" ? t.to.name : end?.name ?? "";

    // Anybody in the road gets waved across.
    const nose = b.x + b.dir * BUS_HALF;
    const walkers = [...Object.values(this.people).filter((w) => w.driver !== "away" && !w.aboard), ...(this.dog.aboard ? [] : [this.dog])];
    b.yielding = walkers.some((w) => laneOf(w.y) === "road" && (w.x - nose) * b.dir > -20 && (w.x - nose) * b.dir < 170);
    let want = b.yielding ? 0 : t?.phase === "riding" ? RIDE_SPEED : t?.phase === "waiting" && !target ? RIDE_SPEED : t?.phase === "waiting" ? BUS_SPEED * 2 : BUS_SPEED;
    const gap = target ? (target.x - b.x) * b.dir : Infinity;
    if (!b.yielding && gap < Infinity) want = Math.min(want, Math.max(40, Math.sqrt(2 * 900 * Math.max(0, gap))));
    const rate = want > b.speed ? 420 : b.yielding ? 1600 : 1400;
    b.speed += Math.max(-rate * dt, Math.min(rate * dt, want - b.speed));
    const step = b.speed * dt;
    if (target && step >= gap) {
      b.x = target.x;
      b.speed = 0;
      b.halt = this.now + 3200;
      b.called.push(target.id);
      return;
    }
    b.x += b.dir * step;
    if (b.dir === 1 && b.x > this.world.width + 420) Object.assign(b, { dir: -1, called: [] });
    else if (b.dir === -1 && b.x < -420) Object.assign(b, { dir: 1, called: [] });
  }

  /* ───────────── everyone on foot ───────────── */

  private face(w: Walker, dx: number, dy: number) {
    w.facing = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
  }

  /** Moves along a path; returns true on reaching the end of it. */
  private follow(w: Walker, speed: number, dt: number): boolean {
    let left = speed * dt;
    while (w.path.length && left > 0) {
      const p = w.path[0];
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.5) this.face(w, dx, dy);
      if (d <= left) {
        w.x = p.x;
        w.y = p.y;
        left -= d;
        w.path.shift();
        if (!w.path.length) return true;
      } else {
        w.x += (dx / d) * left;
        w.y += (dy / d) * left;
        left = 0;
      }
    }
    return false;
  }

  private tickLead(dt: number) {
    const l = this.leader;
    if (l.aboard) return;
    const kx = Number(this.held.has("right")) - Number(this.held.has("left"));
    const ky = Number(this.held.has("down")) - Number(this.held.has("up"));
    const free = !this.trip || this.trip.phase === "to-stop" || this.trip.phase === "waiting";
    if ((kx || ky) && free) {
      if (this.trip) this.trip = null; // wandered off
      this.stand();
      l.path = [];
      l.onArrive = null;
      const n = Math.hypot(kx, ky);
      const p = clampPt({ x: l.x + (kx / n) * WALK * dt, y: l.y + (ky / n) * WALK * 0.72 * dt }, this.world.width);
      this.face(l, kx, ky);
      l.moving = Math.abs(p.x - l.x) + Math.abs(p.y - l.y) > 0.01;
      l.x = p.x;
      l.y = p.y;
    } else if (l.path.length) {
      l.moving = true;
      if (this.follow(l, WALK * (this.trip ? 1.35 : 1.15), dt)) {
        l.moving = false;
        const done = l.onArrive;
        l.onArrive = null;
        done?.();
      }
    } else l.moving = false;

    if (l.moving) {
      this.idleSince = this.now;
      this.treated = false;
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - l.x, last.y - l.y) >= TRAIL_STEP) this.trail.push({ x: l.x, y: l.y });
      if (this.trail.length > 80) this.trail.shift();
    } else if (!this.trip && !this.treated && l.action === "none" && this.now - this.idleSince > 5500) {
      // Loitering outside somewhere that does coffee has consequences.
      const door = this.world.doors.find((d) => d.treat && Math.abs(d.x - l.x) < 90);
      if (door?.treat && laneOf(l.y) === "back") {
        this.start(door.treat, 7000);
        this.treated = true;
      }
    }
  }

  private behind(dist: number): Pt | null {
    const i = this.trail.length - 1 - Math.round(dist / TRAIL_STEP);
    return i >= 0 ? this.trail[i] : null;
  }

  private tickFollower(dt: number) {
    const l = this.leader;
    const f = this.follower;
    if (f.driver !== "follow" || f.aboard || f.action === "sit") return;
    if (this.trip && this.trip.phase === "boarding") {
      f.moving = f.path.length > 0;
      if (this.follow(f, WALK, dt)) f.moving = false;
      return;
    }
    const gap = Math.hypot(l.x - f.x, l.y - f.y);
    if (gap > 900) Object.assign(f, { x: l.x - 60, y: l.y });
    const target = l.moving ? this.behind(54) : null;
    if (target) f.path = [target];
    else if (!l.moving && !f.path.length && (gap > 66 || gap < 38)) {
      // Come and stand beside, on whichever side is nearer.
      const side = f.x <= l.x ? -50 : 50;
      f.path = planPath(f, clampPt({ x: l.x + side, y: l.y + 3 }, this.world.width), this.world.crossings);
    }
    if (f.path.length) {
      f.moving = true;
      const hurry = gap > 120 ? 1.7 : l.moving ? 1.16 : 0.8;
      if (this.follow(f, WALK * hurry, dt)) {
        f.moving = l.moving;
        if (!l.moving && l.action === "none") f.facing = l.x > f.x ? "right" : "left";
      }
    } else f.moving = false;
  }

  private tickDog(dt: number) {
    const d = this.dog;
    if (d.aboard || this.tickFetch(dt)) return;
    const l = this.leader;
    const gap = Math.hypot(l.x - d.x, l.y - d.y);
    if (gap > 1100 && !l.aboard) Object.assign(d, { x: l.x - 160, y: l.y + 8, target: null, pose: "stand" });
    const chase = l.moving || gap > 260;
    const settled = d.pose === "sit" || d.pose === "lie" || d.pose === "sleep" || d.pose === "play";
    if (chase && !settled) {
      const p = this.behind(this.together ? 124 : 78);
      d.target = p ?? { x: l.x - 70, y: l.y + 6 };
      d.pose = "walk";
    } else if (chase && (d.pose !== "sit" || this.now > d.until - 1200)) d.pose = "stand";
    else if (!d.target && this.now > d.until && !this.calm) {
      // Nobody's going anywhere: potter about, then have a sit.
      const waited = this.now - this.idleSince;
      const r = this.random();
      if (d.pose === "lie" && waited > 30000 && r < 0.6) {
        d.pose = "sleep";
        d.until = this.now + 14000 + this.random() * 16000;
      } else if (waited > 16000 && r < 0.35) {
        d.pose = "lie";
        d.until = this.now + 6000 + this.random() * 6000;
      } else if (r < 0.6) {
        d.pose = "sit";
        d.until = this.now + 3000 + this.random() * 5000;
      } else {
        const side = this.random() < 0.5 ? -1 : 1;
        const lane = laneOf(l.y) === "back" ? BACK : NEAR;
        d.target = clampPt({ x: l.x + side * (70 + this.random() * 170), y: lane.min + 4 + this.random() * (lane.max - lane.min - 6) }, this.world.width);
        d.pose = "walk";
      }
    }
    if (d.target && d.pose === "walk") {
      const dx = d.target.x - d.x;
      const dy = d.target.y - d.y;
      const dist = Math.hypot(dx, dy);
      const step = (chase ? Math.min(420, Math.max(WALK * 1.1, gap * 1.6)) : 95) * dt;
      if (Math.abs(dx) > 2) d.facing = dx > 0 ? "right" : "left";
      if (dist <= step) {
        d.x = d.target.x;
        d.y = d.target.y;
        if (!chase) {
          d.target = null;
          d.pose = "stand";
          d.until = this.now + 900 + this.random() * 2600;
        } else if (!l.moving) {
          d.target = null;
          d.pose = "stand";
          d.until = this.now + 1200;
        }
      } else {
        d.x += (dx / dist) * step;
        d.y += (dy / dist) * step;
      }
    }
  }

  pat() {
    if (this.ball.phase !== "none") return;
    this.dog.pose = "sit";
    this.dog.target = null;
    this.dog.until = this.now + 3500;
  }

  /** For later: a position that came from the other person's own device. */
  applyRemote(id: Person, p: Pt & { facing: Facing; moving: boolean }) {
    const w = this.people[id];
    if (id === this.lead) return;
    Object.assign(w, { driver: "remote", ...p });
  }

  tick(dt: number, now: number) {
    this.now = now;
    for (const w of Object.values(this.people)) {
      if (w.action !== "none" && now > w.actionUntil) {
        w.action = "none";
        w.lift = 0;
      }
    }
    if (!this.calm) for (const b of this.buses) this.tickBus(b, dt);
    this.tickTrip(); // after the buses, so passengers sit where the bus is now
    this.tickLead(dt);
    this.tickFollower(dt);
    this.tickDog(dt);
  }
}
