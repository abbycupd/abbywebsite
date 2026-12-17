"use client";

import { useCallback, useMemo, useRef } from "react";
import r from "./rooms.module.css";
import { BLANK_META } from "../logbook/kit";
import { useToast } from "../providers";
import { useCollection, useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS, type GameId, type GameScore, type Person } from "../../_lib/types";
import { cx } from "../../_lib/util";

/**
 * Your line on a game's high-score board. Only finished games are written
 * down, one after another, and the database refuses anyone else's line.
 */
export function useScore(game: GameId) {
  const { me } = useData();
  const { items, save } = useCollection("scores");
  const toast = useToast();
  const rows = useMemo(() => Object.fromEntries(items.filter((x) => x.game === game).map((x) => [x.person, x])) as Partial<Record<Person, GameScore>>, [items, game]);
  const latest = useRef(rows);
  latest.current = rows;
  const queue = useRef(Promise.resolve(true));

  const report = useCallback(
    (score: number, opts: { won?: boolean; state?: string; quiet?: boolean; /** Just remember where I am; it isn't finished. */ unfinished?: boolean } = {}) => {
      queue.current = queue.current.then(async () => {
        const old = latest.current[me];
        const best = Math.max(old?.best ?? 0, Math.max(0, Math.floor(score)));
        const rec: GameScore = {
          ...(old ?? BLANK_META),
          id: `${game}:${me}`,
          game,
          person: me,
          best,
          plays: (old?.plays ?? 0) + (opts.unfinished ? 0 : 1),
          wins: (old?.wins ?? 0) + (opts.won ? 1 : 0),
          state: opts.state ?? old?.state ?? "",
        };
        latest.current = { ...latest.current, [me]: rec };
        const ok = await save(rec);
        if (ok && !opts.quiet && best > (old?.best ?? 0)) toast("A new personal best.");
        return ok;
      });
      return queue.current;
    },
    [game, me, save, toast],
  );
  return { rows, mine: rows[me], report };
}

/** Both names on one chalked board. `best` can be worded by the game. */
export function Board({ title = "high scores", rows, say = (s) => String(s.best), by = (s) => s.best }: { title?: string; rows: Partial<Record<Person, GameScore>>; say?: (s: GameScore) => string; by?: (s: GameScore) => number }) {
  const order = [...PERSON_IDS].sort((a, b) => (rows[b] ? by(rows[b]!) : -1) - (rows[a] ? by(rows[a]!) : -1));
  const on = (p: Person) => !!rows[p] && by(rows[p]!) > 0;
  const tied = rows.abby && rows.kerrie && by(rows.abby) === by(rows.kerrie);
  return (
    <div className={r.scores}>
      <h3>{title}</h3>
      <ol>
        {order.map((p, i) => (
          <li key={p} className={cx(i === 0 && on(p) && !tied && r.leading)}>
            <span>{PEOPLE[p].name}</span>
            <b>{on(p) ? say(rows[p]!) : "–"}</b>
          </li>
        ))}
      </ol>
      <small>
        {PERSON_IDS.filter((p) => rows[p]?.plays).map((p) => `${PEOPLE[p].name} has played ${rows[p]!.plays === 1 ? "once" : `${rows[p]!.plays} times`}`).join(". ") || "Nobody's played yet."}
      </small>
    </div>
  );
}
