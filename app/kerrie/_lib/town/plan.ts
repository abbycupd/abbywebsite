import type { Archetype, Landmark, RoomId } from "../types";
import type { Lexicon } from "../lexicon";
import type { BusRoute } from "./engine";

/*
 * The town plan: which lots there are, in what order, how wide, and what
 * every place is called. No drawing in here. Districts run left to right:
 * Main Street, the city, the park, out afield, the coast. Personal landmarks
 * come from data and are slotted in, so the street grows as they're added.
 */

export type DestId =
  | "notices" | "coffee" | "outings" | "bakeries" | "cookies" | "wishlist" | "gazette" | "dictionary" | "archives" | "map"
  | "library" | "far"
  | "radio" | "cinema" | "crumbs" | "arcade" | "travel" | "post" | "hall" | "park" | "surf" | "beach";

export type ZoneId = "main" | "city" | "park" | "afield" | "coast";

export const ZONES: { id: ZoneId; label: string }[] = [
  { id: "main", label: "Main Street" },
  { id: "city", label: "The city" },
  { id: "park", label: "The park" },
  { id: "afield", label: "Out afield" },
  { id: "coast", label: "The coast" },
];

export interface DestInfo {
  /** "" for somewhere outdoors, with nothing to go into. */
  href: string;
  title: string;
  blurb: string;
  zone: ZoneId;
  /** What there is to do, for places you don't go into. */
  outdoors?: string;
}

const ROOM_HREF: Record<Exclude<RoomId, "" | "none" | "house">, string> = {
  pub: "/kerrie/pub",
  quiz: "/kerrie/pub?at=quiz",
  barista: "/kerrie/barista",
  bakeries: "/kerrie/bakeries",
  library: "/kerrie/library",
  beach: "/kerrie/surf",
};
const ROOM_FOR: Partial<Record<Archetype, RoomId>> = { house: "house", detached: "house", pub: "pub", snug: "quiz", cafe: "barista", bakery: "bakeries", university: "library", seaside: "beach" };
const ROOM_SAYS: Record<Exclude<RoomId, "" | "none">, string> = {
  house: "come in, put the kettle on",
  pub: "pool, quizzes and a corner seat",
  quiz: "quiz night, every night",
  barista: "get behind the counter and make one",
  bakeries: "the bakery list is kept here",
  library: "the good shelves",
  beach: "beaches, swims and sand in everything",
};

/** Where a personal building's door leads, and a line about what's inside. Null if it only has a plaque. */
export function insideOf(l: Landmark): { href: string; says: string } | null {
  const room = l.room || ROOM_FOR[l.archetype] || "none";
  if (room === "none") return null;
  return { href: room === "house" ? `/kerrie/house?at=${encodeURIComponent(l.id)}` : ROOM_HREF[room], says: ROOM_SAYS[room] };
}

