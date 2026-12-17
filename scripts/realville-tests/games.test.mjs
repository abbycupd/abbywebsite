/** The rules of every game in Realville. Run: node --test scripts/realville-tests/games.test.mjs (Node 22.18 or newer) */
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";

registerHooks({ resolve: (s, c, next) => (s.startsWith(".") && !/\.\w+$/.test(s) ? next(`${s}.ts`, c) : next(s, c)) });
const at = (f) => import(`../../app/kerrie/_lib/games/${f}.ts`);
const { seeded } = await import("../../app/kerrie/_lib/util.ts");

test("noughts: wins, draws and no cheating", async () => {
  const g = await at("grid");
  assert.equal(g.resultOf("noughts", g.boardOf("noughts", "03142")).winner, 0);
  const draw = g.resultOf("noughts", g.boardOf("noughts", "021354687"));
  assert.ok(draw.over && draw.winner === null);
  assert.equal(g.canPlay("noughts", "0", 0), false);
  assert.equal(g.canPlay("noughts", "03142", 8), false);
});
test("noughts: hard never loses, first or second", async () => {
  const g = await at("grid");
  const r = seeded(4);
  for (let n = 0; n < 40; n++) {
    let m = "";
    const robot = n % 2;
    while (!g.resultOf("noughts", g.boardOf("noughts", m)).over) {
      const open = g.legal("noughts", g.boardOf("noughts", m));
      m += g.sideToMove(m) === robot ? g.think("noughts", m, "hard", r) : open[Math.floor(r() * open.length)];
    }
    const w = g.resultOf("noughts", g.boardOf("noughts", m)).winner;
    assert.ok(w === null || w === robot, m);
  }
});
test("connect four: four every way, full columns, computer blocks and wins", async () => {
  const g = await at("grid");
  const win = (m) => g.resultOf("connect4", g.boardOf("connect4", m)).winner;
  assert.equal(win("0011223"), 0);
  assert.equal(win("0101010"), 0);
  assert.equal(win("01122323363"), 0);
  assert.equal(win("001122"), null);
  assert.equal(g.canPlay("connect4", "000000", 0), false);
  assert.equal(g.think("connect4", "010101", "hard"), 0); // takes the win
  assert.equal(g.think("connect4", "01010", "hard"), 0); // blocks the column
  const t = Date.now();
  g.think("connect4", "33", "hard");
  assert.ok(Date.now() - t < 1500, `slow: ${Date.now() - t}ms`);
});
test("snake: eats, grows, dies on walls and itself, no U-turns", async () => {
  const g = await at("snake");
  let s = g.startSnake(seeded(1));
  assert.equal(g.steer(s, "left"), s);
  s = { ...s, wool: { x: 7, y: 7 } };
  s = g.tickSnake(s, seeded(2));
  assert.equal(s.score, 10);
  s = g.tickSnake({ ...s, wool: { x: 0, y: 0 } });
  assert.equal(s.body.length, 4);
  for (let i = 0; i < 30; i++) s = g.tickSnake(s);
  assert.ok(s.dead);
  let t = { ...g.startSnake(seeded(1)), wool: { x: 0, y: 0 }, grow: 5 };
  for (let i = 0; i < 5; i++) t = g.tickSnake(t);
  for (const d of ["down", "left", "up"]) t = g.tickSnake(g.steer(t, d));
  assert.ok(t.dead);
});
test("memory: pairs stay, misses turn back and pass the turn", async () => {
  const g = await at("memory");
  let m = g.deal(6, seeded(3));
  assert.equal(m.cards.length, 12);
  const pair = (f) => m.cards.filter((c) => c.face === f).map((c) => c.id);
  m = g.settle(g.flip(g.flip(m, pair(0)[0]), pair(0)[1]));
  assert.deepEqual([m.won[0], m.turn], [1, 0]);
  m = g.settle(g.flip(g.flip(m, pair(1)[0]), pair(2)[0]));
  assert.deepEqual([m.turn, g.showing(m).length], [1, 0]);
  for (const f of [1, 2, 3, 4, 5]) m = g.settle(g.flip(g.flip(m, pair(f)[0]), pair(f)[1]));
  assert.ok(g.finished(m));
  assert.ok(g.pointsFor(8, 10, 40) > g.pointsFor(8, 20, 40));
});
test("word: marking repeats, one a day, streaks", async () => {
  const g = await at("word");
  assert.deepEqual(g.markGuess("toast", "toast"), Array(5).fill("here"));
  assert.deepEqual(g.markGuess("llama", "shell"), ["near", "near", "no", "no", "no"]);
  assert.deepEqual(g.markGuess("lolly", "alone"), ["no", "near", "near", "no", "no"].map((x, i) => (i === 0 ? "near" : i === 2 ? "no" : x)));
  assert.ok(g.ANSWERS.every((w) => /^[a-z]{5}$/.test(w)));
  assert.equal(g.wordFor("2026-12-17"), g.wordFor("2026-12-17"));
  const days = Array.from({ length: 100 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
  assert.equal(new Set(days.map((d) => g.wordFor(d))).size, 100);
  assert.ok(days.some((d) => g.wordFor(d, ["zzzzz"]) === "zzzzz"));
  assert.equal(g.streakAfter({ day: "", guesses: [], streak: 3, lastWin: "2026-12-16" }, "2026-12-17"), 4);
  assert.equal(g.streakAfter({ day: "", guesses: [], streak: 3, lastWin: "2026-12-14" }, "2026-12-17"), 1);
  assert.equal(g.parseWord('{"day":"2026-12-16","guesses":["toast"],"streak":2}', "2026-12-17").guesses.length, 0);
});
test("hockey: goals count, the puck stays in, the machine can score and be scored on", async () => {
  const g = await at("hockey");
  const h = g.faceOff(0);
  h.wait = 0;
  Object.assign(h.puck, { x: 200, y: 60, vy: -900 });
  h.mallets[1].x = 60;
  let goal = null;
  for (let i = 0; i < 60 && goal === null; i++) goal = g.slide(h, [{ x: 200, y: 560 }, { x: 40, y: 90 }], 1 / 120);
  assert.equal(goal, 0);
  assert.deepEqual(h.score, [1, 0]);
  // machine against machine: turn the rink round for the one at the bottom
  const spun = (p) => {
    const t = (b) => ({ x: 400 - b.x, y: 640 - b.y, vx: -b.vx, vy: -b.vy });
    return { ...p, puck: t(p.puck), mallets: [t(p.mallets[1]), t(p.mallets[0])] };
  };
  const match = (low, high) => {
    const p = g.faceOff(0);
    const goals = [0, 0];
    for (let i = 0; i < 120 * 300; i++) {
      const me = g.machine(spun(p), low, 1 / 120);
      const w = g.slide(p, [{ x: 400 - me.x, y: 640 - me.y }, g.machine(p, high, 1 / 120)], 1 / 120);
      if (w !== null) goals[w]++;
      assert.ok(p.puck.x > 0 && p.puck.x < 400 && Number.isFinite(p.puck.y));
    }
    return goals;
  };
  const [a, b, c] = [match("fierce", "gentle"), match("fair", "fair"), match("gentle", "fierce")];
  console.log("   hockey, five minutes each, fierce v gentle, fair v fair, gentle v fierce:", a.join("–"), b.join("–"), c.join("–"));
  assert.ok(a[0] > a[1] && c[1] > c[0] && b[0] + b[1] > 3);
});
test("pool: straight pot, fouls, the black, and the same shot twice", async () => {
  const g = await at("pool");
  const only = (o) => Array.from({ length: 16 }, (_, i) => o[i] ?? 0);
  const base = { turn: 0, on: "", inHand: false, winner: null, shots: 0, say: "", last: null };
  const s = Math.SQRT1_2;
  // red on the diagonal to the corner pocket, yellow elsewhere
  const f = { ...base, balls: only({ 0: [600, 200], 1: [700, 300], 2: [100, 100], 8: [60, 300], 9: [100, 200] }) };
  const shot = { dx: s, dy: s, power: 0.5, spin: -1 };
  const t = g.play(f.balls, shot);
  assert.deepEqual(t.potted, [1]);
  const j = g.judge(f, shot, t);
  assert.deepEqual([j.on, j.turn, j.inHand], ["red", 0, false]);
  assert.deepEqual(g.play(f.balls, shot), t, "must be repeatable");
  const miss = { dx: 0, dy: 1, power: 0.1, spin: 0 };
  const m = g.judge(f, miss, g.play(f.balls, miss));
  assert.deepEqual([m.turn, m.inHand], [1, true]);
  // on reds, hits a yellow first
  const y = { ...base, on: "red", balls: only({ 0: [600, 200], 9: [700, 300], 1: [100, 100], 8: [60, 300] }) };
  assert.equal(g.judge(y, shot, g.play(y.balls, shot)).turn, 1);
  // black early loses, black last wins
  const early = { ...base, on: "red", balls: only({ 0: [600, 200], 8: [700, 300], 1: [100, 100] }) };
  assert.equal(g.judge(early, shot, g.play(early.balls, shot)).winner, 1);
  const last = { ...base, on: "red", balls: only({ 0: [600, 200], 8: [700, 300], 9: [100, 100] }) };
  assert.equal(g.judge(last, shot, g.play(last.balls, shot)).winner, 0);
});
test("pool: five hundred random shots all settle on the table", async () => {
  const g = await at("pool");
  const r = seeded(12);
  let f = g.rack();
  let frames = 0;
  let potted = 0;
  for (let i = 0; i < 500; i++) {
    const a = r() * Math.PI * 2;
    const shot = { dx: Math.cos(a), dy: Math.sin(a), power: r(), spin: Math.floor(r() * 3) - 1 };
    const t = g.play(f.balls, shot);
    assert.ok(t.still, "never stopped");
    potted += t.potted.length;
    f = g.judge(f, shot, t);
    for (const b of f.balls) if (b) assert.ok(b[0] >= 0 && b[0] <= 800 && b[1] >= 0 && b[1] <= 400);
    assert.ok(f.balls[0], "cue ball always comes back");
    assert.ok(g.openFrame(g.packFrame(f)));
    if (f.winner !== null) {
      frames++;
      f = g.rack();
    }
  }
  assert.ok(frames > 0 && potted > 50);
  console.log(`   pool: ${potted} balls and ${frames} frames from 500 random shots`);
});
test("quiz: ten questions, same for both, four different answers", async () => {
  const g = await at("quiz");
  const mine = [{ id: "a", question: "q?", answer: "x", wrongA: "y", wrongB: "", wrongC: "" }];
  assert.deepEqual(g.roundFor("2026-12-17", mine), g.roundFor("2026-12-17", mine));
  for (let i = 0; i < 60; i++) {
    const r = g.roundFor(`s${i}`, []);
    assert.equal(r.length, 10);
    for (const q of r) assert.ok(new Set(q.options).size === 4 && q.options.includes(q.answer), q.question);
  }
  assert.equal(g.roundFor("x", mine).filter((q) => q.ours).length, 1);
  console.log("   quiz bank:", g.BANK_SIZE);
});
test("coffee: good drinks score, bad ones don't", async () => {
  const g = await at("coffee");
  const fw = g.DRINK.flatwhite;
  const good = [g.markDose(18), g.markShot(36), g.markSteam(fw, 62, 0.3), g.markPour(fw, 0.86), g.markArt(0)];
  assert.equal(g.outOf100(fw, good), 100);
  assert.ok(g.outOf100(fw, [g.markDose(12), g.markShot(58), g.markSteam(fw, 84, 0.95), g.markPour(fw, 1.1), g.markArt(1)]) < 25);
  assert.equal(g.markIce(g.DRINK.icedlatte, 4), 20);
  assert.deepEqual(g.ordersFor("x").slice(0, 2).map((o) => o.drink).sort(), ["flatwhite", "icedlatte"]);
});
