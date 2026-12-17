"use client";

import { useEffect, useState } from "react";
import k from "../../kerrie.module.css";
import g from "./games.module.css";
import { Board, useScore } from "../rooms/use-score";
import { deal, finished, flip, pointsFor, settle, showing, type MemoryGame } from "../../_lib/games/memory";
import { PEOPLE, PERSON_IDS } from "../../_lib/types";
import { INK, line, range } from "../rooms/room";
import { cx } from "../../_lib/util";

/** Small drawings from around town, one for each pair. */
const FACES: { name: string; art: JSX.Element }[] = [
  { name: "a cup of coffee", art: <><path d="M14 26h30v12c0 12-30 12-30 0z" fill="#fbf6ec" /><path d="M44 29c9 0 9 11 0 11" fill="none" /><path d="M23 20c-3-4 3-6 0-10M33 20c-3-4 3-6 0-10" fill="none" /></> },
  { name: "a cookie", art: <><circle cx={30} cy={31} r={19} fill="#d6a24a" /><path d="M22 24h.1M36 22h.1M30 33h.1M21 38h.1M39 37h.1" strokeWidth={7} /></> },
  { name: "a pink bus", art: <><path d="M8 16h44v26H8z" fill="#d97f9a" /><path d="M13 21h9v8h-9zM26 21h9v8h-9zM39 21h8v8h-8z" fill="#cddbdc" /><circle cx={18} cy={43} r={5} fill={INK} /><circle cx={42} cy={43} r={5} fill={INK} /></> },
  { name: "a little dog", art: <><path d="M16 22l-5 14 8-1M44 22l5 14-8-1" fill="#c98f56" /><path d="M16 22c2-12 26-12 28 0v12c0 14-28 14-28 0z" fill="#e8c08a" /><path d="M25 27h.1M35 27h.1" strokeWidth={5} /><path d="M27 35h6l-3 3z" fill={INK} /></> },
  { name: "a scarf", art: <path d="M12 16c10 8 26 8 36 0v10c-5 4-9 5-12 6l4 18H28l-2-18c-5-1-10-2-14-6z" fill="#c4553f" /> },
  { name: "a wave", art: <><path d="M6 42c8 0 10-26 26-26 10 0 14 8 10 14-3-5-11-4-11 3 0 6 8 9 23 9z" fill="#6f8ea6" /><path d="M8 49h44" /></> },
  { name: "a book", art: <><path d="M8 18c8-4 16-3 22 2 6-5 14-6 22-2v26c-8-4-16-3-22 2-6-5-14-6-22-2z" fill="#fbf6ec" /><path d="M30 20v26M14 25l10 1M14 32l10 1M36 26l10-1M36 33l10-1" strokeWidth={2} fill="none" /></> },
  { name: "a letter", art: <><path d="M8 17h44v28H8z" fill="#f6eddc" /><path d="M8 17l22 17 22-17" fill="none" /><circle cx={30} cy={35} r={5} fill="#a9553f" /></> },
  { name: "a lemon", art: <><path d="M9 31c5-16 30-20 39-5l5 1-4 6c-7 15-32 15-38 2z" fill="#f3d05a" /><path d="M38 14c6-6 12-3 12-3s-3 8-11 6z" fill="#5d7859" /></> },
  { name: "a key", art: <><circle cx={20} cy={22} r={10} fill="#d8a748" /><circle cx={20} cy={22} r={3} fill={INK} /><path d="M27 29l20 19M39 40l6-6M44 45l5-5" fill="none" strokeWidth={4} /></> },
  { name: "a sheep", art: <><path d="M14 30c-4-8 4-13 9-10 3-6 13-6 15 0 7-3 13 4 9 10 2 8-7 12-12 8-4 5-11 4-13 0-6 3-11-2-8-8z" fill="#fbf6ec" /><path d="M44 24c8 0 8 12 1 13z" fill={INK} /><path d="M22 40v9M38 40v9" /></> },
  { name: "a record", art: <><circle cx={30} cy={31} r={20} fill="#2f2b2a" /><circle cx={30} cy={31} r={7} fill="#d8a748" /><path d="M30 31h.1" strokeWidth={4} /><path d="M18 24c2-4 5-6 8-7" stroke="#8a7a6c" fill="none" strokeWidth={2} /></> },
];

