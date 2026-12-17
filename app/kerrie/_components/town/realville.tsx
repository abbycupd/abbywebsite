"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import s from "./realville.module.css";
import k from "../../kerrie.module.css";
import { useData } from "../../_lib/store";
import { useLexicon } from "../../_lib/lexicon";
import { storage } from "../../_lib/storage";
import { gatherStories } from "../../_lib/gazette";
import { parseBake, say as sayCount } from "../../_lib/crumbs";
import { formatDay, plural, seeded, todayIso } from "../../_lib/util";
import { PEOPLE, PERSON_IDS, type Landmark, type Person } from "../../_lib/types";
import { TownEngine, type Action, type World } from "../../_lib/town/engine";
import { BACK, NEAR } from "../../_lib/town/path";
import { destinations, lotWidth, planBenches, planBuses, planCrossings, planTown, insideOf, type DestId, type Placed } from "../../_lib/town/plan";
import { SettingsMenu } from "../settings-menu";
import { BASE, Clickable, Cloud, Destination, FRONT, H, INK, KERB, Lamp, ROAD_BOTTOM, Tag, Tree, type Rect } from "./parts";
import { Drain } from "./critters";
import { Bench, StopPole, Zebra } from "./buses";
import { ParkLife } from "./park-life";
import { Background, BluePlaque, Bunting, Defs, Ground, LampPlaque, PavementMark, Surf, Wreath, dressTree, placeDateMarks, seasonOf, zoneOf } from "./scenery";
import { boardFor, drawLot, type Facts } from "./draw-lot";
import { Stage, type Metrics, type TownUi } from "./stage";
import { Directory, type DirectoryPlace } from "./directory";
import { DoorSlip, StopSlip, TourSlip, TripSlip, UsMenu, type TourStep } from "./slips";
import { Wardrobe, useLooks } from "./wardrobe";
import { useSheet } from "../../_lib/art";
import { LandmarkEditor, Plaque } from "./landmark-dialogs";

/*
 * Realville. One long street drawn as a single SVG panorama that scrolls
 * sideways, with two small people, a dog and some buses living in it.
 *
 *   plan.ts       what's on the street, in what order
 *   draw-lot.tsx  turns each lot into a drawing
 *   engine.ts     where everybody is
 *   stage.tsx     puts them there, sixty times a second
 *
 * Only the buildings near the screen are drawn, so the town can keep growing.
 */

/** The scene is drawn 900 tall; the top of the sky is trimmed off. */
const TOP = 90;
const LIT = (i: number, seed: number) => (i * 7 + seed * 3) % 5 < 3;
const CHUNK = 600;
const SESSION = "realville:where";
const CAST = "kerrie:v2:cast";
const TOURED = "kerrie:v2:toured";

// Roughly when the sun comes up and goes down round here, by month.
const SUNRISE = [8.5, 7.6, 6.6, 6.2, 5.3, 4.8, 5.1, 6, 6.9, 7.7, 7.7, 8.5];
const SUNSET = [16.6, 17.6, 18.5, 20.3, 21.3, 22, 21.7, 20.7, 19.5, 18.2, 16.4, 16];
const isDark = (d: Date) => {
  const h = d.getHours() + d.getMinutes() / 60;
  return h < SUNRISE[d.getMonth()] || h > SUNSET[d.getMonth()];
};

/** One building's art. Re-renders only when its drawing changes. */
const Lot = memo(function Lot({ node }: { node: ReactNode }) {
  return <g filter="url(#rv-wobble)">{node}</g>;
});

