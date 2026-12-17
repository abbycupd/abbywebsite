/*
 * Noughts and crosses, and Connect Four. A game is just a string of moves, one
 * digit each (a square, or a column), which is what gets saved and posted.
 * Player 0 moves first. Pure rules: no React, no storage.
 */

export type Side = 0 | 1;
export type GridGame = "noughts" | "connect4";
export type Board = (Side | null)[];

export const SIZE = { noughts: { w: 3, h: 3, run: 3 }, connect4: { w: 7, h: 6, run: 4 } } as const;

export const sideToMove = (moves: string): Side => (moves.length % 2) as Side;

const lines = (game: GridGame): number[][] => {
  const { w, h, run } = SIZE[game];
  const out: number[][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const ex = x + dx * (run - 1);
        const ey = y + dy * (run - 1);
        if (ex >= 0 && ex < w && ey < h) out.push(Array.from({ length: run }, (_, i) => (y + dy * i) * w + x + dx * i));
      }
  return out;
};
const LINES: Record<GridGame, number[][]> = { noughts: lines("noughts"), connect4: lines("connect4") };

/** Where a move lands, or -1 if it can't be made. Row 0 is the top. */
export function landing(game: GridGame, b: Board, move: number): number {
  const { w, h } = SIZE[game];
  if (game === "noughts") return move >= 0 && move < 9 && b[move] === null ? move : -1;
  if (move < 0 || move >= w) return -1;
  for (let y = h - 1; y >= 0; y--) if (b[y * w + move] === null) return y * w + move;
  return -1;
}

export function boardOf(game: GridGame, moves: string): Board {
  const { w, h } = SIZE[game];
  const b: Board = Array(w * h).fill(null);
  for (let i = 0; i < moves.length; i++) {
    const at = landing(game, b, Number(moves[i]));
    if (at < 0) break;
    b[at] = (i % 2) as Side;
  }
  return b;
}

export interface Result {
  over: boolean;
  winner: Side | null;
  line: number[];
}

export function resultOf(game: GridGame, b: Board): Result {
  for (const l of LINES[game]) {
    const who = b[l[0]];
    if (who !== null && l.every((i) => b[i] === who)) return { over: true, winner: who, line: l };
  }
  return { over: b.every((c) => c !== null), winner: null, line: [] };
}

export function legal(game: GridGame, b: Board): number[] {
  const n = game === "noughts" ? 9 : 7;
  return Array.from({ length: n }, (_, i) => i).filter((m) => landing(game, b, m) >= 0);
}

export function canPlay(game: GridGame, moves: string, move: number): boolean {
  const b = boardOf(game, moves);
  return !resultOf(game, b).over && landing(game, b, move) >= 0;
}

const WORTH = [0, 1, 6, 30, 0];
function feel(b: Board, me: Side): number {
  let n = 0;
  for (const l of LINES.connect4) {
    let mine = 0;
    let theirs = 0;
    for (const i of l) {
      if (b[i] === me) mine++;
      else if (b[i] !== null) theirs++;
    }
    if (mine && !theirs) n += WORTH[mine];
    else if (theirs && !mine) n -= WORTH[theirs];
  }
  for (let y = 0; y < 6; y++) if (b[y * 7 + 3] !== null) n += b[y * 7 + 3] === me ? 3 : -3;
  return n;
}

const MIDDLE_FIRST = [3, 2, 4, 1, 5, 0, 6];

function search(game: GridGame, b: Board, me: Side, turn: Side, depth: number, lo: number, hi: number): number {
  const r = resultOf(game, b);
  if (r.winner !== null) return r.winner === me ? 1000 + depth : -1000 - depth;
  if (r.over) return 0;
  if (depth === 0) return game === "connect4" ? feel(b, me) : 0;
  let best = turn === me ? -Infinity : Infinity;
  for (const m of game === "connect4" ? MIDDLE_FIRST : legal(game, b)) {
    const at = landing(game, b, m);
    if (at < 0) continue;
    b[at] = turn;
    const v = search(game, b, me, (1 - turn) as Side, depth - 1, lo, hi);
    b[at] = null;
    if (turn === me) {
      best = Math.max(best, v);
      lo = Math.max(lo, v);
    } else {
      best = Math.min(best, v);
      hi = Math.min(hi, v);
    }
    if (lo >= hi) break;
  }
  return best;
}

export type Skill = "easy" | "fair" | "hard";

/** The computer's go. Easy wanders; hard never loses at noughts and crosses. */
export function think(game: GridGame, moves: string, skill: Skill, random: () => number = Math.random): number {
  const b = boardOf(game, moves);
  const me = sideToMove(moves);
  const open = legal(game, b);
  if (!open.length) return -1;
  if (random() < { easy: 0.55, fair: 0.14, hard: 0 }[skill]) return open[Math.floor(random() * open.length)];
  const depth = game === "noughts" ? 9 : { easy: 2, fair: 4, hard: 6 }[skill];
  const scored = open.map((m) => {
    const at = landing(game, b, m);
    b[at] = me;
    const v = search(game, b, me, (1 - me) as Side, depth - 1, -Infinity, Infinity);
    b[at] = null;
    return { m, v };
  });
  const top = Math.max(...scored.map((s) => s.v));
  const best = scored.filter((s) => s.v === top);
  return best[Math.floor(random() * best.length)].m;
}
