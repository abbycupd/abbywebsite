/**
 * FICTIONAL DEMONSTRATION DATA — none of this is real.
 *
 * Every quote, memory, visit, word and building below was invented to show the
 * prototype working. Cafés, bakeries and houses are made up; the only real
 * names are big public landmarks so the map has something to draw. Every id
 * starts with `demo-` so demo content can be spotted and removed.
 *
 * Never put real private content in this file: it is committed to the
 * repository and shipped in the JavaScript bundle. Real landmarks, phrases and
 * names belong in the private data layer (see docs/kerrie.md).
 */
import type {
  Bakery,
  CafeVisit,
  Cookie,
  Establishment,
  Outfit,
  Screening,
  SharedLink,
  Song,
  Landmark,
  LexiconEntry,
  MeaningfulDate,
  Memory,
  NoteColour,
  NoteStyle,
  Outing,
  Person,
  Place,
  Quote,
  Wish,
  Word,
} from "../types";
import { seeded } from "../util";

const T = "2026-01-01T00:00:00.000Z";
const base = (id: string, by: Person | null = "abby") => ({
  id: `demo-${id}`,
  createdAt: T,
  updatedAt: T,
  createdBy: by,
  updatedBy: by,
});

/* ───────────────────────── places (the map) ───────────────────────── */

const place = (
  key: string,
  by: Person,
  name: string,
  region: string,
  lat: number | null,
  lng: number | null,
  mapX: number,
  mapY: number,
  kind: Place["kind"],
  firstVisited: string,
  note: string,
): Place => ({ ...base(`place-${key}`, by), name, region, lat, lng, mapX, mapY, kind, firstVisited, note });

export const demoPlaces: Place[] = [
  place("kettle", "abby", "The Tin Kettle", "A made-up café on the main road", null, null, 560, 520, "cafe", "2025-09-14", "Fictional café. Imaginary window seat, imaginary scones."),
  place("botanic", "kerrie", "Botanic Gardens", "Belfast", 54.5823, -5.9325, 900, 760, "park", "2025-09-21", "Demo entry. The Palm House, and a bench with opinions."),
  place("market", "abby", "The Saturday Market", "A made-up market hall", null, null, 1180, 520, "food", "2025-10-04", "Fictional. Too many samples, not enough hands."),
  place("cavehill", "kerrie", "Cave Hill", "Belfast", 54.6596, -5.9447, 1460, 700, "landmark", "2025-10-26", "Demo entry. Steeper than advertised."),
  place("bookshop", "abby", "The Paper Lantern", "A made-up bookshop", null, null, 1320, 1040, "city", "2025-11-15", "Fictional. A shop cat who ignores everyone equally."),
  place("mournes", "kerrie", "Mourne Mountains", "County Down", 54.1803, -5.9206, 1760, 1120, "park", "2026-05-30", "Demo entry. Wind, sheep, sandwiches."),
  place("causeway", "abby", "Giant's Causeway", "County Antrim", 55.2408, -6.5116, 2000, 620, "coast", "2026-08-09", "Demo entry. Hexagons as far as the eye can see."),
];

const PLACE = (key: string) => `demo-place-${key}`;

/* ───────────────────────── quotes ───────────────────────── */

