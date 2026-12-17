/* Pairs. */
export interface Card { id: number; face: number; up: boolean; gone: boolean }
export interface MemoryGame { cards: Card[]; tries: number; turn: 0 | 1; won: [number, number] }

export function deal(pairs: number, random: () => number = Math.random): MemoryGame {
  const faces = Array.from({ length: pairs * 2 }, (_, i) => i % pairs);
  for (let i = faces.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  return { cards: faces.map((face, id) => ({ id, face, up: false, gone: false })), tries: 0, turn: 0, won: [0, 0] };
}

export const showing = (g: MemoryGame) => g.cards.filter((c) => c.up && !c.gone);

/** Turns a card over. With two showing, settle() must come first. */
export function flip(g: MemoryGame, id: number): MemoryGame {
  const card = g.cards[id];
  if (!card || card.up || card.gone || showing(g).length >= 2) return g;
  return { ...g, cards: g.cards.map((c) => (c.id === id ? { ...c, up: true } : c)) };
}

/** Two showing: a pair stays (and you go again); otherwise they turn back. */
export function settle(g: MemoryGame): MemoryGame {
  const [a, b] = showing(g);
  if (!a || !b) return g;
  const pair = a.face === b.face;
  const won: [number, number] = [...g.won];
  if (pair) won[g.turn]++;
  return {
    cards: g.cards.map((c) => (c.id === a.id || c.id === b.id ? { ...c, up: pair, gone: pair } : c)),
    tries: g.tries + 1,
    turn: pair ? g.turn : ((1 - g.turn) as 0 | 1),
    won,
  };
}

export const finished = (g: MemoryGame) => g.cards.every((c) => c.gone);

/** Points for playing alone: fewer tries and less dithering is better. */
export function pointsFor(pairs: number, tries: number, seconds: number): number {
  return Math.max(10, Math.round(pairs * 100 - Math.max(0, tries - pairs) * 22 - Math.max(0, seconds - pairs * 2) * 2));
}
