/*
 * The Crumb Works: a small incremental baking game. Pure rules and numbers,
 * no React and no storage, so it can be tested on its own. Nothing here
 * costs anything, ever; crumbs are only crumbs.
 */

export interface Kit {
  id: string;
  name: string;
  plural: string;
  blurb: string;
  cost: number;
  rate: number; // cookies a second, each
}

export const KIT: Kit[] = [
  { id: "spoon", name: "Wooden spoon", plural: "wooden spoons", blurb: "Stirs by itself. Best not to ask.", cost: 12, rate: 0.2 },
  { id: "mixer", name: "Stand mixer", plural: "stand mixers", blurb: "Walks along the counter when it's happy.", cost: 90, rate: 1.1 },
  { id: "oven", name: "Second oven", plural: "extra ovens", blurb: "For when the first one is sulking.", cost: 750, rate: 7 },
  { id: "trolley", name: "Tray trolley", plural: "tray trolleys", blurb: "One wheel squeaks in B flat.", cost: 6500, rate: 42 },
  { id: "barge", name: "Flour barge", plural: "flour barges", blurb: "Comes up the lough on Tuesdays.", cost: 58e3, rate: 260 },
  { id: "night", name: "Night shift", plural: "night shifts", blurb: "Nobody has actually met them.", cost: 52e4, rate: 1600 },
  { id: "hoover", name: "Crumb hoover", plural: "crumb hoovers", blurb: "Turns leftovers into more cookies.", cost: 48e5, rate: 9800 },
  { id: "weather", name: "Biscuit weather", plural: "fronts of biscuit weather", blurb: "Light chocolate drizzle, clearing later.", cost: 45e6, rate: 62e3 },
];
const KIT_BY_ID = Object.fromEntries(KIT.map((k) => [k.id, k]));
const GROWTH = 1.14;

export interface Upgrade {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  kind: "click" | "share" | "kit" | "all";
  kit?: string;
  needs: (s: BakeState) => boolean;
}

const boost = (kit: string, at: number, name: string, blurb: string): Upgrade => ({
  id: `${kit}-${at}`,
  name,
  blurb: `${blurb} Doubles your ${KIT_BY_ID[kit].plural}.`,
  cost: Math.round(KIT_BY_ID[kit].cost * at * (at >= 25 ? 14 : 5)),
  kind: "kit",
  kit,
  needs: (s) => (s.owned[kit] ?? 0) >= at,
});

export const UPGRADES: Upgrade[] = [
  { id: "gloves", name: "Proper oven gloves", blurb: "The old ones were a tea towel. Doubles every tap.", cost: 80, kind: "click", needs: (s) => s.clicks >= 20 },
  { id: "butter", name: "Brown the butter", blurb: "Takes five minutes, changes everything. Doubles every tap.", cost: 1200, kind: "click", needs: (s) => s.clicks >= 100 },
  { id: "salt", name: "Flaky sea salt", blurb: "Each tap also bakes 2% of a second… of everything.", cost: 9000, kind: "share", needs: (s) => s.total >= 4000 },
  { id: "chill", name: "Chill the dough overnight", blurb: "Patience. Each tap bakes another 3%.", cost: 24e4, kind: "share", needs: (s) => s.total >= 1e5 },
  { id: "kettle", name: "Put the kettle on", blurb: "Morale improves. Everything bakes a fifth faster.", cost: 3000, kind: "all", needs: (s) => s.total >= 1500 },
  { id: "playlist", name: "A better kitchen playlist", blurb: "Everything bakes a fifth faster.", cost: 12e4, kind: "all", needs: (s) => s.total >= 6e4 },
  { id: "recipe", name: "The recipe card with stains on it", blurb: "That's how you know it's good. A fifth faster again.", cost: 6e6, kind: "all", needs: (s) => s.total >= 3e6 },
  boost("spoon", 10, "Longer handles", "Less wrist."),
  boost("spoon", 25, "Olive wood", "Very posh stirring."),
  boost("mixer", 10, "Dough hooks", "Finally, the right attachment."),
  boost("mixer", 25, "A sturdier counter", "They can walk further."),
  boost("oven", 10, "An oven thermometer", "It was never 180."),
  boost("oven", 25, "Pizza stones", "Crisp bottoms all round."),
  boost("trolley", 10, "Oil the wheel", "Now it squeaks in C."),
  boost("trolley", 25, "Racing stripes", "Faster, obviously."),
  boost("barge", 10, "A brass foghorn", "Mmmmp."),
  boost("night", 10, "Leave them a note", "They wrote back: 'ta'."),
  boost("hoover", 10, "A new bag", "Long overdue."),
  boost("weather", 10, "A better forecast", "Crumbly with sunny spells."),
];