const quoteSeeds: [string, Person, string, string, string | null, string][] = [
  ["I'm not lost. I'm sightseeing with commitment.", "kerrie", "2025-10-26", "Wrong path number four", PLACE("cavehill"), ""],
  ["Every café is the best café until the next café.", "abby", "2025-09-14", "", PLACE("kettle"), ""],
  ["Is a scone a biscuit that believed in itself?", "kerrie", "2025-09-14", "Genuinely unresolved", PLACE("kettle"), ""],
  ["We should get a tiny dog and name it Tuesday.", "abby", "2025-09-20", "", null, "Walking home"],
  ["The Palm House is just a greenhouse with ambition.", "abby", "2025-09-21", "", PLACE("botanic"), ""],
  ["You can't be grumpy holding a traybake.", "kerrie", "2025-10-04", "Scientifically tested", PLACE("market"), ""],
  ["That's not a hill, that's a commitment.", "kerrie", "2025-10-26", "Halfway up", PLACE("cavehill"), ""],
  ["Five more minutes means twenty in bookshop time.", "abby", "2025-11-15", "", PLACE("bookshop"), ""],
  ["Do not let me buy another tote bag.", "kerrie", "2025-11-15", "She bought another tote bag", PLACE("bookshop"), ""],
  ["Rain is just the sky being cosy.", "abby", "2025-11-21", "", null, "Under an awning"],
  ["Map? I am the map.", "kerrie", "2026-05-30", "We were not the map", PLACE("mournes"), ""],
  ["If you love someone you share the last scone. Roughly half.", "abby", "2025-09-14", "It was not half", PLACE("kettle"), ""],
  ["That sheep has seen things.", "kerrie", "2026-05-30", "", PLACE("mournes"), ""],
  ["Walking is just slow dancing with the street.", "abby", "2025-11-02", "", null, "Somewhere with streetlights"],
  ["We are absolutely the main characters of this bus.", "kerrie", "2025-11-08", "", null, "Upstairs, front seat"],
  ["One more chapter, then sleep.", "abby", "2025-12-03", "It was 2am", null, "Home"],
  ["I would fight a man for this soup.", "kerrie", "2025-12-12", "Wheaten bread on the side", PLACE("market"), ""],
  ["Let's be the kind of people who own a picnic blanket.", "abby", "2026-04-11", "", PLACE("botanic"), ""],
  ["This is my villain origin story. They ran out of oat milk.", "kerrie", "2026-01-17", "", PLACE("kettle"), ""],
  ["Hexagons. Why is it all hexagons.", "abby", "2026-08-09", "", PLACE("causeway"), ""],
  ["Remember this. No, really, write it down.", "kerrie", "2026-08-09", "So we did", PLACE("causeway"), ""],
  ["Red brick makes everything feel like a storybook.", "abby", "2025-09-16", "", null, "A side street"],
  ["I'm going to learn the accordion. Watch me.", "kerrie", "2026-02-02", "Nobody watched", null, "Kitchen"],
  ["Are we tourists or explorers? Explorers. Get the map out.", "abby", "2026-05-29", "", null, "Train"],
];

const colours: NoteColour[] = ["butter", "blush", "sky", "sage", "lilac", "kraft", "paper"];
const styles: NoteStyle[] = ["sticky", "sticky", "sticky", "scrap", "card"];

export const demoQuotes: Quote[] = (() => {
  const rand = seeded(20260101);
  const cols = 6;
  return quoteSeeds.map(([text, saidBy, date, context, placeId, locationName], i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      ...base(`quote-${i + 1}`, saidBy),
      text,
      saidBy,
      date,
      context,
      placeId,
      locationName,
      colour: colours[Math.floor(rand() * colours.length)],
      style: styles[Math.floor(rand() * styles.length)],
      x: Math.round(260 + col * 400 + (rand() - 0.5) * 140 + (row % 2) * 90),
      y: Math.round(220 + row * 420 + (rand() - 0.5) * 120),
      rotation: Math.round((rand() - 0.5) * 9 * 10) / 10,
      favourite: i % 5 === 0,
    };
  });
})();

/* ───────────────────────── memories (the archives) ───────────────────────── */

