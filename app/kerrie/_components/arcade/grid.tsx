"use client";

import { useEffect, useRef, useState } from "react";
import k from "../../kerrie.module.css";
import g from "./games.module.css";
import { Board as Scores, useScore } from "../rooms/use-score";
import { tallyText, usePost } from "../rooms/use-post";
import { boardOf, canPlay, landing, resultOf, sideToMove, SIZE, think, type GridGame, type Side, type Skill } from "../../_lib/games/grid";
import { PEOPLE } from "../../_lib/types";
import { INK, line, range } from "../rooms/room";
import { cx } from "../../_lib/util";

type Mode = Skill | "here" | "post";
const MODES: [Mode, string][] = [
  ["easy", "easy"],
  ["fair", "fair"],
  ["hard", "hard"],
  ["here", "two of us, one screen"],
  ["post", "by post"],
];

/** Noughts and crosses, and Connect Four: same table, different pieces. */
export function Grid({ game }: { game: GridGame }) {
  const { rows, mine, report } = useScore(game);
  const post = usePost(game);
  const [mode, setMode] = useState<Mode>("fair");
  const [local, setLocal] = useState("");
  const [first, setFirst] = useState<Side>(0); // which side you are, against the computer
  const counted = useRef("");
  const [fresh, setFresh] = useState(false); // looking at a blank board, ready to start by post

  const match = mode === "post" && !fresh ? post.last : null;
  const moves = mode === "post" ? match?.moves ?? "" : local;
  const board = boardOf(game, moves);
  const result = resultOf(game, board);
  const turn = sideToMove(moves);
  const versus = mode !== "here" && mode !== "post";
  const mySide: Side = mode === "post" ? (match && match.startedBy !== post.me ? 1 : 0) : first;
  const myGo = !result.over && (mode === "here" || turn === mySide);

  // the computer has a think
  useEffect(() => {
    if (!versus || result.over || turn === first) return;
    const t = setTimeout(() => setLocal((m) => (m === local ? m + think(game, m, mode as Skill) : m)), 420);
    return () => clearTimeout(t);
  }, [versus, result.over, turn, first, game, mode, local]);

  useEffect(() => {
    if (!versus || !result.over || counted.current === local) return;
    counted.current = local;
    const won = result.winner === first;
    const lost = result.winner !== null && !won;
    const run = won ? (Number(JSON.parse(mine?.state || "{}").run) || 0) + 1 : lost ? 0 : Number(JSON.parse(mine?.state || "{}").run) || 0;
    void report(run, { won, quiet: true, state: JSON.stringify({ run }) });
  }, [versus, result.over, result.winner, local, first, mine, report]);

  const restart = (m: Mode = mode) => {
    setMode(m);
    setLocal("");
    counted.current = "";
    setFresh(false);
    if (m === mode && m !== "post") setFirst((f) => (1 - f) as Side);
  };

  const play = (move: number) => {
    if (!myGo || !canPlay(game, moves, move)) return;
    const next = moves + move;
    if (mode !== "post") return setLocal(next);
    if (!match) {
      setFresh(false);
      return void post.start(next);
    }
    const r = resultOf(game, boardOf(game, next));
    void post.move(match, next, r.over ? "" : post.other, r.winner !== null ? post.me : r.over ? "draw" : "");
  };

  const them = PEOPLE[post.other].name;
  const status = (() => {
    if (mode === "post") {
      if (!match) return "Make the first move and it goes in the post.";
      if (match.winner === "draw") return "A draw.";
      if (match.winner) return match.winner === post.me ? "You won that one." : `${PEOPLE[match.winner].name} won that one.`;
      return match.turn === post.me ? `Your go. ${them} has been.` : `Posted. ${them}'s go next.`;
    }
    const name = (s: Side) => (game === "noughts" ? (s ? "Noughts" : "Crosses") : s ? "Yellow" : "Red");
    if (result.over) return result.winner === null ? "A draw." : versus ? (result.winner === first ? "That's you. Well played." : "It saw that coming.") : `${name(result.winner)} wins.`;
    return versus ? (myGo ? `Your go. You're ${name(first).toLowerCase()}.` : "It's thinking.") : `${name(turn)} to go.`;
  })();

  const { w, h } = SIZE[game];
  const S = game === "noughts" ? 110 : 66;
  const last = moves.length ? (() => landing(game, boardOf(game, moves.slice(0, -1)), Number(moves[moves.length - 1])))() : -1;
  const label = (i: number) => (board[i] === null ? "empty" : game === "noughts" ? (board[i] ? "nought" : "cross") : board[i] ? "yellow" : "red");

  return (
    <div className={g.play}>
      <div>
        <div className={g.options}>
          <div className={k.segmented}>
            {MODES.map(([id, text]) => (
              <label key={id}>
                <input type="radio" name="mode" checked={mode === id} onChange={() => restart(id)} />
                <span>{text}</span>
              </label>
            ))}
          </div>
        </div>
        <div className={cx(g.board, game === "connect4" && g.boardFour)} style={{ maxWidth: w * S + 30 }}>
          <svg viewBox={`-10 ${game === "connect4" ? -10 : -10} ${w * S + 20} ${h * S + 20}`} aria-hidden="true">
            {game === "noughts" ? (
              <>
                <path d={`M${S} 4q4 ${S * 1.5} 0 ${S * 3 - 8}M${S * 2 + 2} 2q-5 ${S * 1.5} 1 ${S * 3 - 6}M3 ${S + 1}q${S * 1.5} -5 ${S * 3 - 6} 1M4 ${S * 2}q${S * 1.5} 5 ${S * 3 - 8} -2`} {...line} strokeWidth={6} fill="none" stroke="#f3ecdb" opacity={0.85} />
                {board.map((c, i) => {
                  if (c === null) return null;
                  const x = (i % 3) * S + S / 2;
                  const y = Math.floor(i / 3) * S + S / 2;
                  return (
                    <path
                      key={i}
                      className={g.chalk}
                      d={c ? `M${x + 4} ${y - 31}c-44 -2-46 62-2 62 42 0 40-64-4-61` : `M${x - 29} ${y - 27}q30 26 57 56M${x + 28} ${y - 29}q-26 30-55 57`}
                      stroke={result.line.includes(i) ? "#f3db8c" : c ? "#a9c1c8" : "#e58a6c"}
                      strokeWidth={9}
                      fill="none"
                      strokeLinecap="round"
                    />
                  );
                })}
              </>
            ) : (
              <>
                {board.map((c, i) => {
                  if (c === null) return null;
                  const x = (i % 7) * S + S / 2;
                  const y = Math.floor(i / 7) * S + S / 2;
                  return (
                    <g key={i} className={i === last ? g.drop : undefined} style={{ "--fall": `${-y - 30}px` } as React.CSSProperties}>
                      <circle cx={x} cy={y} r={27} fill={c ? "#e2b23c" : "#c4553f"} stroke={INK} strokeWidth={3} />
                      <circle cx={x} cy={y} r={18} fill="none" stroke="rgba(59,43,34,.35)" strokeWidth={2.4} />
                      {result.line.includes(i) && <path d={`M${x - 10} ${y}l7 8 13-16`} {...line} strokeWidth={5} stroke="#fbf6ec" fill="none" />}
                    </g>
                  );
                })}
                <path
                  fillRule="evenodd"
                  d={`M-6 -6h${w * S + 12}v${h * S + 12}h-${w * S + 12}z ${range(42)
                    .map((i) => `M${(i % 7) * S + S / 2 - 24} ${Math.floor(i / 7) * S + S / 2}a24 24 0 1 0 48 0a24 24 0 1 0-48 0z`)
                    .join("")}`}
                  fill="#4f7188"
                  stroke={INK}
                  strokeWidth={3}
                />
              </>
            )}
          </svg>
          <div className={g.hits} style={{ gridTemplateColumns: `repeat(${w}, 1fr)` }}>
            {range(game === "noughts" ? 9 : 7).map((m) => (
              <button
                key={m}
                type="button"
                disabled={!myGo || !canPlay(game, moves, m)}
                aria-label={game === "noughts" ? `row ${Math.floor(m / 3) + 1}, column ${(m % 3) + 1}: ${label(m)}` : `drop in column ${m + 1}. From the top: ${range(6).map((y) => label(y * 7 + m)).join(", ")}`}
                onClick={() => play(m)}
              />
            ))}
          </div>
        </div>
        <p className={g.status} aria-live="polite">
          {status}{" "}
          {(result.over || (mode !== "post" && moves.length > 0)) && (
            <button type="button" className={k.btn} onClick={() => (mode === "post" ? setFresh(true) : restart())}>
              {result.over ? "another" : "start again"}
            </button>
          )}
        </p>
      </div>
      <div className={g.side}>
        <Scores title="longest winning run" rows={rows} say={(s) => `${s.best}${s.wins ? `, ${s.wins} won` : ""}`} />
        <div className={g.note}>
          <strong>By post</strong>
          <span>{post.played ? tallyText(post.tally) : "No finished games yet."}</span>
          {post.open && mode !== "post" && (
            <button type="button" className={k.btn} onClick={() => restart("post")}>
              {post.open.turn === post.me ? `it's your go` : `waiting for ${them}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