const SIZES = [
  { id: 8, label: "16 cards" },
  { id: 12, label: "24 cards" },
];

export function Memory() {
  const { rows, report } = useScore("memory");
  const [pairs, setPairs] = useState(8);
  const [two, setTwo] = useState(false);
  const [game, setGame] = useState<MemoryGame>(() => deal(8));
  const [began, setBegan] = useState(0);
  const [done, setDone] = useState<{ points: number; seconds: number } | null>(null);
  const over = finished(game);

  const start = (p = pairs, t = two) => {
    setPairs(p);
    setTwo(t);
    setGame(deal(p));
    setBegan(0);
    setDone(null);
  };
  useEffect(() => {
    const up = showing(game);
    if (up.length < 2) return;
    const t = setTimeout(() => setGame(settle), up[0].face === up[1].face ? 420 : 950);
    return () => clearTimeout(t);
  }, [game]);
  useEffect(() => {
    if (!over || done) return;
    const seconds = Math.round((Date.now() - began) / 1000);
    const points = pointsFor(pairs, game.tries, seconds);
    setDone({ points, seconds });
    if (!two) void report(points);
  }, [over, done, began, pairs, game.tries, two, report]);

  const names = PERSON_IDS.map((p) => PEOPLE[p].name);
  return (
    <div className={g.play}>
      <div>
        <div className={g.options}>
          <div className={k.segmented}>
            {SIZES.map((s) => (
              <label key={s.id}>
                <input type="radio" name="pairs" checked={pairs === s.id} onChange={() => start(s.id)} />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
          <div className={k.segmented}>
            {[false, true].map((t) => (
              <label key={String(t)}>
                <input type="radio" name="two" checked={two === t} onChange={() => start(pairs, t)} />
                <span>{t ? "both of us, taking turns" : "just me"}</span>
              </label>
            ))}
          </div>
        </div>
        <div className={g.cards} data-n={pairs}>
          {game.cards.map((c) => (
            <button
              key={c.id}
              type="button"
              className={cx(g.card, (c.up || c.gone) && g.cardUp, c.gone && g.cardGone)}
              aria-label={c.up || c.gone ? `${FACES[c.face].name}${c.gone ? ", matched" : ""}` : `card ${c.id + 1}, face down`}
              onClick={() => {
                if (!began) setBegan(Date.now());
                setGame((x) => flip(x, c.id));
              }}
            >
              <span className={g.cardBack}>
                <svg viewBox="0 0 60 60" aria-hidden="true">
                  {range(4).map((i) => (
                    <path key={i} d={`M${6 + i * 13} 10q6 6 0 13t0 13 0 13`} stroke="#f3db8c" strokeWidth={2.6} fill="none" strokeLinecap="round" />
                  ))}
                </svg>
              </span>
              <span className={g.cardFace}>
                <svg viewBox="0 0 60 60" aria-hidden="true" {...line}>
                  {FACES[c.face].art}
                </svg>
              </span>
            </button>
          ))}
        </div>
        <p className={g.status} aria-live="polite">
          {done
            ? two
              ? game.won[0] === game.won[1]
                ? `Dead even, ${game.won[0]} pairs each.`
                : `${names[game.won[0] > game.won[1] ? 0 : 1]} has it, ${Math.max(...game.won)} pairs to ${Math.min(...game.won)}.`
              : `${done.points} points: ${game.tries} tries in ${done.seconds} seconds.`
            : two
              ? `${names[game.turn]}'s go. ${names[0]} ${game.won[0]}, ${names[1]} ${game.won[1]}.`
              : `${game.tries} ${game.tries === 1 ? "try" : "tries"} so far`}{" "}
          {(done || game.tries > 0) && (
            <button type="button" className={k.btn} onClick={() => start()}>
              deal again
            </button>
          )}
        </p>
      </div>
      <Board rows={rows} />
    </div>
  );
}