export const demoMemories: Memory[] = [
  {
    ...base("memory-kettle", "abby"),
    title: "The first window seat",
    date: "2025-09-14",
    placeId: PLACE("kettle"),
    body: "A demo memory: we pretended to read the menu for ten minutes and then ordered the same thing as always. The scone was not split evenly.",
    mood: "cosy",
    photos: [{ id: "demo-photo-1", src: "illustration:cafe", caption: "our table (drawn, not photographed)", alt: "Drawing of a café table with two cups and a pastry" }],
  },
  {
    ...base("memory-market", "kerrie"),
    title: "The great traybake ranking",
    date: "2025-10-04",
    placeId: PLACE("market"),
    body: "Made-up memory. Three stalls, one scoring system, zero impartiality. Caramel squares won. Fifteens want a recount.",
    mood: "silly",
    photos: [],
  },
  {
    ...base("memory-bookshop", "abby"),
    title: "Caught in the rain",
    date: "2025-11-15",
    placeId: PLACE("bookshop"),
    body: "Demo entry. Hid in a bookshop until the rain stopped. The rain did not stop. Came out with four books and a tote bag.",
    mood: "rainy",
    photos: [
      { id: "demo-photo-3", src: "illustration:rain", caption: "the walk there", alt: "Drawing of rain over brick houses and a streetlight" },
      { id: "demo-photo-4", src: "illustration:books", caption: "the damage", alt: "Drawing of a small stack of books" },
    ],
  },
  {
    ...base("memory-mournes", "kerrie"),
    title: "Mountain picnic",
    date: "2026-05-30",
    placeId: PLACE("mournes"),
    body: "A fictional day out. Sandwiches seasoned with wind. A sheep watched us eat the whole time and we felt judged.",
    mood: "golden",
    photos: [{ id: "demo-photo-5", src: "illustration:lighthouse", caption: "very windy", alt: "Drawing of a striped lighthouse on a dune" }],
  },
  {
    ...base("memory-causeway", "abby"),
    title: "Counting hexagons",
    date: "2026-08-09",
    placeId: PLACE("causeway"),
    body: "Demo memory. Got to 212 before giving up. Agreed the sea was showing off.",
    mood: "golden",
    photos: [{ id: "demo-photo-6", src: "illustration:coast", caption: "", alt: "Drawing of stepping-stone rocks by the sea" }],
  },
];

export const demoDates: MeaningfulDate[] = [
  { ...base("date-first"), title: "The first coffee", date: "2025-09-14", yearly: true, note: "Fictional. Window seat, uneven scone.", townSpot: "pavement", townLabel: "us, here" },
  { ...base("date-keys", "kerrie"), title: "Spare key handed over", date: "2026-02-14", yearly: false, note: "Demo entry. Very casual about it. Not casual at all.", townSpot: "", townLabel: "" },
  { ...base("date-dog"), title: "Met the dog", date: "--10-11", yearly: true, note: "Made up, and saved without a year on purpose.", townSpot: "lamp", townLabel: "" },
];

/* ───────────────────────── wishlist ───────────────────────── */

const wish = (
  id: string,
  title: string,
  kind: "place" | "thing",
  addedBy: Person,
  placeName = "",
  notes = "",
  done = false,
  doneDate = "",
): Wish => ({ ...base(`wish-${id}`, addedBy), title, kind, addedBy, placeName, notes, done, doneDate });

export const demoWishes: Wish[] = [
  wish("donegal", "A weekend on the Donegal coast", "place", "kerrie", "Donegal", "Wild beaches, a flask of something hot."),
  wish("edinburgh", "Edinburgh in December", "place", "abby", "Edinburgh", "Christmas lights and too many stairs."),
  wish("kayak", "Kayak on the lough", "thing", "abby", "", "Without falling in. Ideally."),
  wish("wheaten", "Learn to make proper wheaten bread", "thing", "kerrie", "", "Buttermilk is involved. That's all we know."),
  wish("sunrise", "Watch a sunrise at the coast", "place", "kerrie", "North coast", "Set three alarms."),
  wish("pottery", "Take a pottery class together", "thing", "abby", "", "Make two terrible mugs."),
  wish("picnic", "Own an actual picnic basket", "thing", "abby", "", "", true, "2026-04-11"),
  wish("soup", "Find the best bowl of soup in town", "thing", "kerrie", "", "Ongoing research.", true, "2025-12-12"),
];

/* ───────────────────────── cafés & bakeries (stored once) ───────────────────────── */

const est = (key: string, name: string, location: string, extra: Partial<Establishment> = {}): Establishment => ({
  ...base(`est-${key}`),
  name,
  location,
  favourite: false,
  wantCafe: false,
  marker: "",
  notes: "",
  ...extra,
});
const EST = (key: string) => `demo-est-${key}`;