export interface Achievement {
  id: string;
  name: string;
  how: string;
  got: (s: BakeState) => boolean;
  /** Something for the wardrobe or the town. */
  reward?: string;
}

const kinds = (s: BakeState) => KIT.filter((k) => (s.owned[k.id] ?? 0) > 0).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first", name: "That's one", how: "Bake a cookie.", got: (s) => s.total >= 1 },
  { id: "dozen", name: "A baker's dozen", how: "Bake 13.", got: (s) => s.total >= 13 },
  { id: "hat", name: "Looks the part", how: "Bake 1,000.", got: (s) => s.total >= 1e3, reward: "a baker's hat in the wardrobe" },
  { id: "wrist", name: "Sore wrist", how: "Tap 500 times.", got: (s) => s.clicks >= 500, reward: "an apron in the wardrobe" },
  { id: "spoons", name: "Spoon drawer won't shut", how: "Own 25 wooden spoons.", got: (s) => (s.owned.spoon ?? 0) >= 25 },
  { id: "ding", name: "Heard it from upstairs", how: "Catch the oven timer.", got: (s) => s.dings >= 1 },
  { id: "dings", name: "Perfect timing", how: "Catch the oven timer 10 times.", got: (s) => s.dings >= 10 },
  { id: "roof", name: "Planning permission", how: "Bake 100,000.", got: (s) => s.total >= 1e5, reward: "a giant cookie on the bakery roof" },
  { id: "variety", name: "One of everything", how: "Own all eight kinds of kit.", got: (s) => kinds(s) >= 8 },
  { id: "million", name: "Tell nobody at the dentist", how: "Bake a million.", got: (s) => s.total >= 1e6 },
  { id: "away", name: "It baked without you", how: "Come back to a warm tray.", got: (s) => s.away >= 1 },
  { id: "billion", name: "Visible from space", how: "Bake a billion.", got: (s) => s.total >= 1e9 },
];

export interface BakeState {
  v: 1;
  jar: number; // to spend
  total: number; // all time
  week: string; // its Monday
  weekTotal: number;
  clicks: number;
  dings: number;
  away: number;
  owned: Record<string, number>;
  upgrades: string[];
  got: string[];
  last: number; // ms, when this was last up to date
}

