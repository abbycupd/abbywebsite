/**
 * Domain model for the private Abby & Kerrie section.
 *
 * Every record is flat on purpose: simple named fields that the database can
 * merge one at a time, so two people editing different parts of the same thing
 * both keep their change. Keep new fields primitive (string / number / boolean
 * / null); photos are the one exception.
 */

export type Person = "abby" | "kerrie";

export const PEOPLE: Record<Person, { name: string; initial: string }> = {
  abby: { name: "Abby", initial: "A" },
  kerrie: { name: "Kerrie", initial: "K" },
};

export const PERSON_IDS = Object.keys(PEOPLE) as Person[];

export interface BaseRecord {
  id: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp — used for "last write wins" checks later
  createdBy: Person | null;
  updatedBy: Person | null;
}

/* ───────────────────────── notices ───────────────────────── */

export type NoteColour = "butter" | "blush" | "sky" | "sage" | "lilac" | "kraft" | "paper";
export type NoteStyle = "sticky" | "scrap" | "card";

export const NOTE_COLOURS: { id: NoteColour; label: string; hex: string }[] = [
  { id: "butter", label: "Butter", hex: "#F3DB8C" },
  { id: "blush", label: "Blush", hex: "#F1BCAA" },
  { id: "sky", label: "Sky", hex: "#BED4DE" },
  { id: "sage", label: "Sage", hex: "#CADBB0" },
  { id: "lilac", label: "Lilac", hex: "#D8C8E1" },
  { id: "kraft", label: "Kraft", hex: "#D8BD95" },
  { id: "paper", label: "Paper", hex: "#F8F2E4" },
];

export const NOTE_STYLES: { id: NoteStyle; label: string }[] = [
  { id: "sticky", label: "Sticky note" },
  { id: "scrap", label: "Torn scrap" },
  { id: "card", label: "Index card" },
];

export interface Quote extends BaseRecord {
  text: string;
  saidBy: Person;
  date: string; // YYYY-MM-DD
  context: string;
  placeId: string | null; // optional link to a Place on the map
  locationName: string; // free text, used when there's no Place
  colour: NoteColour;
  style: NoteStyle;
  x: number; // position on the board, in board pixels
  y: number;
  rotation: number; // degrees
  favourite: boolean;
}

/* ───────────────────────── map ───────────────────────── */

export type PlaceKind = "city" | "cafe" | "park" | "coast" | "landmark" | "home" | "food" | "other";

export const PLACE_KINDS: { id: PlaceKind; label: string }[] = [
  { id: "cafe", label: "Café" },
  { id: "city", label: "Town / city" },
  { id: "park", label: "Park" },
  { id: "coast", label: "Coast" },
  { id: "landmark", label: "Landmark" },
  { id: "food", label: "Good food" },
  { id: "home", label: "Home" },
  { id: "other", label: "Somewhere else" },
];

export interface Place extends BaseRecord {
  name: string; // real location name, e.g. "Boston Public Garden"
  region: string; // e.g. "Boston, MA"
  lat: number | null; // optional real coordinates
  lng: number | null;
  mapX: number; // position on the illustrated map (not geographic)
  mapY: number;
  kind: PlaceKind;
  firstVisited: string; // YYYY-MM-DD, orders the winding path
  note: string;
}

/* ───────────────────────── memories ───────────────────────── */

/**
 * `src` is one of:
 *   - `illustration:<name>` → a built-in drawing (used for demo data)
 *   - `data:image/...`      → a downscaled image kept in this browser (prototype)
 *   - `bucket:<path>`       → a file in our private storage bucket (signed-in only)
 *   - `art/<file>`          → a file beside the private local preview
 */
export interface Photo {
  id: string;
  src: string;
  caption: string;
  alt: string;
}

export type Mood = "sunny" | "cosy" | "rainy" | "silly" | "golden";

export const MOODS: { id: Mood; label: string }[] = [
  { id: "sunny", label: "Sunny" },
  { id: "cosy", label: "Cosy" },
  { id: "rainy", label: "Rainy" },
  { id: "silly", label: "Silly" },
  { id: "golden", label: "Golden" },
];

export interface Memory extends BaseRecord {
  title: string;
  date: string; // YYYY-MM-DD
  placeId: string | null;
  body: string;
  mood: Mood;
  photos: Photo[];
}

/* ───────────────────────── wishlist ───────────────────────── */

export type WishKind = "place" | "thing";

export interface Wish extends BaseRecord {
  title: string;
  kind: WishKind;
  notes: string;
  placeName: string;
  addedBy: Person;
  done: boolean;
  doneDate: string; // YYYY-MM-DD or ""
}

/* ───────────────────────── logbooks ───────────────────────── */