export function destinations(lex: Lexicon): Record<DestId, DestInfo> {
  const all: Record<DestId, DestInfo> = {
    notices: { href: "/kerrie/notices", title: "notices.", blurb: "a wall of things we've said", zone: "main" },
    coffee: { href: "/kerrie/coffee", title: lex.coffeeName, blurb: "every café, order and flat white", zone: "main" },
    outings: { href: "/kerrie/outings", title: lex.outingsName, blurb: lex.outingsSub, zone: "main" },
    bakeries: { href: "/kerrie/bakeries", title: "the bakery list", blurb: "visited, and still to visit", zone: "main" },
    cookies: { href: "/kerrie/cookies", title: "the cookie club", blurb: "real cookies, really rated", zone: "main" },
    wishlist: { href: "/kerrie/wishlist", title: "someday", blurb: "post a wish for later", zone: "main" },
    gazette: { href: "/kerrie/gazette", title: "the gazette", blurb: "the local paper, out daily", zone: "main" },
    dictionary: { href: "/kerrie/dictionary", title: "the dictionary", blurb: "words that only we use", zone: "main" },
    archives: { href: "/kerrie/archives", title: "the archives", blurb: "memories, photos and dates", zone: "main" },
    map: { href: "/kerrie/map", title: "our map", blurb: "every place, joined by a path", zone: "afield" },
    radio: { href: "/kerrie/radio", title: `${lex.townName} radio`, blurb: "one banger each, every day", zone: "city" },
    cinema: { href: "/kerrie/cinema", title: `${lex.townName} cinema`, blurb: "what to watch, what we've watched", zone: "city" },
    crumbs: { href: "/kerrie/crumbs", title: "the crumb works", blurb: "a game about baking too much", zone: "city" },
    library: { href: "/kerrie/library", title: "the library", blurb: "what we're reading, and the good bits", zone: "main" },
    arcade: { href: "/kerrie/arcade", title: "the arcade", blurb: "six games and a shared high-score board", zone: "city" },
    travel: { href: "/kerrie/travel", title: "the travel agency", blurb: "where we've been, where to next", zone: "city" },
    post: { href: "/kerrie/post", title: "the post office", blurb: "letters, just for us", zone: "city" },
    hall: { href: "/kerrie/hall", title: "the town hall", blurb: "run the town: names, dates, links, back-ups", zone: "city" },
    park: { href: "", title: "the park", blurb: `throw a ball for ${lex.dogName}, or just sit`, zone: "park", outdoors: "Throw a ball, find a bench, and keep an eye on the pond." },
    far: { href: "/kerrie/travel", title: lex.farCity, blurb: lex.farCitySub, zone: "afield" },
    surf: { href: "/kerrie/surf", title: "the surf shack", blurb: "beaches, swims, walks and a passport", zone: "coast" },
    beach: { href: "", title: lex.beachName, blurb: "walk along the sand", zone: "coast", outdoors: "Walk right along it. Balls can be thrown here too." },
  };
  for (const [id, own] of Object.entries(lex.places)) {
    const d = all[id as DestId];
    if (d) Object.assign(d, own.name && { title: own.name }, own.sub && { blurb: own.sub }, own.sub && d.outdoors && { outdoors: own.sub });
  }
  return all;
}

export type Lot =
  | { kind: "entrance" }
  | { kind: "dest"; id: Exclude<DestId, "map"> }
  | { kind: "landmark"; l: Landmark }
  | { kind: "signpost" }
  | { kind: "end" };

export interface Placed {
  lot: Lot;
  x: number;
  w: number;
  zone: ZoneId;
  key: string;
}

const MAIN: (Exclude<DestId, "map"> | "L")[] = ["L", "L", "notices", "coffee", "L", "outings", "bakeries", "L", "cookies", "wishlist", "gazette", "L", "dictionary", "library", "L", "archives"];
const CITY: (Exclude<DestId, "map"> | "L")[] = ["L", "radio", "cinema", "L", "crumbs", "arcade", "L", "travel", "post", "hall"];

const DEST_W: Record<Exclude<DestId, "map">, number> = {
  notices: 350,
  coffee: 330,
  outings: 260,
  bakeries: 310,
  cookies: 270,
  wishlist: 180,
  gazette: 300,
  dictionary: 300,
  library: 390,
  far: 620,
  archives: 330,
  radio: 260,
  cinema: 450,
  crumbs: 400,
  arcade: 290,
  travel: 290,
  post: 300,
  hall: 460,
  park: 1080,
  surf: 400,
  beach: 1000,
};

const LANDMARK_W: Record<Archetype, number> = {
  house: 210,
  cafe: 260,
  bakery: 260,
  pub: 380,
  snug: 230,
  university: 560,
  tower: 330,
  office: 350,
  cottage: 300,
  detached: 330,
  seaside: 440,
};

export function lotWidth(l: Lot) {
  if (l.kind === "entrance") return 620;
  if (l.kind === "signpost") return 320;
  if (l.kind === "end") return 520;
  return l.kind === "dest" ? DEST_W[l.id] : LANDMARK_W[l.l.archetype];
}

/** Buildings whose name isn't already painted on them get a little board outside. */
export const UNNAMED: Archetype[] = ["house", "cottage", "detached", "seaside", "university"];