export const demoEstablishments: Establishment[] = [
  est("kettle", "The Tin Kettle", "Main road", { favourite: true, marker: "first coffee" }),
  est("bramble", "Bramble & Bean", "University quarter"),
  est("gull", "The Hungry Gull", "On the north coast"),
  est("saltbox", "Saltbox Coffee", "Down by the docks", { wantCafe: true, notes: "Apparently the cinnamon knots are enormous." }),
  est("moth", "Night Moth", "Somewhere in the city centre", { wantCafe: true, notes: "Open late. Suspicious. Exciting." }),
  est("fiddle", "Flour & Fiddle", "Main road"),
  est("cupboard", "The Crumb Cupboard", "Behind the market"),
  est("batch", "Batch & Co.", "University quarter"),
  est("rye", "Rye Society", "Across the river"),
  est("farl", "Farl & Feather", ""),
];

/* ───────────────────────── the coffee trail ───────────────────────── */

const visit = (key: string, by: Person, place: string, date: string, orderAbby: string, orderKerrie: string, scoreAbby: number | null, scoreKerrie: number | null, yum: number, notes: string, extra: Partial<CafeVisit> = {}): CafeVisit => ({
  ...base(`cafe-${key}`, by),
  establishmentId: EST(place),
  cafe: "",
  location: "",
  status: "visited",
  date,
  orderAbby,
  orderKerrie,
  order: "",
  scoreAbby,
  scoreKerrie,
  yum,
  notes,
  photos: [],
  ...extra,
});

export const demoCafeVisits: CafeVisit[] = [
  visit("kettle-1", "abby", "kettle", "2025-09-14", "Flat white", "Oat latte, extra hot", 9, 8, 5, "Fictional. The window seat. The scone situation.", {
    photos: [{ id: "demo-photo-cafe-1", src: "illustration:cafe", caption: "drawn from memory", alt: "Drawing of a café table with two cups" }],
  }),
  visit("kettle-2", "kerrie", "kettle", "2026-03-02", "Flat white", "Chai", 8, 9, 4, "Made up. Same table. Obviously."),
  visit("bramble", "kerrie", "bramble", "2025-10-12", "Cortado", "Hot chocolate", 7, 8, 3, "Demo. Loud music, great cake, nowhere to put your elbows."),
  visit("gull", "abby", "gull", "2026-08-09", "Americano", "Flat white", 6, 7, 3, "Fictional. A seagull tried to join us."),
  visit("batch", "abby", "batch", "2026-06-20", "", "", null, null, 0, "Demo. A bakery that also does coffee: it's on both lists, stored once.", { order: "Iced latte" }),
  visit("bramble-2", "kerrie", "bramble", "", "", "", null, null, 0, "Made up. We forgot to write the date down.", { order: "Flat white" }),
];

/* ───────────────────────── the cookie club ───────────────────────── */

const cookie = (
  key: string,
  by: Person,
  bakery: string,
  cookieType: string,
  price: number | null,
  date: string,
  scoreAbby: number | null,
  scoreKerrie: number | null,
  yum: number,
  comments: string,
): Cookie => ({ ...base(`cookie-${key}`, by), bakery, cookieType, price, date, scoreAbby, scoreKerrie, yum, comments, photos: [] });

export const demoCookies: Cookie[] = [
  cookie("brownbutter", "abby", "Flour & Fiddle", "Brown butter choc chunk", 3.2, "2025-10-18", 9, 10, 5, "Fictional. Gooey in the middle, crisp edge. A perfect object."),
  cookie("redvelvet", "kerrie", "Flour & Fiddle", "Red velvet & white choc", 3.4, "2025-11-29", 7, 8, 4, "Demo. Pretty. Slightly too pleased with itself."),
  cookie("oat", "abby", "The Crumb Cupboard", "Oat & raisin", 2.5, "2026-01-10", 5, 6, 2, "Made up. Raisins, again, pretending to be chocolate."),
  cookie("pistachio", "kerrie", "The Crumb Cupboard", "Pistachio & raspberry", 3.8, "2026-03-14", 9, 8, 4, "Fictional. Green. Pink. Correct."),
  cookie("triple", "abby", "Batch & Co.", "Triple chocolate", 3.0, "2026-06-20", 8, 9, 5, "Demo. Structurally more chocolate than cookie."),
  cookie("ginger", "kerrie", "Batch & Co.", "Stem ginger", 2.8, "2026-11-02", 6, 9, 3, "Made up. One of us loved it. One of us is wrong."),
];