/** Individual 0–10 scores. null = hasn't rated yet. */
export interface Scores {
  scoreAbby: number | null;
  scoreKerrie: number | null;
}

/**
 * A café or bakery, stored once. Coffee visits and Bakery List entries point
 * at it by `establishmentId`, so a place that is both (a bakery that also
 * pours a good flat white) appears on both lists without being duplicated.
 */
export interface Establishment extends BaseRecord {
  name: string;
  location: string; // "" when we haven't noted it
  favourite: boolean; // a favourite on the Coffee Trail
  wantCafe: boolean; // on the "still to try" list (cleared once we visit)
  marker: string; // a small stamp, e.g. "first date"; "" for none
  notes: string;
}

/** The Coffee Trail: one row per visit. */
export interface CafeVisit extends BaseRecord, Scores {
  establishmentId: string;
  /** Older rows only: the café's name before establishments existed. */
  cafe: string;
  location: string;
  /** Older rows only: "want" rows are migrated to `Establishment.wantCafe`. */
  status: "visited" | "want";
  date: string; // YYYY-MM-DD, or "" when we don't know
  orderAbby: string;
  orderKerrie: string;
  /** An order we noted without saying whose it was. */
  order: string;
  yum: number; // the house "how good was it" letter-meter, 0..word length
  notes: string;
  photos: Photo[];
}

/** The Cookie Club: cookies only, not general bakes. */
export interface Cookie extends BaseRecord, Scores {
  bakery: string; // where we bought it
  cookieType: string;
  price: number | null; // GBP
  date: string;
  yum: number;
  comments: string;
  photos: Photo[];
}

/** A Bakery List entry for an establishment. `visitDates` is a comma-separated list so it stays one cell. */
export interface Bakery extends BaseRecord, Scores {
  establishmentId: string;
  /** Older rows only: the bakery's name before establishments existed. */
  name: string;
  location: string;
  status: "visited" | "want";
  favourite: boolean;
  yum: number;
  visitDates: string;
  notes: string;
}

/** The shared outing logger (its display name lives in the private lexicon). */
export interface Outing extends BaseRecord {
  title: string;
  date: string;
  where: string;
  notes: string;
  yum: number;
  photos: Photo[];
}

/** The town dictionary. */
export interface Word extends BaseRecord {
  word: string;
  pronunciation: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  origin: string;
}

/** Where a date can show up in the town itself. */
export type TownSpot = "" | "pavement" | "lamp";

export const TOWN_SPOTS: { id: TownSpot; label: string }[] = [
  { id: "", label: "not in town" },
  { id: "pavement", label: "scratched in the pavement" },
  { id: "lamp", label: "a plaque on a lamp post" },
];

/** Meaningful dates, shown in the Archives (and, if chosen, around town). */
export interface MeaningfulDate extends BaseRecord {
  title: string;
  /** YYYY-MM-DD, or --MM-DD when we only know the day and month. */
  date: string;
  yearly: boolean;
  note: string;
  townSpot: TownSpot;
  /** Short words for the town detail, e.g. initials; "" uses the date alone. */
  townLabel: string;
}

/* ───────────────────────── the town itself ───────────────────────── */

export type Archetype = "house" | "cafe" | "bakery" | "pub" | "snug" | "university" | "tower" | "office" | "cottage" | "seaside" | "detached";

export const ARCHETYPES: { id: Archetype; label: string }[] = [
  { id: "house", label: "Terraced house" },
  { id: "cafe", label: "Café" },
  { id: "bakery", label: "Bakery" },
  { id: "pub", label: "Big old pub" },
  { id: "snug", label: "Little pub" },
  { id: "university", label: "University" },
  { id: "tower", label: "Glass tower" },
  { id: "office", label: "Friendly office" },
  { id: "cottage", label: "Country cottage" },
  { id: "seaside", label: "Seaside town" },
  { id: "detached", label: "House with a garden" },
];

/**
 * A personal building in town. Names, notes and which street it's on are
 * private data: they never appear in the code, only in the data layer.
 */
export type District = "town" | "city" | "afield" | "coast";

export const DISTRICTS: { id: District; label: string }[] = [
  { id: "town", label: "Main Street" },
  { id: "city", label: "The city" },
  { id: "afield", label: "Out afield" },
  { id: "coast", label: "The coast" },
];

/** What's behind a personal building's door. "" picks whatever suits the building. */
export type RoomId = "" | "none" | "house" | "pub" | "quiz" | "barista" | "bakeries" | "library" | "beach";

export const ROOMS: { id: RoomId; label: string }[] = [
  { id: "", label: "whatever suits it" },
  { id: "none", label: "just a plaque" },
  { id: "house", label: "a house you can decorate" },
  { id: "pub", label: "the pub, with the pool table" },
  { id: "quiz", label: "the pub quiz" },
  { id: "barista", label: "the coffee-making game" },
  { id: "bakeries", label: "the bakery list" },
  { id: "library", label: "the library" },
  { id: "beach", label: "the surf shack" },
];

