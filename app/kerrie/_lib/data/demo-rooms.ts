/**
 * FICTIONAL DEMONSTRATION DATA for the newer rooms. None of this is real: see
 * the note at the top of demo-data.ts. The private town never sees any of it.
 */
import type { Beach, Book, Dip, Feature, Food, Letter, Magnet, Passage, Person, PlanEvent, QuizQuestion, Recipe, Trip } from "../types";

const T = "2026-01-01T00:00:00.000Z";
const base = (id: string, by: Person = "abby") => ({ id: `demo-${id}`, createdAt: T, updatedAt: T, createdBy: by, updatedBy: by });
const NO_SCORES = { scoreAbby: null, scoreKerrie: null };
const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const demoFeatures: Feature[] = [
  { ...base("feature"), id: "song", title: "Kettle's On", by: "The Damp Coats", url: "", note: "Made up. The B-side is just the kettle." },
  { ...base("feature"), id: "film", title: "Goose Season", by: "", url: "", note: "Demo. Bring a blanket." },
];

export const demoBooks: Book[] = [
  { ...base("book-tide"), title: "A Short History of Puddles", author: "Fern Invented", status: "read", reader: "both", favouriteAbby: true, favouriteKerrie: false, ...NO_SCORES, scoreAbby: 8, scoreKerrie: 7, recommendTo: "", recommendWhy: "", finished: "2026-05-02", colour: "#33465b", notes: "Made up. Deeper than it looks." },
  { ...base("book-hen", "kerrie"), title: "The Hen at Number Nine", author: "Ola Madeup", status: "reading", reader: "kerrie", favouriteAbby: false, favouriteKerrie: true, ...NO_SCORES, recommendTo: "abby", recommendWhy: "Demo. You'd like the hen.", finished: "", colour: "#a9553f", notes: "" },
  { ...base("book-lamp"), title: "Lamplighters", author: "B. Fictional", status: "want", reader: "both", favouriteAbby: false, favouriteKerrie: false, ...NO_SCORES, recommendTo: "", recommendWhy: "", finished: "", colour: "#d8a748", notes: "" },
  { ...base("book-soup"), title: "Soup for Every Mood", author: "Pat Pretend", status: "read", reader: "abby", favouriteAbby: false, favouriteKerrie: false, ...NO_SCORES, scoreAbby: 6, recommendTo: "kerrie", recommendWhy: "Made up. Page 40 changed me.", finished: "2026-02-14", colour: "#5d7859", notes: "" },
];
export const demoPassages: Passage[] = [{ ...base("passage"), text: "A puddle is a lake that knows its limits.", bookId: "demo-book-tide", source: "", page: "12", note: "Invented, sadly." }];

export const demoTrips: Trip[] = [
  { ...base("trip-cheese"), place: "Port Cheddar", country: "Nowhere", status: "been", from: "2026-04-10", to: "2026-04-12", ideas: "", notes: "Made up. Windy. Excellent chips.", url: "", favourite: true, photos: [{ id: "p1", src: "illustration:swanboat", caption: "the ferry", alt: "Drawing of a swan boat" }] },
  { ...base("trip-nap"), place: "Napford-on-Sea", country: "Nowhere", status: "planned", from: inDays(24), to: inDays(27), ideas: "Pier. Second breakfast. Nap.", notes: "", url: "", favourite: false, photos: [] },
  { ...base("trip-mars", "kerrie"), place: "Upper Biscuit", country: "Elsewhere", status: "want", from: "", to: "", ideas: "Demo. There's a biscuit museum.", notes: "", url: "", favourite: false, photos: [] },
];

export const demoBeaches: Beach[] = [
  { ...base("beach-peb"), name: "Pebble Cove", location: "made up", status: "been", favourite: true, scoreAbby: 9, scoreKerrie: 9, notes: "Demo. Bring shoes.", photos: [] },
  { ...base("beach-gull"), name: "Gull Strand", location: "made up", status: "want", favourite: false, ...NO_SCORES, notes: "Guard your chips.", photos: [] },
];
export const demoDips: Dip[] = [
  { ...base("dip-one"), kind: "swim", beachId: "demo-beach-peb", title: "", date: "2026-06-21", km: null, degrees: 13, establishmentId: "", notes: "Made up. Four minutes. Heroic.", photos: [] },
  { ...base("dip-walk"), kind: "walk", beachId: "", title: "The long way round", date: "2026-09-06", km: 7, degrees: null, establishmentId: "", notes: "Demo. Six of them uphill.", photos: [] },
];

const food = (key: string, name: string, kind: Food["kind"], whose: Food["whose"], order = "", notes = ""): Food => ({ ...base(`food-${key}`), name, kind, whose, order, notes, done: false });
export const demoFoods: Food[] = [
  food("pickle", "Pickled onions", "favourite", "abby"),
  food("custard", "Cold custard", "favourite", "kerrie"),
  food("toast", "Cheese on toast", "favourite", "both"),
  food("crisps", "Crisps, the loud ones", "snack", "both"),
  food("noodle", "Noodle Doodle", "takeaway", "both", "Number 14, twice", "Invented takeaway."),
  food("fork", "The Third Fork", "restaurant", "both", "", "Made up. Book ahead."),
  food("seaweed", "Seaweed butter", "try", "kerrie"),
  food("milk", "Milk", "shopping", "both"),
  food("lemons", "Lemons", "shopping", "abby"),
];
export const demoRecipes: Recipe[] = [
  { ...base("recipe-soup"), title: "Everything soup", status: "made", ingredients: "everything\nstock", method: "Put everything in. Wait.", url: "", lastMade: "2026-11-30", notes: "Made up.", photos: [], scoreAbby: 7, scoreKerrie: 8 },
  { ...base("recipe-pie"), title: "A pie with a face", status: "want", ingredients: "pastry\na face", method: "", url: "", lastMade: "", notes: "", photos: [], ...NO_SCORES },
];
export const demoMagnets: Magnet[] = [
  { ...base("magnet-bins"), text: "bins: the other one", shape: "note", colour: "#f3db8c", x: 24, y: 26 },
  { ...base("magnet-lemon"), text: "", shape: "lemon", colour: "#d8a748", x: 68, y: 16 },
  { ...base("magnet-boat"), text: "", shape: "boat", colour: "#33465b", x: 58, y: 62 },
];
export const demoPlans: PlanEvent[] = [
  { ...base("plan-tea"), title: "Tea with the goose", date: inDays(3), time: "15:00", whose: "both", notes: "Demo." },
  { ...base("plan-hair", "kerrie"), title: "Haircut", date: inDays(9), time: "", whose: "kerrie", notes: "" },
];
export const demoLetters: Letter[] = [
  { ...base("letter-one", "kerrie"), from: "kerrie", to: "abby", kind: "letter", subject: "Important", body: "This is a made-up letter.\n\nThe goose has been seen again.", openOn: "", openedAt: "", kept: false },
  { ...base("letter-two"), from: "abby", to: "kerrie", kind: "postcard", subject: "Wish you were here", body: "Demo postcard. You are here, actually.", openOn: "", openedAt: T, kept: true },
];

/** General knowledge, so the pub quiz has something to ask before we write our own. */
const q = (key: string, question: string, answer: string, wrongA: string, wrongB: string, wrongC: string): QuizQuestion => ({ ...base(`quiz-${key}`), question, answer, wrongA, wrongB, wrongC });
export const demoQuiz: QuizQuestion[] = [q("goose", "Demo: what is a group of geese on the ground called?", "A gaggle", "A honk", "A parliament", "A nuisance")];