/* ───────────────────────── the bakery list ───────────────────────── */

const bakery = (key: string, place: string, status: Bakery["status"], favourite: boolean, scoreAbby: number | null, scoreKerrie: number | null, yum: number, visitDates: string, notes: string, by: Person = "abby"): Bakery => ({
  ...base(`bakery-${key}`, by),
  establishmentId: EST(place),
  name: "",
  location: "",
  status,
  favourite,
  scoreAbby,
  scoreKerrie,
  yum,
  visitDates,
  notes,
});

export const demoBakeries: Bakery[] = [
  bakery("fiddle", "fiddle", "visited", true, 10, 9, 5, "2025-10-18, 2025-11-29, 2026-02-07", "Fictional. Ask for whatever just came out of the oven."),
  bakery("cupboard", "cupboard", "visited", false, 7, 8, 3, "2026-01-10, 2026-03-14", "Demo. Tiny shop, huge sausage rolls.", "kerrie"),
  bakery("batch", "batch", "visited", false, 8, 8, 4, "2026-06-20, 2026-11-02", "Made up. Queue round the corner on Saturdays."),
  bakery("rye", "rye", "want", false, null, null, 0, "", "Supposedly the best sourdough in the city.", "kerrie"),
  bakery("farl", "farl", "want", false, null, null, 0, "", "Soda farls straight off the griddle, apparently."),
];

/* ───────────────────────── days out ───────────────────────── */

export const demoOutings: Outing[] = [
  { ...base("outing-hill", "kerrie"), title: "Up the big hill", date: "2025-10-26", where: "Cave Hill", notes: "Fictional. Wrong path, right view.", yum: 4, photos: [] },
  { ...base("outing-market"), title: "Market morning", date: "2025-10-04", where: "The Saturday Market", notes: "Demo. Ate our way round, clockwise.", yum: 5, photos: [] },
  { ...base("outing-coast", "kerrie"), title: "Coast road, windows down", date: "2026-08-09", where: "North coast", notes: "Made up. Four stops for ice cream, one for petrol.", yum: 5, photos: [] },
  { ...base("outing-mournes"), title: "Mountain picnic", date: "2026-05-30", where: "Mourne Mountains", notes: "Fictional. The judgemental sheep.", yum: 3, photos: [] },
];

/* ───────────────────────── the dictionary ───────────────────────── */

const word = (key: string, by: Person, w: string, pronunciation: string, partOfSpeech: string, definition: string, example: string, origin: string): Word => ({
  ...base(`word-${key}`, by),
  word: w,
  pronunciation,
  partOfSpeech,
  definition,
  example,
  origin,
});

export const demoWords: Word[] = [
  word("snoggle", "kerrie", "snoggle", "SNOG-ul", "verb", "To burrow further into a blanket when someone suggests leaving the house.", "“Don't snoggle, the bus is in four minutes.”", "Demo entry. Origin unclear, probably a Tuesday."),
  word("bramblehour", "abby", "bramblehour", "BRAM-bul-ow-er", "noun", "The late-afternoon hour when the light goes gold and every café looks like a good idea.", "“It's bramblehour, we have to go somewhere.”", "Fictional. Coined in a queue."),
  word("plinth", "kerrie", "plinth", "plinth", "noun", "Any flat surface the dog has decided is his.", "“He's on the plinth again.” (the plinth was the sofa)", "Made up. The dog would like it noted he disagrees."),
  word("crumbtax", "abby", "crumb tax", "krum taks", "noun", "The portion of any pastry claimed by the person who didn't order one.", "“That's not half, that's crumb tax plus interest.”", "Demo entry. Legally binding."),
];

/* ───────────────────────── the town itself ───────────────────────── */

