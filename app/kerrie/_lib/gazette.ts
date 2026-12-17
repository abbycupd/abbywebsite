import type { CollectionMap, CollectionName } from "./types";
import { PEOPLE } from "./types";
import type { Lexicon } from "./lexicon";

type Data = { [K in CollectionName]: CollectionMap[K][] };

export interface Story {
  id: string;
  date: string; // YYYY-MM-DD
  section: string;
  headline: string;
  body: string;
  href: string;
}

const short = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** The average of whichever of us scored it, out of 10, or null if neither did. */
function average(a: number | null, b: number | null): number | null {
  const m = [a, b].filter((x): x is number => x !== null);
  return m.length ? m.reduce((s, x) => s + x, 0) / m.length : null;
}
const tenths = (n: number) => (n % 1 ? n.toFixed(1) : String(n));

/**
 * Everything newsworthy in town, newest first. The Gazette is never written
 * by hand: it is assembled from quotes, visits, cookies and memories.
 */
export function gatherStories(data: Data, lex: Lexicon): Story[] {
  const places = new Map(data.places.map((p) => [p.id, p.name]));
  const venues = new Map(data.establishments.map((e) => [e.id, e.name]));
  const out: Story[] = [];

  for (const q of data.quotes) {
    if (!q.date || q.id.startsWith("test-")) continue;
    const where = (q.placeId && places.get(q.placeId)) || q.locationName;
    out.push({
      id: `q-${q.id}`,
      date: q.date,
      section: "overheard",
      headline: `“${short(q.text, 70)}”`,
      body: `${PEOPLE[q.saidBy].name} said it${where ? ` at ${where}` : ""}${q.context ? `. ${q.context}.` : "."}`,
      href: `/kerrie/notices?note=${encodeURIComponent(q.id)}`,
    });
  }
  for (const m of data.memories) {
    out.push({ id: `m-${m.id}`, date: m.date, section: "from the archives", headline: m.title, body: short(m.body, 180), href: `/kerrie/archives#memory-${m.id}` });
  }
  for (const v of data.cafeVisits) {
    if (v.status !== "visited" || !v.date) continue;
    const score = average(v.scoreAbby, v.scoreKerrie);
    const cafe = venues.get(v.establishmentId) || v.cafe || "A café";
    out.push({
      id: `c-${v.id}`,
      date: v.date,
      section: lex.coffeeName,
      headline: score === null ? `Coffee at ${cafe}` : `${cafe} scores ${tenths(score)}/10`,
      body: [v.orderAbby && `${PEOPLE.abby.name}: ${v.orderAbby}.`, v.orderKerrie && `${PEOPLE.kerrie.name}: ${v.orderKerrie}.`, v.order && `Ordered: ${v.order}.`, v.notes].filter(Boolean).join(" "),
      href: "/kerrie/coffee",
    });
  }
  for (const c of data.cookies) {
    if (!c.date) continue;
    const score = average(c.scoreAbby, c.scoreKerrie);
    out.push({
      id: `k-${c.id}`,
      date: c.date,
      section: "cookie club",
      headline: score === null ? `${c.cookieType} awaits judgement` : score >= 9 ? `${c.cookieType}: a near-perfect object` : `${c.cookieType} judged ${tenths(score)}/10`,
      body: `From ${c.bakery}${c.price ? `, £${c.price.toFixed(2)}` : ""}. ${c.comments}`,
      href: "/kerrie/cookies",
    });
  }
  for (const o of data.outings) {
    out.push({ id: `o-${o.id}`, date: o.date, section: lex.outingsName, headline: o.title, body: `${o.where ? `${o.where}. ` : ""}${o.notes}`, href: "/kerrie/outings" });
  }
  for (const w of data.words) {
    out.push({
      id: `w-${w.id}`,
      date: w.createdAt.slice(0, 10),
      section: "language",
      headline: `New word enters common use: “${w.word}”`,
      body: `${w.partOfSpeech ? `(${w.partOfSpeech}) ` : ""}${w.definition}`,
      href: "/kerrie/dictionary",
    });
  }
  for (const b of data.books) {
    if (b.status === "read" && b.finished) out.push({ id: `b-${b.id}`, date: b.finished, section: "books", headline: `${short(b.title, 60)}: finished`, body: b.notes || (b.author ? `By ${b.author}.` : ""), href: "/kerrie/library" });
  }
  for (const t of data.trips) {
    if (t.status === "been" && t.from) out.push({ id: `t-${t.id}`, date: t.from, section: "travel", headline: `Spotted in ${t.place}`, body: short(t.notes, 180), href: "/kerrie/travel" });
  }
  for (const d of data.dips) {
    const where = data.beaches.find((b) => b.id === d.beachId)?.name || d.title;
    if (d.date && where) out.push({ id: `d-${d.id}`, date: d.date, section: "at the shore", headline: d.kind === "swim" ? `Swim at ${where}${d.degrees !== null ? `, ${d.degrees}°` : ""}` : d.kind === "walk" ? `A walk: ${where}` : `A day at ${where}`, body: short(d.notes, 180), href: "/kerrie/surf" });
  }
  for (const w of data.wishes) {
    if (w.done && w.doneDate) out.push({ id: `x-${w.id}`, date: w.doneDate, section: "someday, sorted", headline: `${w.title}: done`, body: w.notes, href: "/kerrie/wishlist" });
  }

  return out.filter((s) => s.date).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
