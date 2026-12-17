/*
 * Make a Coffee: the rules of a shift behind the bar. Five orders, each made
 * in stages, each stage marked out of 20. Pure numbers; the drawings and the
 * timing live in the component.
 */
import { seeded, hashString } from "../util";

export type DrinkId = "flatwhite" | "latte" | "icedlatte" | "espresso" | "cappuccino" | "icedamericano";
export type Stage = "grind" | "pull" | "steam" | "ice" | "pour" | "serve";
export interface Drink { id: DrinkId; name: string; cup: "cup" | "tumbler" | "demi"; stages: Stage[]; milk: number; foam: [number, number]; ice: number; art: boolean; how: string }

/** milk: how full the cup should be, 0..1. foam: how far to stretch it, 0..1. */
export const DRINKS: Drink[] = [
  { id: "flatwhite", name: "Flat white", cup: "cup", stages: ["grind", "pull", "steam", "pour", "serve"], milk: 0.86, foam: [0.22, 0.42], ice: 0, art: true, how: "Thin, glossy milk. Fill it nearly to the brim." },
  { id: "icedlatte", name: "Iced latte", cup: "tumbler", stages: ["grind", "pull", "ice", "pour", "serve"], milk: 0.8, foam: [0, 0], ice: 4, art: false, how: "Four lumps of ice, cold milk, coffee over the top." },
  { id: "latte", name: "Latte", cup: "cup", stages: ["grind", "pull", "steam", "pour", "serve"], milk: 0.9, foam: [0.4, 0.6], ice: 0, art: true, how: "A bit more stretch than a flat white." },
  { id: "cappuccino", name: "Cappuccino", cup: "cup", stages: ["grind", "pull", "steam", "pour", "serve"], milk: 0.9, foam: [0.68, 0.9], ice: 0, art: true, how: "Lots of foam. Like a wee cloud." },
  { id: "espresso", name: "Espresso", cup: "demi", stages: ["grind", "pull", "serve"], milk: 0, foam: [0, 0], ice: 0, art: false, how: "Nothing to hide behind." },
  { id: "icedamericano", name: "Iced americano", cup: "tumbler", stages: ["grind", "pull", "ice", "pour", "serve"], milk: 0.78, foam: [0, 0], ice: 5, art: false, how: "Five lumps of ice and cold water." },
];
export const DRINK = Object.fromEntries(DRINKS.map((d) => [d.id, d])) as Record<DrinkId, Drink>;

/** Who's asking: the other one of us, the dog, a sheep or a gull. */
export type Customer = "them" | "dog" | "sheep" | "gull";
export interface Order { drink: DrinkId; who: Customer }
/** Five orders. The first two are always a flat white and an iced latte, because of course. */
export function ordersFor(seed: string): Order[] {
  const r = seeded(hashString(`shift:${seed}`));
  const first: DrinkId[] = r() < 0.5 ? ["flatwhite", "icedlatte"] : ["icedlatte", "flatwhite"];
  const rest = Array.from({ length: 3 }, () => DRINKS[Math.floor(r() * DRINKS.length)].id);
  return [...first, ...rest].map((drink, i) => ({ drink, who: (["them", "gull", "dog", "sheep", "them"] as const)[i] }));
}

export const FULL = 20;
/** Full marks inside [lo, hi], then falling away over `slack` either side. */
export function within(v: number, lo: number, hi: number, slack: number): number {
  const off = v < lo ? lo - v : v > hi ? v - hi : 0;
  return Math.round(FULL * Math.max(0, 1 - off / slack));
}

export const DOSE = { lo: 17.5, hi: 18.5, max: 26 }; // grams
export const SHOT = { lo: 34, hi: 38, max: 60 }; // grams in the cup
export const TEMP = { lo: 58, hi: 65, max: 85 }; // degrees

export const markDose = (g: number) => within(g, DOSE.lo, DOSE.hi, 5);
/** A bad dose runs at the wrong speed, so it's harder to stop in time. */
export const flowFor = (dose: number) => Math.max(5, Math.min(16, 8.5 - (dose - 18) * 0.9)); // grams a second, at game speed
export const markShot = (g: number) => within(g, SHOT.lo, SHOT.hi, 14);
export const markSteam = (d: Drink, temp: number, foam: number) => Math.round((within(temp, TEMP.lo, TEMP.hi, 16) + within(foam, d.foam[0], d.foam[1], 0.35)) / 2);
export const markIce = (d: Drink, n: number) => Math.max(0, FULL - Math.abs(n - d.ice) * 7);
export const markPour = (d: Drink, fill: number) => (fill > 1.001 ? 4 : within(fill, d.milk - 0.04, d.milk + 0.04, 0.3));
/** `wobble` is how far off the middle the needle was, 0..1. */
export const markArt = (wobble: number) => Math.round(FULL * Math.max(0, 1 - wobble * 1.15));

export const bestFor = (d: Drink) => d.stages.length * FULL;

/** A made drink, out of 100, whatever it was. */
export const outOf100 = (d: Drink, marks: number[]) => Math.round((marks.reduce((a, b) => a + b, 0) / bestFor(d)) * 100);
export const stars = (score: number) => (score >= 92 ? 3 : score >= 75 ? 2 : score >= 50 ? 1 : 0);