/** The Monday that starts `d`'s week, as YYYY-MM-DD, local time. */
export function mondayOf(ms: number): string {
  const d = new Date(ms);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const freshBake = (now: number): BakeState => ({ v: 1, jar: 0, total: 0, week: mondayOf(now), weekTotal: 0, clicks: 0, dings: 0, away: 0, owned: {}, upgrades: [], got: [], last: now });

/** Reads a saved game, ignoring anything broken or missing. */
export function parseBake(json: string, now: number): BakeState {
  const fresh = freshBake(now);
  try {
    const p = JSON.parse(json) as Partial<BakeState>;
    if (!p || p.v !== 1) return fresh;
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
    const total = num(p.total);
    return {
      v: 1,
      jar: Math.min(num(p.jar), total),
      total,
      week: typeof p.week === "string" ? p.week : fresh.week,
      weekTotal: Math.min(num(p.weekTotal), total),
      clicks: Math.floor(num(p.clicks)),
      dings: Math.floor(num(p.dings)),
      away: Math.floor(num(p.away)),
      owned: Object.fromEntries(KIT.map((k) => [k.id, Math.floor(num(p.owned?.[k.id]))]).filter(([, n]) => n)),
      upgrades: Array.isArray(p.upgrades) ? UPGRADES.filter((u) => p.upgrades!.includes(u.id)).map((u) => u.id) : [],
      got: Array.isArray(p.got) ? ACHIEVEMENTS.filter((a) => p.got!.includes(a.id)).map((a) => a.id) : [],
      last: Math.min(num(p.last) || now, now),
    };
  } catch {
    return fresh;
  }
}

const has = (s: BakeState, id: string) => s.upgrades.includes(id);
const everything = (s: BakeState) => UPGRADES.filter((u) => u.kind === "all" && has(s, u.id)).reduce((m) => m * 1.2, 1);

export function kitRate(s: BakeState, kit: Kit): number {
  const doubles = UPGRADES.filter((u) => u.kit === kit.id && has(s, u.id)).length;
  return kit.rate * 2 ** doubles * everything(s);
}
export const perSecond = (s: BakeState): number => KIT.reduce((n, k) => n + (s.owned[k.id] ?? 0) * kitRate(s, k), 0);
export function perTap(s: BakeState): number {
  const doubles = UPGRADES.filter((u) => u.kind === "click" && has(s, u.id)).length;
  const share = (has(s, "salt") ? 0.02 : 0) + (has(s, "chill") ? 0.03 : 0);
  return 2 ** doubles + perSecond(s) * share;
}

/** What the next `n` of something cost together. */
export function kitCost(s: BakeState, kit: Kit, n = 1): number {
  const own = s.owned[kit.id] ?? 0;
  let c = 0;
  for (let i = 0; i < n; i++) c += Math.ceil(kit.cost * GROWTH ** (own + i));
  return c;
}

/** Puts cookies in the jar, starting a new weekly count if it's a new week. */
export function bake(s: BakeState, amount: number, now: number): BakeState {
  const week = mondayOf(now);
  const fresh = week !== s.week;
  return { ...s, jar: s.jar + amount, total: s.total + amount, week, weekTotal: (fresh ? 0 : s.weekTotal) + amount, last: now };
}

export const tap = (s: BakeState, now: number, times = 1) => ({ ...bake(s, perTap(s) * times, now), clicks: s.clicks + 1 });

export function buyKit(s: BakeState, id: string, n = 1): BakeState {
  const kit = KIT_BY_ID[id];
  const cost = kitCost(s, kit, n);
  if (!kit || s.jar < cost) return s;
  return { ...s, jar: s.jar - cost, owned: { ...s.owned, [id]: (s.owned[id] ?? 0) + n } };
}

export function buyUpgrade(s: BakeState, id: string): BakeState {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || has(s, id) || !u.needs(s) || s.jar < u.cost) return s;
  return { ...s, jar: s.jar - u.cost, upgrades: [...s.upgrades, id] };
}

export const onOffer = (s: BakeState) => UPGRADES.filter((u) => !has(s, u.id) && u.needs(s)).sort((a, b) => a.cost - b.cost);

/** Half speed while you're out, for at most eight hours. */
export const AWAY_CAP = 8 * 3600;
export function whileAway(s: BakeState, now: number): { state: BakeState; baked: number; seconds: number } {
  const seconds = Math.max(0, (now - s.last) / 1000);
  const baked = seconds < 60 ? 0 : perSecond(s) * Math.min(seconds, AWAY_CAP) * 0.5;
  if (!baked) return { state: { ...s, last: now }, baked: 0, seconds };
  return { state: { ...bake(s, baked, now), away: s.away + 1 }, baked, seconds };
}

/** Any achievements this state has earned but not yet been given. */
export function award(s: BakeState): { state: BakeState; fresh: Achievement[] } {
  const fresh = ACHIEVEMENTS.filter((a) => !s.got.includes(a.id) && a.got(s));
  return fresh.length ? { state: { ...s, got: [...s.got, ...fresh.map((a) => a.id)] }, fresh } : { state: s, fresh };
}

/** 1,234 · 12.3 million · 4.56 billion */
export function say(n: number): string {
  if (n < 1e6) return Math.floor(n).toLocaleString("en-GB");
  const names = ["million", "billion", "trillion", "quadrillion", "quintillion"];
  let i = -1;
  let v = n / 1e3;
  while (v >= 1000 && i < names.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)} ${names[Math.max(0, i)]}`;
}
/** Rates are allowed a decimal while they're small. */
export const sayRate = (n: number) => (n < 10 ? n.toFixed(1).replace(/\.0$/, "") : say(n));
