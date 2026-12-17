/* A scarf that gets longer every time it finds a ball of wool. */
export const COLS = 20;
export const ROWS = 14;
export type Dir = "up" | "down" | "left" | "right";
export const STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export interface Cell { x: number; y: number }

export interface SnakeGame {
  body: Cell[]; // needle end first
  dir: Dir;
  queue: Dir[]; // turns pressed but not yet taken
  wool: Cell;
  button: (Cell & { left: number }) | null; // a treat that doesn't hang about
  grow: number;
  eaten: number;
  score: number;
  dead: boolean;
}

const at = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

function free(g: Pick<SnakeGame, "body">, not: Cell[], random: () => number): Cell {
  const open: Cell[] = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (![...g.body, ...not].some((c) => at(c, { x, y }))) open.push({ x, y });
  return open[Math.floor(random() * open.length)] ?? { x: -1, y: -1 };
}

export function startSnake(random: () => number = Math.random): SnakeGame {
  const body = [6, 5, 4].map((x) => ({ x, y: 7 }));
  return { body, dir: "right", queue: [], wool: free({ body }, [], random), button: null, grow: 0, eaten: 0, score: 0, dead: false };
}

/** Remembers up to two quick turns, so a fast corner isn't lost. No U-turns. */
export function steer(g: SnakeGame, d: Dir): SnakeGame {
  const last = g.queue[g.queue.length - 1] ?? g.dir;
  const flip = STEP[d][0] + STEP[last][0] === 0 && STEP[d][1] + STEP[last][1] === 0;
  return g.queue.length >= 2 || d === last || flip ? g : { ...g, queue: [...g.queue, d] };
}

export function tickSnake(g: SnakeGame, random: () => number = Math.random): SnakeGame {
  if (g.dead) return g;
  const [dir = g.dir, ...queue] = g.queue;
  const head = { x: g.body[0].x + STEP[dir][0], y: g.body[0].y + STEP[dir][1] };
  const tail = g.grow > 0 ? g.body : g.body.slice(0, -1);
  if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS || tail.some((c) => at(c, head))) return { ...g, dir, queue: [], dead: true };
  const n: SnakeGame = { ...g, dir, queue, body: [head, ...tail], grow: Math.max(0, g.grow - 1), button: g.button && g.button.left > 1 ? { ...g.button, left: g.button.left - 1 } : null };
  if (at(head, n.wool)) {
    n.eaten++;
    n.score += 10;
    n.grow += 1;
    n.wool = free(n, n.button ? [n.button] : [], random);
    if (n.eaten % 5 === 0) n.button = { ...free(n, [n.wool], random), left: 40 };
    if (n.wool.x < 0) n.dead = true; // the whole board is scarf: a win, really
  } else if (n.button && at(head, n.button)) {
    n.score += 10 + n.button.left;
    n.button = null;
  }
  return n;
}

/** Milliseconds between steps; it quickens, then settles. */
export const paceOf = (eaten: number) => Math.max(78, 165 - eaten * 4);