export function Realville() {
  const { data, repo, me } = useData();
  const lex = useLexicon();
  const router = useRouter();
  const signedIn = repo?.source.kind === "supabase";

  const [plaque, setPlaque] = useState<Landmark | null>(null);
  const [editing, setEditing] = useState<Landmark | "new" | null>(null);
  const [dirOpen, setDirOpen] = useState(false);
  const [wardrobe, setWardrobe] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [tour, setTour] = useState<number | null>(null); // -1 offers, 0+ is a step
  const [spot, setSpot] = useState<{ x: number; y: number; key: number } | null>(null);
  const [ui, setUi] = useState<TownUi>({ door: null, stop: null, trip: null });

  /* ───────────── the light and the time of year ───────────── */
  const [now, setNow] = useState(() => new Date());
  const [sky, setSky] = useState<boolean | null>(null);
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 5 * 60_000);
    return () => window.clearInterval(t);
  }, []);
  const dusk = sky ?? isDark(now);
  const season = seasonOf(now.getMonth());
  const today = todayIso();
  const celebrate = data.dates.some((d) => d.yearly && d.date.slice(-5) === today.slice(-5));

  /* ───────────── the plan ───────────── */
  const info = useMemo(() => destinations(lex), [lex]);
  const { placed, width, zones } = useMemo(() => planTown(data.landmarks), [data.landmarks]);
  const story = useMemo(() => gatherStories(data, lex)[0], [data, lex]);
  const playing = useMemo(() => {
    const film = data.features.find((f) => f.id === "film");
    if (film) return { title: film.title, note: "tonight" };
    const by = (st: string) => data.screenings.filter((x) => x.status === st).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    const on = by("watching");
    const next = by("want");
    return on ? { title: on.title, note: "now showing" } : next ? { title: next.title, note: "coming soon" } : { title: "", note: "tonight" };
  }, [data.screenings, data.features]);
  const baked = data.bakes.reduce((n, b) => n + b.total, 0);
  const roofCookie = useMemo(() => data.bakes.some((b) => parseBake(b.state, 0).got.includes("roof")), [data.bakes]);
  const toTry = data.bakeries.filter((b) => b.status === "want").length;

  const facts: Facts = useMemo(
    () => ({
      quotes: data.quotes.length,
      outings: data.outings.length,
      toTry,
      headline: story?.section ?? "",
      showing: playing.title,
      showingNote: playing.note,
      baked: baked >= 1 ? `${sayCount(baked)} baked and counting` : "ovens warming up",
      roofCookie,
      season,
      reading: data.books.filter((b) => b.status === "reading").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.title ?? "",
    }),
    [data.quotes.length, data.outings.length, toTry, story?.section, playing, baked, roofCookie, season, data.books],
  );
  const drawn = useMemo(() => placed.map((p) => ({ ...p, ...drawLot(p, lex, info, facts), board: null as ReactNode })).map((d) => ({ ...d, board: boardFor(d, d.door) })), [placed, lex, info, facts]);

  const routes = useMemo(() => planBuses(placed, zones, lex), [placed, zones, lex]);
  const stops = useMemo(() => Array.from(new Map(routes.flatMap((r) => r.stops).map((x) => [x.id, x])).values()), [routes]);
  const lamps = useMemo(() => {
    const paved = zoneOf(zones, "park").from;
    const coast = zoneOf(zones, "coast").from;
    const out: number[] = [];
    for (let x = 820; x < width - 300; x += 560) if ((x < paved - 100 || x > coast + 80) && !stops.some((st) => Math.abs(st.x - x) < 46)) out.push(x);
    return out;
  }, [zones, width, stops]);
  const marks = useMemo(() => placeDateMarks(data.dates, lamps, zoneOf(zones, "park").from), [data.dates, lamps, zones]);

  const world: World = useMemo(() => {
    const crossings = planCrossings(width, stops.map((x) => x.x));
    return {
      width,
      crossings,
      benches: planBenches(width, [...stops.map((x) => x.x), ...crossings, ...lamps, ...marks.map((m) => m.x)]),
      doors: drawn
        .filter((d) => d.lot.kind === "dest" || d.lot.kind === "landmark" || d.lot.kind === "signpost")
        .map((d) => {
          const l = d.lot;
          const coffee = (l.kind === "dest" && l.id === "coffee") || (l.kind === "landmark" && l.l.archetype === "cafe");
          const cookie = (l.kind === "dest" && (l.id === "cookies" || l.id === "crumbs" || l.id === "bakeries")) || (l.kind === "landmark" && l.l.archetype === "bakery");
          return { id: d.key, x: d.door, treat: coffee ? "coffee" : cookie ? "cookie" : null };
        }),
      routes,
    };
  }, [width, stops, lamps, marks, drawn, routes]);

  /* ───────────── the people ───────────── */
  const looks = useLooks();
  const dogSheet = useSheet(data.artwork.find((a) => a.sheet === "dog"));
  const [cast, setCast] = useState<{ lead: Person; together: boolean }>(() => {
    try {
      const c = JSON.parse(storage.getItem(CAST) ?? "null") as { lead: Person; together: boolean } | null;
      if (c && PERSON_IDS.includes(c.lead)) return { lead: signedIn ? me : c.lead, together: !!c.together };
    } catch {
      /* first visit */
    }
    // Signed in, you arrive on your own: nobody is shown as here unless you
    // choose to walk together.
    return { lead: me, together: !signedIn };
  });
  const back = useRef<{ x: number; y: number } | null>(null);
  const [engine] = useState(() => {
    const e = new TownEngine(world, { x: 600, y: NEAR.rest });
    e.cast(cast.lead, cast.together);
    try {
      const w = JSON.parse(sessionStorage.getItem(SESSION) ?? "null") as { x: number; y: number; at?: string } | null;
      const door = w?.at && world.doors.find((d) => d.id === w.at);
      if (door) back.current = { x: door.x, y: BACK.rest };
      else if (w && Number.isFinite(w.x) && Number.isFinite(w.y)) back.current = { x: w.x, y: w.y };
    } catch {
      /* storage refused: start at the gates */
    }
    if (back.current) e.place(back.current);
    return e;
  });
  engine.world = world;

  const onCast = (lead: Person, together: boolean) => {
    engine.cast(lead, together);
    setCast({ lead, together });
    follow.current = true;
    try {
      storage.setItem(CAST, JSON.stringify({ lead, together }));
    } catch {
      /* it's only a preference */
    }
  };

  // Remember where we were, or which door we went in by.
  const wentIn = useRef<string | null>(null);
  useEffect(() => {
    const keep = () => {
      try {
        sessionStorage.setItem(SESSION, JSON.stringify({ x: engine.leader.x, y: engine.leader.y, at: wentIn.current ?? undefined }));
      } catch {
        /* never mind */
      }
    };
    window.addEventListener("pagehide", keep);
    return () => {
      window.removeEventListener("pagehide", keep);
      keep();
    };
  }, [engine]);

  /* ───────────── the camera ───────────── */
  const scroller = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const metrics = useRef<Metrics>({ scale: 1, width: 1000 });
  const follow = useRef(false);
  const pointer = useRef("mouse");
  // Phones get a bit more pavement, for the buttons to sit on.
  const [foot, setFoot] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const on = () => setFoot(mq.matches ? 84 : 0);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const tall = H - TOP + foot;
  const tallRef = useRef(tall);
  tallRef.current = tall;
  const [range, setRange] = useState<[number, number]>([0, 6]);
  const [here, setHere] = useState(0);

  const look = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const { scale, width: w } = metrics.current;
    const a = Math.floor(el.scrollLeft / scale / CHUNK) - 1;
    const b = Math.floor((el.scrollLeft + w) / scale / CHUNK) + 1;
    setRange((r) => (r[0] === a && r[1] === b ? r : [a, b]));
  }, []);

  const centreOn = useCallback((x: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    follow.current = false;
    el.scrollTo({ left: x * metrics.current.scale - metrics.current.width / 2, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    const sv = svg.current;
    if (!el || !sv) return;
    const measure = () => {
      const old = metrics.current.scale;
      const scale = sv.getBoundingClientRect().height / tallRef.current || 1;
      const mid = (el.scrollLeft + metrics.current.width / 2) / old;
      const first = metrics.current.width === 1000 && old === 1;
      metrics.current = { scale, width: el.clientWidth };
      if (!first && Math.abs(old - scale) > 0.001) el.scrollLeft = mid * scale - el.clientWidth / 2;
      look();
    };
    measure();
    el.scrollLeft = (back.current?.x ?? 400) * metrics.current.scale - metrics.current.width / 2;
    look();
    const ro = new ResizeObserver(measure);
    ro.observe(sv);
    ro.observe(el);
    el.addEventListener("scroll", look, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", look);
    };
  }, [look]);

  /* ───────────── getting about ───────────── */
  const go = useCallback(
    (x: number, y: number) => {
      follow.current = true;
      setDismissed(null);
      engine.walkTo({ x, y });
    },
    [engine],
  );

  /** Walk to somebody's door. A long way off, skip the boring middle. */
  const walkToPlace = useCallback(
    (key: string) => {
      const door = engine.world.doors.find((d) => d.id === key);
      if (!door) return;
      setPicked(key);
      setDirOpen(false);
      if (engine.trip) engine.cancelTrip();
      const gap = door.x - engine.leader.x;
      if (Math.abs(gap) > 1500 && !engine.trip) {
        const x = door.x - Math.sign(gap) * 420;
        engine.place({ x, y: BACK.rest });
        centreOn(x, false);
      }
      go(door.x, BACK.rest - 6);
    },
    [engine, go, centreOn],
  );

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const letGo = () => (follow.current = false);
    const onWheel = (e: WheelEvent) => {
      letGo();
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      el.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      e.preventDefault();
    };
    let drag: { x: number; left: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      pointer.current = e.pointerType;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: el.scrollLeft, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        letGo();
        el.dataset.dragged = "1";
        el.classList.add(s.grabbing);
      }
      if (drag.moved) el.scrollLeft = drag.left - dx;
    };
    const onUp = () => {
      if (drag?.moved) window.setTimeout(() => delete el.dataset.dragged, 0);
      drag = null;
      el.classList.remove(s.grabbing);
    };

    const DIR: Record<string, "left" | "right" | "up" | "down"> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down" };
    const busy = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.("input, textarea, select, dialog, [role=menu], nav");
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || busy(e.target) || document.querySelector("dialog[open]")) return;
      const dir = DIR[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (dir) {
        engine.held.add(dir);
        follow.current = true;
        setPicked(null);
        setDismissed(null);
        if (e.key.startsWith("Arrow")) e.preventDefault();
      } else if (e.key === "Enter" && (e.target === document.body || e.target === el)) {
        document.querySelector<HTMLElement>(`.${s.slip} [data-enter]`)?.click();
      }
    };
    const offKey = (e: KeyboardEvent) => {
      const dir = DIR[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (dir) engine.held.delete(dir);
    };
    const dropAll = () => engine.held.clear();

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchmove", letGo, { passive: true });
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", offKey);
    window.addEventListener("blur", dropAll);
    return () => {
      dropAll();
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchmove", letGo);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", offKey);
      window.removeEventListener("blur", dropAll);
    };
  }, [engine]);

  /** A click on open ground: walk there. */
  const onGround = (e: React.MouseEvent<SVGSVGElement>) => {
    if (scroller.current?.dataset.dragged === "1" || (e.target as Element).closest("a, [role=button]")) return;
    const box = e.currentTarget.getBoundingClientRect();
    const scale = box.height / tall;
    const x = (e.clientX - box.left) / scale;
    const y = (e.clientY - box.top) / scale + TOP;
    if (y < 480) return; // that's the sky
    setPicked(null);
    go(x, y);
    const end = engine.leader.path[engine.leader.path.length - 1];
    if (end) setSpot({ ...end, key: Date.now() });
  };

  /** On a touch screen a tap shows what a place is and walks you there first. */
  const tapFirst = (key: string) => () => {
    if (pointer.current === "mouse") return false;
    walkToPlace(key);
    return true;
  };

  const onUi = useCallback((next: TownUi) => {
    setUi(next);
    if (next.door) setPicked((p) => (p && p !== next.door ? null : p));
    setDismissed((d) => (d && d !== next.door ? null : d));
  }, []);

  /* ───────────── the secret word, typed anywhere on the street ───────────── */
  const revealCritter = useRef<(() => void) | null>(null);
  const drain = placed.find((p) => p.key === "gazette");
  const drainX = drain ? drain.x + drain.w / 2 - 20 : null;
  useEffect(() => {
    let buf = "";
    const word = lex.secretWord.toLowerCase();
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea, select") || e.key.length !== 1 || e.repeat) return;
      buf = (buf + e.key.toLowerCase()).slice(-word.length);
      if (buf === word && drainX) {
        centreOn(drainX);
        window.setTimeout(() => revealCritter.current?.(), 650);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lex.secretWord, drainX, centreOn]);

  /* ───────────── the tour ───────────── */
  useEffect(() => {
    if (!storage.getItem(TOURED) && !back.current) setTour(-1);
  }, []);
  const endTour = () => {
    setTour(null);
    centreOn(engine.leader.x);
    try {
      storage.setItem(TOURED, "1");
    } catch {
      /* they'll be offered it again, that's all */
    }
  };
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const steps: TourStep[] = [
    {
      title: cast.together ? "this is you two" : `this is ${PEOPLE[cast.lead].name}`,
      text: `${touch ? "Tap anywhere on the street to walk there." : "Walk with the arrow keys, or click anywhere on the street."} ${lex.dogName} keeps up.`,
      go: () => centreOn(engine.leader.x),
    },
    { title: "every building does something", text: touch ? "Tap one to walk over and see what it is, then go in." : "Point at one to see what it is. Click to go in.", go: () => centreOn((world.doors.find((d) => d.id === "coffee")?.x ?? 1600) - 120) },
    { title: "there are buses", text: `Stand at a stop and choose where to go. The ${lex.busNumber} stays in town, the ${lex.coachNumber} goes all the way to ${lex.farCity}.`, go: () => centreOn(stops.find((x) => x.id === "city")?.x ?? 4000) },
    { title: "it goes on a bit", text: "Past the city there's a park, then fields, then the sea.", go: () => centreOn((world.doors.find((d) => d.id === "beach")?.x ?? width) - 260) },
    { title: "if you get lost", text: "The wooden sign opens the directory. Your faces, beside it, change who's out and what they're wearing.", go: () => centreOn(engine.leader.x) },
  ];
  const onStep = (n: number) => {
    setDirOpen(false);
    setTour(n);
    steps[n].go?.();
  };

  /* ───────────── what's written on things ───────────── */
  const counts = {
    notices: plural(data.quotes.length, "note"),
    coffee: plural(data.cafeVisits.length, "visit"),
    outings: plural(data.outings.length, "trip"),
    bakeries: plural(data.bakeries.length, "bakery", "bakeries"),
    cookies: plural(data.cookies.length, "cookie"),
    wishlist: plural(data.wishes.filter((w) => !w.done).length, "letter"),
    gazette: "today's edition",
    dictionary: plural(data.words.length, "word"),
    archives: plural(data.memories.length, "memory", "memories"),
    map: plural(data.places.length, "place"),
    radio: plural(data.songs.length, "banger"),
    cinema: plural(data.screenings.length, "title"),
    library: plural(data.books.length, "book"),
    travel: plural(data.trips.length, "place"),
    post: (() => {
      const n = data.letters.filter((l) => l.to === me && !l.openedAt && l.openOn <= today).length;
      return n ? `${plural(n, "letter")} for you` : "nothing in your pigeonhole";
    })(),
    arcade: (() => {
      const n = data.matches.filter((m) => m.turn === me && m.game !== "pool").length;
      return n ? `${plural(n, "game")} waiting for you` : "free play";
    })(),
    surf: plural(data.beaches.length, "beach", "beaches"),
    crumbs: baked >= 1 ? `${sayCount(baked)} baked` : "nobody's baked yet",
  } as Partial<Record<DestId, string>>;

  const places: DirectoryPlace[] = placed.flatMap((p): DirectoryPlace[] => {
    if (p.lot.kind === "landmark") {
      const l = p.lot.l;
      const inside = insideOf(l);
      return [{ key: p.key, zone: p.zone, art: l.archetype, title: l.name, blurb: [l.subtitle, inside?.says].filter(Boolean).join(" · ") || "somewhere we know", href: inside?.href ?? "", landmark: l }];
    }
    const id: DestId | null = p.lot.kind === "dest" ? p.lot.id : p.lot.kind === "signpost" ? "map" : null;
    if (!id) return [];
    const d = info[id];
    return [{ key: p.key, zone: p.zone, art: id, title: d.title, blurb: d.blurb, href: d.href }];
  });

  const lo = range[0] * CHUNK;
  const hi = (range[1] + 1) * CHUNK;
  const seen = (x: number, w = 0) => x + w > lo && x < hi;
  const visible = drawn.filter((d) => seen(d.x, d.w));
  const trees = visible.flatMap((d) => d.trees).map((t) => dressTree(t, season));
  const lights: Rect[] = visible.flatMap((d) => d.lights.filter((_, i) => LIT(i, d.seed)));
  const nearLamps = lamps.filter((x) => seen(x - 100, 200));
  const clouds = useMemo(() => {
    const rand = seeded(11);
    return Array.from({ length: Math.ceil(width / 520) }, (_, i) => ({ x: i * 520 + rand() * 200, y: 120 + rand() * 150, scale: 0.7 + rand() * 0.5, dur: 140 + rand() * 90, delay: -rand() * 200 }));
  }, [width]);

  // which part of town the directory should say you're in
  useEffect(() => {
    if (dirOpen) setHere(engine.leader.x);
  }, [dirOpen, engine]);
  const hereZone = zones.find((z) => here < z.to)?.id ?? "main";

  const act = (a: Action) => {
    follow.current = true;
    setPicked(null);
    engine.act(a);
  };

  const throwBall = () => {
    follow.current = true;
    engine.throwBall();
  };

  /* ───────────── the one slip of paper at the bottom ───────────── */
  const cardKey = picked ?? (ui.door !== dismissed ? ui.door : null);
  const cardFor = (key: string): ReactNode => {
    const p = placed.find((x) => x.key === key);
    if (!p) return null;
    const close = () => {
      setPicked(null);
      setDismissed(key);
    };
    if (p.lot.kind === "landmark") {
      const l = p.lot.l;
      const inside = insideOf(l);
      return <DoorSlip place={key} title={l.name} blurb={l.subtitle || inside?.says || "somewhere we know"} count={l.subtitle ? inside?.says : undefined} href={inside?.href} action={{ label: "Look closer", onAction: () => setPlaque(l) }} onClose={close} />;
    }
    const id: DestId = p.lot.kind === "dest" ? p.lot.id : "map";
    const d = info[id];
    return <DoorSlip place={key} title={d.title} blurb={d.outdoors ?? d.blurb} count={counts[id]} href={d.href || undefined} action={d.href ? undefined : { label: "Throw a ball", onAction: throwBall }} onClose={close} />;
  };
  const stopHere = stops.find((x) => x.id === ui.stop);
  const slip: ReactNode = ui.trip ? (
    <TripSlip trip={ui.trip} lex={lex} onCancel={() => engine.cancelTrip()} />
  ) : tour !== null ? (
    <TourSlip steps={steps} at={tour} onStep={onStep} onDone={endTour} />
  ) : cardKey ? (
    cardFor(cardKey)
  ) : stopHere ? (
    <StopSlip
      stop={stopHere}
      routes={routes}
      lex={lex}
      onRide={(bus, to) => {
        follow.current = true;
        if (engine.calm) window.setTimeout(() => centreOn(engine.leader.x, false), 0);
        engine.ride(bus, stopHere.id, to);
      }}
    />
  ) : null;

  return (
    <main
      id="main"
      className={s.town}
      data-dusk={dusk}
      data-season={season}
      data-slip={slip && !dirOpen ? "" : undefined}
      onClickCapture={(e) => {
        // note which door we're going in by, so coming back lands there
        const t = e.target as Element;
        wentIn.current = t.closest("a") ? (t.closest("[data-place]") as HTMLElement | SVGElement | null)?.dataset.place ?? null : null;
      }}
    >
      <header className={s.wordmark}>
        <span className={s.wordmarkName}>{lex.townName}</span>
      </header>

      {story && (
        <a
          className={s.clipping}
          href="/kerrie/gazette"
          onClick={(e) => {
            e.preventDefault();
            router.push("/kerrie/gazette");
          }}
        >
          <span className={s.clipMast}>{lex.gazetteName}</span>
          <span className={s.clipSection}>{story.section}</span>
          <span className={s.clipHead}>{story.headline}</span>
        </a>
      )}

      <div className={s.topRight}>
        {repo?.source.badge && <span className={`${k.pill} ${s.protoPill}`}>{repo.source.badge}</span>}
        <button type="button" className={s.sunBtn} onClick={() => setSky(!dusk)} aria-pressed={dusk} aria-label={dusk ? "Bring the morning back" : "Let the evening in"}>
          <svg viewBox="-30 -30 60 60" width="44" height="44" aria-hidden="true">
            <g className={s.sunIcon}>
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i / 8) * Math.PI * 2;
                return <path key={i} d={`M${Math.cos(a) * 19} ${Math.sin(a) * 19}L${Math.cos(a) * 26} ${Math.sin(a) * 26}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />;
              })}
              <circle r={14} fill="#f0bd63" stroke={INK} strokeWidth={2.6} />
            </g>
            <path className={s.moonIcon} d="M6 -16a17 17 0 1 0 8 30 14 14 0 1 1-8-30z" fill="#f3e6c8" stroke={INK} strokeWidth={2.6} />
          </svg>
        </button>
        <SettingsMenu />
      </div>

      <div className={s.scroller} ref={scroller}>
        <svg
          ref={svg}
          className={s.scene}
          viewBox={`0 ${TOP} ${width} ${tall}`}
          style={{ aspectRatio: `${width} / ${tall}`, ["--tall" as string]: tall / (H - TOP) }}
          role="group"
          aria-labelledby="rv-title"
          onClick={onGround}
        >
          <title id="rv-title">{`${lex.townName}: a long illustrated street that runs from red-brick houses and shops, through the city and a park, out to the coast.`}</title>
          <Defs width={width} trees={trees} />

          <rect className={s.sky} x={-10} y={-10} width={width + 20} height={H + 120} />
          <g className={s.stars} aria-hidden="true">
            {Array.from({ length: Math.ceil((hi - lo) / 140) }, (_, j) => {
              const i = Math.max(0, Math.floor(lo / 140)) + j;
              const x = i * 140 + ((i * 53) % 90);
              const y = 100 + ((i * 97) % 170);
              return <path key={i} d={`M${x} ${y - 5}v10M${x - 5} ${y}h10`} stroke="#fbf6ec" strokeWidth={1.8} strokeLinecap="round" />;
            })}
          </g>
          <g aria-hidden="true">
            {clouds.map((c, i) => (seen(c.x - 600, 1600) ? <Cloud key={i} {...c} /> : null))}
          </g>
          {/* two clouds that stay near the entrance, so a phone never opens on an empty sky */}
          <g aria-hidden="true">
            <g transform="translate(40 150) scale(0.75)">
              <g className={s.loiter}>
                <Cloud x={0} y={0} scale={1} />
              </g>
            </g>
            <g transform="translate(300 235) scale(0.55)">
              <g className={s.loiter} style={{ animationDelay: "-9s" }}>
                <Cloud x={0} y={0} scale={1} />
              </g>
            </g>
            <path className={s.bird} d="M250 170q7-7 14 0q7-7 14 0M286 186q5-5 10 0q5-5 10 0" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          </g>

          <g aria-hidden="true">
            <Background width={width} zones={zones} />
            {seen(zoneOf(zones, "coast").from, width) && <Surf from={zoneOf(zones, "coast").from - 60} to={width} />}
          </g>

          <g aria-hidden="true">
            {visible.map((d) => (
              <Lot key={d.key} node={d.node} />
            ))}
          </g>
          <g aria-hidden="true">
            <Ground width={width} zones={zones} />
            {world.crossings.map((x) => seen(x - 80, 160) && <Zebra key={x} x={x} />)}
            {visible.map((d) => d.board && <g key={d.key}>{d.board}</g>)}
            {stops.map((st) => seen(st.x - 200, 300) && st.id !== "main" && <StopPole key={st.id} x={st.x - 112} base={KERB - 2} name={st.name} routes={flagsFor(st.id)} />)}
          </g>

          {/* hit areas and paper tags: every place is here, on screen or not, so a keyboard can reach it */}
          {drawn.map((d) => {
            const wide = d.lot.kind === "dest" && (d.lot.id === "park" || d.lot.id === "beach");
            const box = <rect x={wide ? d.door - 130 : d.x} y={180} width={wide ? 260 : lotWidth(d.lot)} height={BASE + 4 - 180} fill="transparent" />;
            const tilt = ((d.seed % 7) - 3) * 0.8;
            if (d.lot.kind === "dest" || d.lot.kind === "signpost") {
              const id: DestId = d.lot.kind === "dest" ? d.lot.id : "map";
              const m = info[id];
              const tag = <Tag x={d.tag.x} y={d.tag.y} title={m.title} sub={m.blurb} rotate={tilt} />;
              if (!m.href)
                return (
                  <Clickable key={d.key} label={`${m.title}: ${m.blurb}. Walk there.`} onActivate={() => walkToPlace(d.key)}>
                    {box}
                    {tag}
                  </Clickable>
                );
              return (
                <Destination key={d.key} place={d.key} href={m.href} label={`${m.title}: ${m.blurb}${counts[id] ? ` (${counts[id]})` : ""}`} onFirst={tapFirst(d.key)}>
                  {box}
                  {tag}
                </Destination>
              );
            }
            if (d.lot.kind === "landmark") {
              const l = d.lot.l;
              const inside = insideOf(l);
              const body = (
                <>
                  {box}
                  {d.plaque && l.plaque.trim() ? (
                    <BluePlaque x={d.plaque.x} y={d.plaque.y} text={l.plaque.trim()} />
                  ) : d.plaque && (
                    <g className={s.plaqueMark}>
                      <circle cx={d.plaque.x} cy={d.plaque.y} r={14} fill={l.colour} stroke="#fbf6ec" strokeWidth={3} />
                      <circle cx={d.plaque.x} cy={d.plaque.y} r={15.5} fill="none" stroke={INK} strokeWidth={2} />
                      <path d={`M${d.plaque.x - 5} ${d.plaque.y - 5}h10M${d.plaque.x - 7} ${d.plaque.y}h14M${d.plaque.x - 4} ${d.plaque.y + 5}h8`} stroke="#fbf6ec" strokeWidth={1.5} strokeLinecap="round" />
                    </g>
                  )}
                  <Tag x={d.tag.x} y={d.tag.y} title={l.name} sub={l.subtitle || inside?.says} rotate={tilt} />
                </>
              );
              const label = `${l.name}${l.subtitle ? `, ${l.subtitle}` : ""}`;
              return inside ? (
                <Destination key={d.key} place={d.key} href={inside.href} label={`${label}: ${inside.says}`} onFirst={tapFirst(d.key)}>
                  {body}
                </Destination>
              ) : (
                <Clickable key={d.key} label={label} onActivate={() => (pointer.current === "mouse" ? setPlaque(l) : walkToPlace(d.key))}>
                  {body}
                </Clickable>
              );
            }
            return null;
          })}

          <g aria-hidden="true">
            {trees.map((t) => (
              <Tree key={t.x} {...t} />
            ))}
            {world.benches.map((x) => seen(x - 80, 160) && <Bench key={x} x={x} />)}
            {stops.map((st) => seen(st.x - 80, 200) && <StopPole key={st.id} x={st.x} base={ROAD_BOTTOM + 20} name={st.name} routes={flagsFor(st.id)} />)}
            {spot && (
              <ellipse key={spot.key} className={s.spot} cx={spot.x} cy={spot.y} rx={20} ry={7} fill="none" stroke="#fbf6ec" strokeWidth={3} />
            )}
          </g>

          {drawn.map((d) => d.lot.kind === "dest" && d.lot.id === "park" && seen(d.x, 1080) && <ParkLife key={d.key} x={d.x} />)}

          {/* dates scratched into the pavement */}
          {marks.filter((m) => m.spot === "pavement").map((m) => (
            <Destination key={m.date.id} href="/kerrie/archives" label={`${m.date.title}, ${formatDay(m.date.date)}`}>
              <PavementMark x={m.x} date={m.date} />
              <Tag x={m.x} y={ROAD_BOTTOM + 44} title={m.date.title} sub={formatDay(m.date.date)} rotate={2} string={8} />
            </Destination>
          ))}

          {/* evening */}
          <rect className={s.duskTint} x={lo} y={-10} width={hi - lo} height={H + 120} aria-hidden="true" />
          <g className={s.lights} aria-hidden="true">
            <g mask="url(#rv-occlude)">
              {lights.map((w, i) => (
                <rect key={i} x={w.x} y={w.y} width={w.w} height={w.h} />
              ))}
            </g>
          </g>

          {/* things that move, and the nearest things to us */}
          <g className={s.movers}>
            {drainX !== null && <Drain x={drainX} word={lex.secretWord} name={lex.secretName} revealRef={revealCritter} />}
            <Stage engine={engine} scroller={scroller} metrics={metrics} follow={follow} looks={looks} dogSheet={dogSheet} lex={lex} onUi={onUi} />
            <g aria-hidden="true" className={s.nearest}>
              {celebrate && lamps.slice(1).map((x, i) => x - lamps[i] < 700 && seen(lamps[i], 600) && <Bunting key={x} from={lamps[i]} to={x} />)}
              {nearLamps.map((x) => (
                <g key={x}>
                  <Lamp x={x} />
                  {now.getMonth() === 11 && !marks.some((m) => m.spot === "lamp" && m.x === x) && <Wreath x={x} />}
                </g>
              ))}
              {visible.map((d) => d.front && <g key={d.key}>{d.front}</g>)}
            </g>
            {marks.filter((m) => m.spot === "lamp").map((m) => (
              <Destination key={m.date.id} href="/kerrie/archives" label={`${m.date.title}, ${formatDay(m.date.date)}`}>
                <LampPlaque x={m.x} date={m.date} />
                <Tag x={m.x} y={FRONT - 110} title={m.date.title} sub={formatDay(m.date.date)} rotate={-2} string={16} />
              </Destination>
            ))}
          </g>
          <g className={s.lights} aria-hidden="true">
            {nearLamps.map((x) => (
              <g key={x} className={s.lampLight}>
                <circle cx={x} cy={FRONT - 184} r={80} fill="url(#rv-glow)" />
                <path d={`M${x - 14} ${FRONT - 170}l-4-34h36l-4 34z`} fill="#ffe7a8" />
              </g>
            ))}
          </g>
        </svg>
      </div>

      <div className={s.slips}>{!dirOpen && slip}</div>

      <div className={s.bottomBar}>
        <button type="button" className={s.sign} onClick={() => setDirOpen((v) => !v)} aria-expanded={dirOpen} aria-controls="rv-directory">
          directory
        </button>
        <UsMenu lead={cast.lead} together={cast.together} looks={looks} lex={lex} canSwitch={signedIn ? [me] : PERSON_IDS} onCast={onCast} onWardrobe={() => setWardrobe(true)} />
        <div className={s.doings} role="group" aria-label="Do something">
          {DOINGS.map((a) => (
            <button key={a.id} type="button" onClick={() => act(a.id)} aria-label={a.label} title={a.label}>
              <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
                <path d={a.d} fill={a.fill} stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
          <button type="button" onClick={throwBall} aria-label={`Throw a ball for ${lex.dogName}`} title={`Throw a ball for ${lex.dogName}`}>
            <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
              <circle cx={16} cy={16} r={10} fill="#cbd158" stroke={INK} strokeWidth={2} />
              <path d="M8 10q7 6 0 12M24 10q-7 6 0 12" stroke="#fbf6ec" strokeWidth={2} fill="none" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <p className={s.hint} aria-hidden="true">
          {touch ? "tap the street to walk" : "arrow keys to walk, or click the street"}
        </p>
      </div>

      {dirOpen && (
        <Directory
          town={lex.townName}
          places={places}
          here={hereZone}
          onWalk={walkToPlace}
          onLook={(l) => setPlaque(l)}
          onBuild={() => setEditing("new")}
          onTour={() => onStep(0)}
          onClose={() => setDirOpen(false)}
        />
      )}

      <Plaque
        landmark={plaque}
        onClose={() => setPlaque(null)}
        onEdit={(l) => {
          setPlaque(null);
          setEditing(l);
        }}
      />
      <LandmarkEditor editing={editing} onClose={() => setEditing(null)} />
      <Wardrobe open={wardrobe} start={cast.lead} onClose={() => setWardrobe(false)} />
    </main>
  );

  function flagsFor(id: string) {
    return routes.filter((r) => r.stops.some((x) => x.id === id)).map((r) => ({ id: r.id, number: r.id === "town" ? lex.busNumber : lex.coachNumber }));
  }
}

const DOINGS: { id: Action; label: string; d: string; fill: string }[] = [
  { id: "coffee", label: "Have a coffee", d: "M9 11h14l-2 17H11zM8 11V7h16v4zM10 16h12", fill: "#fbf6ec" },
  { id: "cookie", label: "Eat a cookie", d: "M16 5a11 11 0 1 0 11 12 4 4 0 0 1-5-4 5 5 0 0 1-6-8zM11 13h.1M18 17h.1M12 20h.1M19 23h.1", fill: "#d6a24a" },
  { id: "sit", label: "Sit down", d: "M5 12h22v4H5zM3 19h26v4H3zM7 23v6M25 23v6M7 16v3M25 16v3", fill: "#a06a45" },
];
