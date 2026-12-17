/* One five-letter word a day, the same for both of us. */
import { hashString } from "../util";

export const ANSWERS =
  "toast scone bread crumb flour sugar cocoa latte mocha cream honey lemon berry apple peach grape melon olive onion pasta pizza curry spice salad bacon gravy crisp chips jelly treat feast table chair couch stool clock radio piano tempo chord vinyl dance waltz laugh smile happy jolly merry cheer giddy silly quirk funny witty bloom petal daisy tulip lilac clove maple cedar birch grove field".split(" ").filter((w) => w.length === 5).concat(
    "shore beach ocean waves coral shell sandy float canoe yacht ferry coast cliff rocks surfs storm cloud rainy sunny foggy misty frost snowy light shine spark flame ember stove towel quilt linen denim scarf boots apron brush paint chalk paper pages novel story verse poems title essay ideas dream sleep awake early night moon stars comet earth globe atlas route train coach cycle wheel pedal march cards chess darts arrow trick magic ghost witch robin goose heron otter horse puppy kitty tiger panda koala zebra whale shark moose sheep llama beard elbow wrist thumb heart brain brick stone steel glass tower tiles porch attic hedge fence latch knock visit guest party cakes candy fudge sweet salty sauce soupy broth plate spoon knife  drink water juice cider stout pints foamy steam roast grind beans"
      .split(" ")
      .filter((w) => w.length === 5),
  );

export type Mark = "here" | "near" | "no";

/** Right letter right place; right letter wrong place; not there. Repeats are only counted as often as they appear. */
export function markGuess(guess: string, answer: string): Mark[] {
  const out: Mark[] = Array(5).fill("no");
  const spare: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) out[i] = "here";
    else spare[answer[i]] = (spare[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++)
    if (out[i] === "no" && spare[guess[i]] > 0) {
      out[i] = "near";
      spare[guess[i]]--;
    }
  return out;
}

const dayNumber = (day: string) => Math.round(Date.parse(`${day}T12:00:00Z`) / 86400000);

/**
 * Today's word. Goes round the whole list before repeating. About one day in
 * six it's one of our own from the dictionary, if any have five letters.
 */
export function wordFor(day: string, ours: string[] = []): string {
  const own = Array.from(new Set(ours.map((w) => w.trim().toLowerCase()).filter((w) => /^[a-z]{5}$/.test(w)))).sort();
  const h = hashString(`word:${day}`);
  if (own.length && h % 6 === 0) return own[Math.floor(h / 6) % own.length];
  const list = Array.from(new Set(ANSWERS));
  return list[(((dayNumber(day) * 61) % list.length) + list.length) % list.length];
}

export interface WordState { day: string; guesses: string[]; streak: number; lastWin: string }
export function parseWord(json: string | undefined, day: string): WordState {
  try {
    const p = JSON.parse(json || "{}") as Partial<WordState>;
    const keep = p.day === day && Array.isArray(p.guesses) ? p.guesses.filter((g) => /^[a-z]{5}$/.test(g)).slice(0, 6) : [];
    return { day, guesses: keep, streak: Number(p.streak) || 0, lastWin: typeof p.lastWin === "string" ? p.lastWin : "" };
  } catch {
    return { day, guesses: [], streak: 0, lastWin: "" };
  }
}
/** The streak after a win on `day`. */
export const streakAfter = (s: WordState, day: string) => (s.lastWin && dayNumber(day) - dayNumber(s.lastWin) === 1 ? s.streak + 1 : 1);