const landmark = (
  key: string,
  name: string,
  subtitle: string,
  archetype: Landmark["archetype"],
  district: Landmark["district"],
  order: number,
  colour: string,
  note: string,
  extra: Partial<Pick<Landmark, "owner" | "plaque" | "nextTo">> = {},
): Landmark => ({ ...base(`landmark-${key}`), name, subtitle, archetype, district, order, colour, note, owner: "", plaque: "", nextTo: "", ...extra });

/** Marks rows added to the seed later, so existing browsers pick them up (see LocalRepository). */
const since2 = <T extends { createdAt: string }>(r: T): T => ({ ...r, createdAt: "2026-12-16T00:00:00.000Z" });

/** Placeholder buildings. The real ones live in the private data file. */
export const demoLandmarks: Landmark[] = [
  landmark("a-house", "Abby's", "No. 14, Larkspur Terrace", "house", "town", 1, "#2f5a4e", "Fictional address. Green door, wonky gate, a dog at the window."),
  landmark("first-cafe", "The Tin Kettle", "where it all started", "cafe", "town", 2, "#2d3e57", "Fictional café. First coffee, uneven scone.", { plaque: "first coffee" }),
  landmark("bakery", "Flour & Fiddle", "favourite bakery", "bakery", "town", 3, "#b5542f", "Made up. Ask for whatever just came out of the oven."),
  landmark("k-house", "Kerrie's", "Gooseberry Row", "house", "town", 4, "#7a2e2a", "Made-up street. Red door, plants in every window."),
  landmark("pub", "The Grand Old Duke", "known locally as The Big One", "pub", "town", 5, "#1f3b33", "Demo pub. Beer garden, sticky tables, one excellent dog."),
  landmark("snug", "The Snug", "the little one next door", "snug", "town", 6, "#6b2e2a", "Made up. Four stools and a dartboard.", { nextTo: "demo-landmark-pub" }),
  landmark("uni", "The University", "lectures, libraries, panic", "university", "town", 7, "#8a3b2b", "Placeholder. Both of us, different years, same library."),
  since2(landmark("tower", "Number One, Big Street", "one of us works in here", "tower", "city", 1, "#33465b", "Made up. Forty floors, one good coffee machine.")),
  since2(landmark("office", "The Kind Office", "the other one works in here", "office", "city", 2, "#5d7859", "Fictional. The biscuit tin is never empty.")),
  landmark("home", "The Family House", "out past the lough", "detached", "afield", 1, "#2f5a4e", "Fictional. Sunday dinners and a long driveway."),
  landmark("local", "The Crossroads Inn", "the local", "cottage", "afield", 2, "#6b2e2a", "Made up. A fire, a quiz, a lot of opinions.", { owner: "a man everyone calls Dessie" }),
  landmark("coast", "The North Coast", "where the first degree happened", "seaside", "coast", 1, "#33465b", "Demo. Wind, chips, lectures in that order."),
  landmark("friends", "The Friends' Place", "dinners & board games", "cottage", "afield", 4, "#7b5a2b", "Placeholder. Someone always loses at cards."),
];

/**
 * Default words for the town's signs and microcopy. These are deliberately
 * generic: the real phrases are private and load from the data layer.
 */
export const LEXICON_DEFAULTS = {
  townName: "Realville",
  /** People only: the dog lives here but isn't counted. */
  population: "2",
  /** The swinging plank under the entrance sign. */
  tagline: "mind the dog",
  outingsName: "days out",
  outingsSub: "a log of going places together",
  ratingWord: "yummm",
  secretWord: "boop",
  secretName: "the thing in the drain",
  dogName: "the dog",
  dogLines: "boof.|*sniffs your shoe*|has found a stick|would like a biscuit|is a good boy|*sits*",
  /** Things people say when they've been standing about for a while. */
  chatLines: "is it coffee time?|I could eat a cookie|five more minutes|did you lock the door?|that cloud looks like a duck|hello you",
  /** The button that sends both characters out together. */
  togetherName: "both of us",
  busNumber: "4",
  busName: "Town Bus",
  coachNumber: "C1",
  coachName: "Long Coach",
  /** What the stops are called, from the gates outwards. */
  stopGates: "The gates",
  stopMain: "Main Street",
  stopCity: "City centre",
  stopPark: "The park",
  stopAfield: "Out afield",
  /** Where the coach ends up. */
  farCity: "The Big City",
  farCitySub: "end of the line",
  coffeeName: "the coffee trail",
  beachName: "the beach",
  pubName: "the pub",
  cafeGame: "Make a coffee",
  gazetteName: "The Realville Gazette",
  gazetteMotto: "all the news that fits, and some that doesn't",
} as const;