export interface Landmark extends BaseRecord {
  name: string;
  subtitle: string;
  archetype: Archetype;
  district: District;
  order: number;
  colour: string; // door / accent colour
  note: string;
  owner: string; // who runs it, if that's part of the joke; "" for none
  /** A few words on a small wall plaque, e.g. "first date"; "" for none. */
  plaque: string;
  /** Sit right beside another building (its id) instead of taking a slot. */
  nextTo: string;
  room?: RoomId;
}

/* ───────────────────────── radio, cinema, links ───────────────────────── */

/** One song on Realville Radio: somebody's Banger of the Day for `date`. */
export interface Song extends BaseRecord {
  title: string;
  artist: string;
  url: string; // a link to a music service; we never host music
  date: string; // YYYY-MM-DD
  person: Person;
  note: string;
  favourite: boolean;
  monthPick: boolean; // Banger of the Month (one per month)
}

export type ScreenKind = "film" | "tv" | "documentary";
export type ScreenStatus = "want" | "watching" | "watched";

/** Something to watch at the cinema. */
export interface Screening extends BaseRecord, Scores {
  title: string;
  kind: ScreenKind;
  status: ScreenStatus;
  season: number | null;
  episode: number | null;
  where: string; // "the sofa", a streaming service…
  url: string;
  favourite: boolean;
  finished: string; // YYYY-MM-DD or ""
  notes: string;
}

/** A link we use together. `id: "playlist"` is the radio's shared playlist. */
export interface SharedLink extends BaseRecord {
  label: string;
  url: string;
  note: string;
  /** Which shelf it sits on: "games" in the arcade, "travel" in the agency, "" for neither. */
  shelf?: string;
}

/** The one thing a room is making a fuss of. `id` is the room ("song", "film"). */
export interface Feature extends BaseRecord {
  title: string;
  by: string;
  url: string;
  note: string;
}

/* ───────────────────────── the library ───────────────────────── */

export type Whose = Person | "both";
export const WHOSE: { id: Whose; label: string }[] = [
  { id: "abby", label: "Abby" },
  { id: "kerrie", label: "Kerrie" },
  { id: "both", label: "both of us" },
];

export type BookStatus = "want" | "reading" | "read";
export interface Book extends BaseRecord, Scores {
  title: string;
  author: string;
  status: BookStatus;
  reader: Whose;
  favouriteAbby: boolean;
  favouriteKerrie: boolean;
  /** Who it's being pressed on, and why. */
  recommendTo: "" | Person;
  recommendWhy: string;
  finished: string;
  colour: string;
  notes: string;
}

export interface Passage extends BaseRecord {
  text: string;
  bookId: string; // "" when it isn't on our shelves
  source: string; // used when there's no book
  page: string;
  note: string;
}

/* ───────────────────────── scores & matches ───────────────────────── */

export type GameId = "snake" | "hockey" | "memory" | "word" | "noughts" | "connect4" | "pool" | "quiz" | "coffee";

/** One person's record at one game. `id` is `<game>:<person>`. Only they can write it. */
export interface GameScore extends BaseRecord {
  game: GameId;
  person: Person;
  best: number; // never goes down
  plays: number; // never goes down
  wins: number;
  state: string; // anything else the game wants to remember, as JSON
}

/** A two-player game played by post: you take your go, they take theirs whenever. */
export interface Match extends BaseRecord {
  game: "noughts" | "connect4" | "pool";
  startedBy: Person;
  turn: Person | ""; // "" once it's over
  winner: Person | "draw" | "";
  moves: string; // the game's own notation
}

export interface QuizQuestion extends BaseRecord {
  question: string;
  answer: string;
  wrongA: string;
  wrongB: string;
  wrongC: string;
}

/* ───────────────────────── away from home ───────────────────────── */

export type TripStatus = "want" | "planned" | "been";
export interface Trip extends BaseRecord {
  place: string;
  country: string;
  status: TripStatus;
  from: string;
  to: string;
  ideas: string;
  notes: string;
  url: string;
  favourite: boolean;
  photos: Photo[];
}

export interface Beach extends BaseRecord, Scores {
  name: string;
  location: string;
  status: "want" | "been";
  favourite: boolean;
  notes: string;
  photos: Photo[];
}

export interface Dip extends BaseRecord {
  kind: "visit" | "walk" | "swim";
  beachId: string;
  title: string; // for walks that aren't a beach
  date: string;
  km: number | null;
  degrees: number | null;
  establishmentId: string; // the café afterwards
  notes: string;
  photos: Photo[];
}

/* ───────────────────────── home ───────────────────────── */