export function planTown(landmarks: Landmark[]): { placed: Placed[]; width: number; zones: { id: ZoneId; from: number; to: number }[] } {
  const sorted = [...landmarks].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  // A landmark with `nextTo` is built straight after its neighbour instead of
  // taking a slot of its own (the little pub beside the big one).
  const ids = new Set(sorted.map((l) => l.id));
  const besides = new Map<string, Landmark[]>();
  const attached = (l: Landmark) => !!l.nextTo && l.nextTo !== l.id && ids.has(l.nextTo);
  for (const l of sorted) if (attached(l)) besides.set(l.nextTo, [...(besides.get(l.nextTo) ?? []), l]);
  const free = sorted.filter((l) => !attached(l));

  const placed: Placed[] = [];
  const seen = new Set<string>();
  let x = 0;
  const add = (lot: Lot, zone: ZoneId) => {
    const w = lotWidth(lot);
    placed.push({ lot, x, w, zone, key: lot.kind === "landmark" ? lot.l.id : lot.kind === "dest" ? lot.id : lot.kind });
    x += w;
  };
  const build = (l: Landmark, zone: ZoneId) => {
    if (seen.has(l.id)) return;
    seen.add(l.id);
    add({ kind: "landmark", l }, zone);
    for (const n of besides.get(l.id) ?? []) build(n, zone);
  };
  const run = (pattern: typeof MAIN, mine: Landmark[], zone: ZoneId) => {
    let i = 0;
    for (const p of pattern) {
      if (p !== "L") add({ kind: "dest", id: p }, zone);
      else if (i < mine.length) build(mine[i++], zone);
    }
    while (i < mine.length) build(mine[i++], zone);
  };

  const inDistrict = (d: Landmark["district"]) => free.filter((l) => l.district === d);
  add({ kind: "entrance" }, "main");
  run(MAIN, inDistrict("town"), "main");
  run(CITY, inDistrict("city"), "city");
  add({ kind: "dest", id: "park" }, "park");
  add({ kind: "signpost" }, "afield");
  for (const l of inDistrict("afield")) build(l, "afield");
  // anything left over (a chain that loops back on itself) still gets built
  for (const l of sorted) if (!seen.has(l.id) && l.district !== "coast") build(l, "afield");
  add({ kind: "dest", id: "far" }, "afield");
  for (const l of inDistrict("coast")) build(l, "coast");
  for (const l of sorted) build(l, "coast");
  add({ kind: "dest", id: "surf" }, "coast");
  add({ kind: "dest", id: "beach" }, "coast");
  add({ kind: "end" }, "coast");

  const zones = ZONES.map(({ id }) => {
    const own = placed.filter((p) => p.zone === id);
    return { id, from: own[0].x, to: own[own.length - 1].x + own[own.length - 1].w };
  });
  return { placed, width: x, zones };
}

/** Where the buses stop. The outings shelter on Main Street is a real stop. */
export function planBuses(placed: Placed[], zones: { id: ZoneId; from: number; to: number }[], lex: Lexicon): BusRoute[] {
  const at = (key: string, dx: number, fallback: number) => {
    const p = placed.find((q) => q.key === key);
    return p ? p.x + dx : fallback;
  };
  const zone = (id: ZoneId) => zones.find((z) => z.id === id)!;
  const gates = { id: "gates", name: lex.stopGates, x: 900 };
  const main = { id: "main", name: lex.stopMain, x: at("outings", 216, 2000) };
  const city = { id: "city", name: lex.stopCity, x: at("cinema", 470, zone("city").from + 900) };
  const park = { id: "park", name: lex.stopPark, x: zone("park").from + 120 };
  const afield = { id: "afield", name: lex.stopAfield, x: zone("afield").from + 380 };
  const far = { id: "far", name: lex.farCity, x: at("far", 330, zone("afield").to - 300) };
  return [
    { id: "town", stops: [gates, main, city, park] },
    { id: "coach", stops: [gates, city, afield, far] },
  ];
}

/** Zebra crossings: regular, but never where a bus pulls in. */
export function planCrossings(width: number, stops: number[]): number[] {
  const out: number[] = [];
  for (let x = 1000; x < width - 300; x += 1250) {
    let c = x;
    const hit = stops.find((s) => Math.abs(s - c) < 230);
    if (hit !== undefined) c = c >= hit ? hit + 230 : hit - 230;
    out.push(c);
  }
  return out;
}

/** Seats along the near pavement, kept clear of stops and crossings. */
export function planBenches(width: number, busy: number[]): number[] {
  const out: number[] = [];
  for (let x = 1330; x < width - 400; x += 1120) if (!busy.some((b) => Math.abs(b - x) < 130)) out.push(x);
  return out;
}