export type LexiconKey = keyof typeof LEXICON_DEFAULTS;

/** Empty by default: the lexicon collection only stores overrides. */
export const demoLexicon: LexiconEntry[] = [];

/* ───────────────────────── radio ───────────────────────── */

/** N days before today, so the demo radio always has something recent on air. */
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const song = (key: string, person: Person, ago: number, title: string, artist: string, note: string, extra: Partial<Song> = {}): Song => ({
  ...base(`song-${key}`, person), title, artist, url: "", date: daysAgo(ago), person, note, favourite: false, monthPick: false, ...extra,
});

/** Invented songs by invented bands. */
export const demoSongs: Song[] = [
  song("kettle", "kerrie", 0, "Kettle's On", "The Damp Coats", "Made up. Goes off at 2:14."),
  song("bus", "abby", 1, "Last Bus, Wrong Bus", "Glider Lane", "Fictional. For looking out of windows."),
  song("crumb", "kerrie", 1, "Crumbs in the Duvet", "Soft Launch", "Demo. A cry for help with a good bassline.", { favourite: true }),
  song("gull", "abby", 3, "Gull Stole My Chips", "North Coast Social", "Made up. Based on a true story.", { favourite: true, monthPick: true }),
  song("drizzle", "kerrie", 34, "Drizzle (Extended Mix)", "Umbrella Inversion", "Demo. Eleven minutes. No notes."),
];

/* ───────────────────────── cinema ───────────────────────── */

const screening = (key: string, title: string, kind: Screening["kind"], status: Screening["status"], extra: Partial<Screening> = {}): Screening => ({
  ...base(`screen-${key}`), title, kind, status, season: null, episode: null, where: "", url: "", favourite: false, finished: "", notes: "", scoreAbby: null, scoreKerrie: null, ...extra,
});

/** Invented films and programmes. */
export const demoScreenings: Screening[] = [
  screening("lough", "Murder at the Lough Shore", "tv", "watching", { season: 2, episode: 4, where: "the sofa", notes: "Demo. It was the ferryman. It's always the ferryman." }),
  screening("bread", "The Great Sourdough Heist", "film", "watched", { favourite: true, finished: "2026-10-04", scoreAbby: 9, scoreKerrie: 8, notes: "Made up. We stood up and clapped." }),
  screening("pylon", "Pylons: A Love Story", "documentary", "watched", { finished: "2026-08-19", scoreAbby: 8, scoreKerrie: 3, notes: "Fictional. Opinion was divided." }),
  screening("goose", "Goose Season", "film", "want", { notes: "Demo. The goose is not the villain." }),
  screening("archive", "Cold Archive", "tv", "want", { notes: "Made up. Eight episodes, one filing cabinet." }),
  screening("moss", "Moss", "documentary", "want", { notes: "Fictional. Ninety minutes. Moss." }),
];

/* ───────────────────────── links ───────────────────────── */

export const demoLinks: SharedLink[] = [];

/* ───────────────────────── outfits ───────────────────────── */

/** Stand-in looks until there are photographs to draw from. */
export const DEFAULT_OUTFITS: Record<Person, Omit<Outfit, keyof ReturnType<typeof base>>> = {
  abby: { skin: "#f1cdb0", hair: "long", hairColour: "#7a4a2c", top: "coat", topColour: "#2f5a4e", legColour: "#33465b", shoeColour: "#f6ecd8", hat: "beanie", hatColour: "#d8a748", extra: "tote" },
  kerrie: { skin: "#f1cdb0", hair: "bob", hairColour: "#3a2a24", top: "stripes", topColour: "#a9553f", legColour: "#4a3b4f", shoeColour: "#3b2b22", hat: "none", hatColour: "#6f8ea6", extra: "scarf" },
};
