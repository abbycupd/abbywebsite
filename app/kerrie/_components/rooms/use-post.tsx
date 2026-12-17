"use client";

import { useMemo } from "react";
import { BLANK_META } from "../logbook/kit";
import { useCollection, useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS, type Match, type Person } from "../../_lib/types";
import { newId } from "../../_lib/util";

/**
 * Games played by post. Each go is saved as it's made and the other person
 * takes theirs whenever they like. The database only accepts a move from
 * whoever's go it is.
 */
export function usePost(game: Match["game"]) {
  const { me } = useData();
  const { items, save } = useCollection("matches");
  const other = PERSON_IDS.find((p) => p !== me)!;
  const all = useMemo(() => items.filter((m) => m.game === game).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)), [items, game]);
  const open = all.find((m) => m.turn !== "") ?? null;
  const last = open ?? all[0] ?? null;
  const tally = useMemo(() => {
    const n: Record<Person | "draw", number> = { abby: 0, kerrie: 0, draw: 0 };
    for (const m of all) if (m.winner) n[m.winner]++;
    return n;
  }, [all]);

  return {
    me,
    other,
    open,
    last,
    tally,
    played: tally.abby + tally.kerrie + tally.draw,
    start: (moves: string, turn: Person | "" = other) => save({ ...BLANK_META, id: newId(`${game}-`), game, startedBy: me, turn, winner: "", moves } as Match),
    move: (m: Match, moves: string, turn: Person | "", winner: Match["winner"] = "") => save({ ...m, moves, turn, winner }),
  };
}

export function tallyText(t: Record<Person | "draw", number>): string {
  const won = PERSON_IDS.map((p) => `${PEOPLE[p].name} ${t[p]}`).join(", ");
  return t.draw ? `${won}, drawn ${t.draw}` : won;
}