export type FoodKind = "favourite" | "snack" | "takeaway" | "restaurant" | "try" | "shopping";
export interface Food extends BaseRecord {
  name: string;
  kind: FoodKind;
  whose: Whose;
  order: string; // the usual
  notes: string;
  done: boolean;
}

export interface Recipe extends BaseRecord, Scores {
  title: string;
  status: "made" | "want";
  ingredients: string;
  method: string;
  url: string;
  lastMade: string;
  notes: string;
  photos: Photo[];
}

export interface Magnet extends BaseRecord {
  text: string;
  shape: "note" | "letter" | "heart" | "lemon" | "boat" | "bone";
  colour: string;
  x: number; // 0..100 across the door
  y: number;
}

export interface PlanEvent extends BaseRecord {
  title: string;
  date: string;
  time: string;
  whose: Whose;
  notes: string;
}

/** What's in one spot of one room. `id` is `<landmark id>:<spot>`. */
export interface Decor extends BaseRecord {
  house: string;
  spot: string;
  item: string;
  colour: string;
}

/* ───────────────────────── post & pictures ───────────────────────── */

export interface Letter extends BaseRecord {
  from: Person;
  to: Person;
  kind: "letter" | "postcard" | "note";
  subject: string;
  body: string;
  /** Not to be opened before this day; "" for straight away. */
  openOn: string;
  openedAt: string; // only the person it's for can set this
  kept: boolean;
}

/** Private artwork: our character sheets. The pictures live in private storage. */
export interface Artwork extends BaseRecord {
  src: string;
  parts: string; // the colouring-in mask, or ""
  sheet: "person" | "dog" | "picture";
  title: string;
}

/* ───────────────────────── characters & games ───────────────────────── */

/** What somebody is wearing. `id` is the person. */
export interface Outfit extends BaseRecord {
  skin: string;
  hair: "long" | "bob" | "bun" | "short";
  hairColour: string;
  top: "jumper" | "stripes" | "coat" | "dungarees";
  topColour: string;
  legColour: string;
  shoeColour: string;
  hat: "none" | "beanie" | "bucket" | "baker";
  hatColour: string;
  extra: "none" | "scarf" | "tote" | "headphones" | "glasses" | "apron";
  /** Dyes for the drawn characters; "" leaves them as they were drawn. */
  dyeTop?: string;
  dyeLegs?: string;
  dyeShoes?: string;
  dyeKnit?: string;
}

/**
 * One person's progress in the cookie game. `id` is the person. The numbers
 * the leaderboard needs are columns; the rest is a JSON string.
 */
export interface BakeSave extends BaseRecord {
  total: number; // all-time cookies baked; never goes down
  week: string; // Monday of the week `weekTotal` counts
  weekTotal: number;
  state: string;
}

/** Private words & phrases used in the town's signs and microcopy (id = key). */
export interface LexiconEntry extends BaseRecord {
  value: string;
}

/* ───────────────────────── collections ───────────────────────── */

export interface CollectionMap {
  quotes: Quote;
  places: Place;
  memories: Memory;
  wishes: Wish;
  establishments: Establishment;
  cafeVisits: CafeVisit;
  cookies: Cookie;
  bakeries: Bakery;
  outings: Outing;
  words: Word;
  dates: MeaningfulDate;
  landmarks: Landmark;
  lexicon: LexiconEntry;
  songs: Song;
  screenings: Screening;
  links: SharedLink;
  outfits: Outfit;
  bakes: BakeSave;
  features: Feature;
  books: Book;
  passages: Passage;
  scores: GameScore;
  matches: Match;
  quiz: QuizQuestion;
  trips: Trip;
  beaches: Beach;
  dips: Dip;
  foods: Food;
  recipes: Recipe;
  magnets: Magnet;
  plans: PlanEvent;
  decor: Decor;
  letters: Letter;
  artwork: Artwork;
}

export type CollectionName = keyof CollectionMap;

export const COLLECTIONS: CollectionName[] = [
  "quotes",
  "places",
  "memories",
  "wishes",
  "establishments",
  "cafeVisits",
  "cookies",
  "bakeries",
  "outings",
  "words",
  "dates",
  "landmarks",
  "lexicon",
  "songs",
  "screenings",
  "links",
  "outfits",
  "bakes",
  "features",
  "books",
  "passages",
  "scores",
  "matches",
  "quiz",
  "trips",
  "beaches",
  "dips",
  "foods",
  "recipes",
  "magnets",
  "plans",
  "decor",
  "letters",
  "artwork",
];

/** Collections whose records carry a `photos` array (stored in their own tab later). */
export const PHOTO_COLLECTIONS = ["memories", "cafeVisits", "cookies", "outings", "trips", "beaches", "dips", "recipes"] as const;
